// @ts-nocheck
// 原因：当前ts7.0版本不支持 type{const} 的设置，导致 TASK_TYPES.EXPORT_BOOK 这种具体值被推断为string
// 可以降级ts。 现在先排除本文件检查，等以后实现了可以放开。

import crypto from "node:crypto";
import { TASK_TYPES } from '../constants/Task.js';
import { Task } from '../../4-infrastructure/workers/index.js';
import { AppError } from "../../5-shared/errors/index.js";
import { logger } from "../../5-shared/logging/index.js";

export class TaskSchedulerService {
    /** @type {import("../../4-infrastructure/workers/index.js").WorkerPool} 线程池 */
    #workerPool;
    /** @type {import("./BatchProgressTracker.js").BatchProgressTracker} 批量统计 */
    #progressTracker;

    /**
     * @param {import('../../4-infrastructure/workers/index.js').WorkerPool} workerPool
     * @param {import('./BatchProgressTracker.js').BatchProgressTracker} progressTracker
     */
    constructor(workerPool, progressTracker) {
        this.#workerPool = workerPool;
        this.#progressTracker = progressTracker;
    }

    /**
     * 提交导出任务
     * @param {*} setting 
     * @returns 
     */
    async submitExportTask(setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: setting,
                taskType: TASK_TYPES.EXPORT_BOOK,
                useDB: true,
                // callback: async ({ data, error }) => {
                //     logger.log("导出完成后的回调函数，返回参数：", data, error);
                // },
            })

            this.#workerPool.addTask(task);
            return { taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加导出任务失败：" + error.message);
            // return { taskId: null, error };
        }
    }

    /**
     * 提交创建 WebBook 任务
     * @param {Object} setting 
     * @param {boolean} setting.isEmbedBookName   封面是否嵌入文本标题
     * @param {string} setting.sourcePage   目录页
     * @param {string?} setting.infoPage    信息页
     * @returns 
     */
    async submitCreateWebBookTask(setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: setting,
                taskType: TASK_TYPES.WEB_BOOK_COLLECT,
                useDB: true,
                maxTaskNum: 8,
            })

            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}` //{ taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加采集任务失败：" + error.message);
        }
    }

    /**
     * 爬虫方式获取书籍
     * @param {*} setting 
     * @returns 
     */
    async submitCreateWebBookByCrawlerTask(setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: setting,
                taskType: TASK_TYPES.WEB_BOOK_CRAWLER,
                useDB: true,
                maxTaskNum: 1,
                callback: ({ data, error }) => {
                    if (error) {
                        logger.warn("【爬取书籍出错】", error);
                        return;
                    }
                    let { result, message } = data;
                    if (!result) logger.log(message);   //下载封面失败：下载图片失败: 
                    else if (result) logger.debug(message);//缓存库存图书封面：XXXX
                },
            })

            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}` //{ taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加采集任务失败：" + error.message);
        }
    }

    /**
     * 提交采集单章任务
     * @param {object} setting 
     * @param {string} setting.url 
     * @param {string} [setting.bookName] 
     * @returns 
     */
    submitCollectSingleChapterTask(setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: setting,
                taskType: TASK_TYPES.SINGLE_CHAPTER_COLLECT,
                useDB: true,
                maxTaskNum: 2,
            })

            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}` //{ taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加采集任务失败：" + error.message);
        }
    }

    /**
     * 提交批量更新章节任务
     * 每个章节拆为一个子任务，通过 BatchProgressTracker 汇总进度
     * @param {number[]} chapterIds
     * @param {number} bookId
     * @param {{ isUpdate: boolean, bookName?: string }} setting 接口提交的参数
     * @returns {{ batchId: string, total: number, taskIds: string[], message: string }}
     */
    submitUpdateChapters(chapterIds, bookId, setting) {
        if (!Array.isArray(chapterIds) || chapterIds.length === 0) {
            throw new AppError("chapterIds 不能为空");
        }

        const { isUpdate, bookName, highPriority, ...rest } = setting;
        const batchId = crypto.randomUUID();
        const total = chapterIds.length;

        // ① 先注册批次，确保 0% 进度能被前端收到
        this.#progressTracker.register(batchId, {
            type: TASK_TYPES.WEB_BOOK_CHAPTER_COLLECT,
            bookId,
            bookName,
            chapterIds,
        });

        const taskIds = [];
        const dispatchFailures = [];

        for (const cid of chapterIds) {
            try {
                const taskId = crypto.randomUUID();
                const task = new Task({
                    taskId,
                    param: { bookId, isUpdate, chapterId: cid, batchId, taskId, ...rest },
                    taskType: TASK_TYPES.WEB_BOOK_CHAPTER_COLLECT,
                    highPriority,
                    useDB: true,
                    maxTaskNum: 5,
                    callback: ({ data, error }) => {
                        if (!rest.keepsilent) this.#progressTracker.onTaskSettled(batchId, cid, { data, error });
                    },
                });
                this.#workerPool.addTask(task);
                taskIds.push(taskId);
            } catch (err) {
                dispatchFailures.push({ chapterId: cid, error: err });
            }
        }

        // ② 调度失败的任务立即计入 fail，避免批次永远卡在 running
        for (const { chapterId, error } of dispatchFailures) {
            this.#progressTracker.onTaskSettled(batchId, chapterId, { error });
        }

        return {
            batchId,
            total,
            taskIds,
            message: `已添加任务 x${total}`,
        };
    }

    /**
     * 更新章节——合并章节目录
     * @param {object} setting 
     * @param {number} setting.bookId 
     * @returns 
     */
    submitUpdateIndex(setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: setting,
                taskType: TASK_TYPES.WEB_BOOK_UPDATE_INDEX,
                useDB: true,
                maxTaskNum: 8,
            })

            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}` //{ taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加采集任务失败：" + error.message);
        }
    }

    /**
     * 抓取列表
     * @param {*} url 
     * @returns 
     */
    async submitFetchListTask(url, setting) {
        try {
            const task = new Task({
                taskId: crypto.randomUUID(),
                param: { url },
                ...setting,
                taskType: TASK_TYPES.WEB_BOOK_LIST_CACHE,
                useDB: true,
                maxTaskNum: 1,
                callback: ({ data, error }) => {
                    logger.info("【任务】网站书目列表抓取已完成。");
                }
            })

            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}` //{ taskId: task.taskId };
        } catch (error) {
            throw new AppError("添加采集任务失败：" + error.message);
        }
    }

    /**
     * 更新系统版本信息
     * @returns 
     */
    submitUpdateVersion() {
        try {
            const task = new Task({ taskType: TASK_TYPES.SYSTEM_VERSION });
            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}`
        } catch (error) {
            throw new AppError("添加任务失败：" + error.message);
        }
    }

    /**
     * 执行规则可视化
     * @param {*} testUrl 
     * @param {*} rule 
     * @returns 
     */
    submitBotRuleVis(testUrl, rule) {
        try {
            const task = new Task({
                taskType: TASK_TYPES.BOTRULE_VIS,
                param: { testUrl, rule },
                callback: ({ data, error }) => {
                    logger.log("【任务】规则预览已执行完成！，已采集数据：", data);
                    //TODO: Socket 发消息展示采集结果
                }
            });
            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}`
        } catch (error) {
            throw new AppError("添加任务失败：" + error.message);
        }
    }

    submitCompressDdatabase() {
        try {
            const task = new Task({
                taskType: TASK_TYPES.COMPRESS_DATABASE,
                useDB: true,
            });
            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}`
        } catch (error) {
            throw new AppError("添加任务失败：" + error.message);
        }
    }

    /**
     * 更新书籍的字数
     * @returns 
     */
    submitUpdateBookWord() {
        try {
            const task = new Task({
                taskType: TASK_TYPES.UPDATE_BOOK_WORD,
                useDB: true,
            });
            this.#workerPool.addTask(task);
            return '已添加任务：$_{task.taskId}'
        } catch (error) {
            throw new AppError("添加任务失败：" + error.message);
        }
    }

    /**
     * 库存列表为空的，抓取页面更新封面地址
     * @param {*} setting 
     * @returns 
     */
    async submitStorageCoverTask(setting) {
        const taskId = crypto.randomUUID();
        const task = new Task({
            taskId,
            param: { taskId },
            taskType: TASK_TYPES.STORAGE_COVER_COLLECT,
            ...setting,
            useDB: true,
            maxTaskNum: 2,      // 避免并发写同一批记录
            callback: ({ data, error }) => {
                if (error) {
                    let record = data?.payload?.record;
                    logger.warn("【下载封面出错】", error.message, `《${record?.BookName}》`, record?.CoverImage);
                    return;
                }
                const { result, message } = data;
                if (!result) logger.log(message); //已更新《XXXX》的封面：XXX
                else if (result) logger.debug(message)
            },
        });
        this.#workerPool.addTask(task);
        return `已添加任务：${task.taskId}`;
    }

    /**
     * 提交封面本地化缓存任务
     * 将网络的封面抓取到本地
     */
    submitStorageCoverCacheTask(setting = {}) {
        try {
            const taskId = crypto.randomUUID();
            const task = new Task({
                taskId,
                param: { taskId },
                taskType: TASK_TYPES.STORAGE_COVER_CACHE,
                ...setting,
                useDB: true,
                maxTaskNum: 1,           // 避免并发写入
                callback: ({ data, error }) => {
                    if (error) {
                        let record = data?.payload?.record;
                        logger.warn("【下载封面出错】", error.message, `《${record?.BookName}》`, record?.CoverImage);
                        return;
                    }
                    const { result, message } = data;
                    if (!result) logger.log(message);   //下载封面失败：下载图片失败: 
                    else if (result) logger.debug(message);//缓存库存图书封面：XXXX
                },
            });
            this.#workerPool.addTask(task);
            return `已添加任务：${task.taskId}`;
        } catch (error) {
            throw new AppError("添加封面缓存任务失败：" + error.message);
        }
    }
}
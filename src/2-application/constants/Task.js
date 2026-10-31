/**
 * 多线程相关的常量定义
 * 将发送到子线程，不能用Symbol
 */

/**
 * @typedef {'EXPORT_BOOK' | 'WEB_BOOK_COLLECT' | 'WEB_BOOK_UPDATE_INDEX'|'UPDATE_BOOK_WORD'
 *   | 'WEB_BOOK_CHAPTER_COLLECT' | 'SINGLE_CHAPTER_COLLECT'|'WEB_BOOK_CRAWLER'
 *   | 'WEB_BOOK_LIST_CACHE' | 'STORAGE_COVER_COLLECT' | 'STORAGE_COVER_CACHE'
 *   | 'SYSTEM_VERSION' | 'BOTRULE_VIS' | 'COMPRESS_DATABASE' | 'COMMAND'} TaskType
 * @typedef {typeof TASK_STATUS[keyof typeof TASK_STATUS]} TaskStatus
 */

export const TASK_TYPES = {
    // ===== 执行器类型（会进 assignTasks）=====
    //      =======采集相关=======
    WEB_BOOK_COLLECT: 'WEB_BOOK_COLLECT',
    SINGLE_CHAPTER_COLLECT: 'SINGLE_CHAPTER_COLLECT',
    WEB_BOOK_CRAWLER: 'WEB_BOOK_CRAWLER',
    WEB_BOOK_CHAPTER_COLLECT: 'WEB_BOOK_CHAPTER_COLLECT',
    WEB_BOOK_UPDATE_INDEX: "WEB_BOOK_UPDATE_INDEX",//更新目录——主动追更

    EXPORT_BOOK: 'EXPORT_BOOK',//导出任务
    UPDATE_BOOK_WORD: "UPDATE_BOOK_WORD",//统计书籍字数
    SYSTEM_VERSION: "SYSTEM_VERSION",//更新包版本
    BOTRULE_VIS: "BOTRULE_VIS",//可视化规则操作
    COMPRESS_DATABASE: "COMPRESS_DATABASE",//压缩数据库

    // ===== 库存相关
    WEB_BOOK_LIST_CACHE: "WEB_BOOK_LIST_CACHE",
    STORAGE_COVER_COLLECT: 'STORAGE_COVER_COLLECT',
    STORAGE_COVER_CACHE: 'STORAGE_COVER_CACHE',

    // ===== 调度触发型（仅在 AutoTaskSchedulerService 里派发）=====
    WEB_BOOK_AUTO_SYNC_CHAPTER: "WEB_BOOK_AUTO_SYNC_CHAPTER",//自动采集章节内容
    WEB_BOOK_AUTO_SYNC_INDEX: "WEB_BOOK_AUTO_SYNC_INDEX",//自动更新目录——追更

    // ===== 控制命令（父子线程控制面）=====
    COMMAND: "COMMAND",     //命令模式任务，用于子线程接收指令执行处理。需要在‘runCommand’设计命令。
};

/**
 * 自动任务可用的依赖集合（由 AutoTaskSchedulerService 构造时组装）
 * @typedef {Object} AutoTaskDeps
 * @property {import('../services/TaskSchedulerService.js').TaskSchedulerService}  taskScheduler
 * @property {import('../services/WebBookSyncService.js').WebBookSyncService}       webBookSync
 */

/**
 * @typedef {Object} AutoTaskDefinition
 * @property {string}    label    前端下拉项显示名（4~6 字）
 * @property {string}    [desc]   前端 hover 提示的长描述
 * @property {'网文采集'|'库存维护'|'系统维护'} group  前端下拉分组
 * @property {(deps: AutoTaskDeps, job: Object) => Promise<any>|string} dispatch  执行指令
 */

/**
 * 自动任务注册表 —— 唯一真相源
 * 说明：
 *   1. 键集 = 可配置为「自动任务」的类型白名单；
 *   2. label/group 供前端下拉与列表展示；
 *   3. dispatch 供 AutoTaskSchedulerService.#dispatch 查表调用；
 *   4. dispatch 依赖由 deps 参数注入，constants 层不 import 任何 service。
 *
 * @type {Record<string, AutoTaskDefinition>}
 */
export const AUTO_TASK_TYPES = {
    // ===== 网文采集 =====
    [TASK_TYPES.WEB_BOOK_AUTO_SYNC_CHAPTER]: {
        label: '自动补采章节',
        desc: '挑选一个空章节派发章节正文采集任务',
        group: '网文采集',
        dispatch: (deps) => deps.webBookSync.SyncOneChapter(),
    },
    [TASK_TYPES.WEB_BOOK_AUTO_SYNC_INDEX]: {
        label: '自动同步目录',
        desc: '按 param.tagId 挑最久未更新的网文刷新目录',
        group: '网文采集',
        dispatch: (deps, job) => deps.webBookSync.SyncIndex(job.param),
    },

    // ===== 库存维护 =====
    [TASK_TYPES.WEB_BOOK_LIST_CACHE]: {
        label: '缓存网站书目',
        desc: '抓取站点列表页写入 Storage 库存',
        group: '库存维护',
        dispatch: (deps) => deps.taskScheduler.submitFetchListTask(null, { highPriority: "lazy" }),
    },
    [TASK_TYPES.STORAGE_COVER_COLLECT]: {
        label: '补全库存封面',
        desc: '抓详情页提取封面地址回写 Storage',
        group: '库存维护',
        dispatch: (deps) => deps.taskScheduler.submitStorageCoverTask({ highPriority: "lazy" }),
    },
    [TASK_TYPES.STORAGE_COVER_CACHE]: {
        label: '缓存封面到本地',
        desc: '把网络封面下载到 {repo}/Cache/{Host}/',
        group: '库存维护',
        dispatch: (deps) => deps.taskScheduler.submitStorageCoverCacheTask({ highPriority: "lazy" }),
    },

    // ===== 系统维护 =====
    [TASK_TYPES.UPDATE_BOOK_WORD]: {
        label: '统计图书字数',
        desc: '每轮挑一本书统计 TotalWord',
        group: '系统维护',
        dispatch: (deps) => deps.taskScheduler.submitUpdateBookWord(),
    },
    [TASK_TYPES.SYSTEM_VERSION]: {
        label: '检查依赖版本',
        desc: '执行 pnpm outdated 更新 version.json',
        group: '系统维护',
        dispatch: (deps) => deps.taskScheduler.submitUpdateVersion(),
    },
};

/** 可调度类型的键集（供 Controller / 校验 / 前端筛选） */
export const AUTO_TASK_TYPE_KEYS = Object.freeze(Object.keys(AUTO_TASK_TYPES));

/**
 * 父、子线程通讯消息类型
 */
export const TASK_MESSAGE_TYPE = {
    TASK_ERROR: "TASK_ERROR",
    TASK_COMPLETED: "TASK_COMPLETED",
    TASK_EVENT_ENVELOPE: "TASK_CrossThreadEventEnvelope",
};

/**
 * 子线程任务执行状态
 */
export const TASK_STATUS = {
    /** 待定 */
    PENDING: "pending",
    /** 执行中 */
    EXECUTING: "executing",
    /** 已兑现 */
    FULFILLED: "fulfilled",
    /** 已拒绝 */
    REJECTED: "rejected",
    /** 已重试 */
    RETRY: "retry",
}
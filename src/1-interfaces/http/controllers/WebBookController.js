import { ChapterRequest } from "../dtos/components/Chapter.dto.js";
import { WebBookQueryService } from "../../../2-application/services/WebBookQueryService.js";
import { WebBookDetailQueryService } from "../../../2-application/services/WebBookDetailQueryService.js";
import { BookIdRequest } from "../dtos/components/BookIdRequest.dto.js"
import { UserInputError } from "../../../5-shared/errors/UserInputError.js";


export class WebBookController {
    #webBookQueryService;
    #webBookCommandService;
    #webBookDetailQuery;
    #bookCommandService;
    #taskSchedulerService;

    /**
     * 
     * @param {WebBookQueryService} webBookQueryService 
     * @param {*} webBookCommandService 
     * @param {WebBookDetailQueryService} webBookDetailQuery 
     * @param {*} bookCommandService 
     */
    constructor(webBookQueryService, webBookCommandService, webBookDetailQuery, bookCommandService, task) {
        this.#webBookQueryService = webBookQueryService;
        this.#webBookCommandService = webBookCommandService;
        this.#webBookDetailQuery = webBookDetailQuery;
        this.#bookCommandService = bookCommandService;
        this.#taskSchedulerService = task;

    }

    /**
     * @swagger
     * /library/webbook/list:
     *   get:
     *     summary: 获取网页图书列表
     *     description: 返回包含网页扩展信息的图书列表（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     responses:
     *       200:
     *         description: 成功返回网页图书列表
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/WebBookListResponse'
     *             examples:
     *               success:
     *                 $ref: '#/components/examples/WebBookListSuccess'
     *               empty:
     *                 $ref: '#/components/examples/WebBookListEmpty'
     *       500:
     *         description: 服务器内部错误
     */
    async listBooks(ctx) {
        ctx.body = await this.#webBookQueryService.getBookList();
    }

    /**
     * @swagger
     * /library/webbook:
     *   get:
     *     summary: 获取网页图书详情
     *     description: 根据图书 ID 返回包含网页扩展信息的图书详情（含目录、分卷），与普通图书详情相比多出 WebBookName、AutoSyncEnabled 和 WebBookId 字段（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     parameters:
     *       - $ref: '#/components/parameters/BookIdQuery'
     *     responses:
     *       200:
     *         description: 成功返回网页图书详情
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/WebBookDetailResponse'
     *             examples:
     *               success:
     *                 $ref: '#/components/examples/WebBookDetailSuccess'
     *       600:
     *         description: 请求参数错误（如 bookid 非数字或小于 1）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "提供的书籍ID不正确。"
     *               timestamp: "2026-08-16T10:00:00.000Z"
     *       404:
     *         description: 图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             examples:
     *               notFound:
     *                 $ref: '#/components/examples/WebBookDetailNotFound'
     *       500:
     *         description: 服务器内部错误
     */
    async getBookById(ctx) {
        const bookId = BookIdRequest.fromQuery(ctx.query);
        ctx.body = await this.#webBookDetailQuery.getBookDetail(bookId);
    }

    /**
     * @swagger
     * /library/webbook/sources:
     *   get:
     *     summary: 获取网页图书的源列表
     *     description: 根据图书 ID 返回该书关联的所有网页源（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     parameters:
     *       - $ref: '#/components/parameters/BookIdQuery'
     *     responses:
     *       200:
     *         description: 成功返回源列表
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/WebBookSourceListResponse'
     *             examples:
     *               success:
     *                 $ref: '#/components/examples/WebBookSourceListSuccess'
     *               empty:
     *                 $ref: '#/components/examples/ResultListEmpty'
     *       400:
     *         description: 参数错误（bookid 缺失或非数字）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookid 必须为有效整数"
     *               timestamp: "2026-08-31T10:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async getWebBookSources(ctx) {
        const bookId = BookIdRequest.fromQuery(ctx.query);
        ctx.body = await this.#webBookQueryService.getBookSources(bookId);
    }

    /**
     * @swagger
     * /library/webbook/defsources:
     *   get:
     *     summary: 获取网页图书的默认源列表
     *     description: 根据图书 ID 返回该书关联的默认网页源（统一包装格式）。
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     parameters:
     *       - $ref: '#/components/parameters/BookIdQuery'
     *     responses:
     *       200:
     *         description: 成功返回源列表
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/WebBookSourceListResponse'
     *             examples:
     *               success:
     *                 $ref: '#/components/examples/WebBookSourceListSuccess'
     *               empty:
     *                 $ref: '#/components/examples/ResultListEmpty'
     *       400:
     *         description: 参数错误（bookid 缺失或非数字）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookid 必须为有效整数"
     *               timestamp: "2026-08-31T10:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async getWebBookDefSources(ctx) {
        const bookId = BookIdRequest.fromQuery(ctx.query);
        ctx.body = await this.#webBookQueryService.getDefSources(bookId);
    }

    /**
     * @swagger
     * /library/webbook/sources:
     *   post:
     *     summary: 新增网页图书源
     *     description: 为指定网页图书新增一个源，可指定是否为默认源及源类型（index 目录页 / info 信息页）（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/AddWebBookSourceRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/AddWebBookSourceRequestExample'
     *     responses:
     *       200:
     *         description: 新增成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如 bookId 缺失、url 格式无效、type 取值不合法）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookId、url、type 为必填字段，type 必须为 index 或 info"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       404:
     *         description: 指定的网页图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "未找到该网页图书"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async addWebBookSources(ctx) {
        const { bookId, defSource, url, type } = ctx.request.body;
        ctx.body = await this.#webBookCommandService.addSource({ bookId, defSource, url, type });
    }


    /**
     * @swagger
     * /library/webbook/sources:
     *   put:
     *     summary: 修改网页图书源
     *     description: 为指定网页图书新增一个源，可指定是否为默认源及源类型（index 目录页 / info 信息页）（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/AddWebBookSourceRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/AddWebBookSourceRequestExample'
     *     responses:
     *       200:
     *         description: 新增成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如 bookId 缺失、url 格式无效、type 取值不合法）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookId、url、type 为必填字段，type 必须为 index 或 info"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       404:
     *         description: 指定的网页图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "未找到该网页图书"
     *               timestamp: "2026-09-14T10:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async editWebBookSources(ctx) {
        const { id, domain, sourceType, url } = ctx.request.body;
        ctx.body = await this.#webBookCommandService.editSource(id, { domain, sourceType, url });
    }

    /**
     * @swagger
     * /library/webbook/sources:
     *   delete:
     *     summary: 删除网页图书源
     *     description: 删除指定源，并将已有引用书籍置为默认（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     parameters:
     *       - in: query
     *         name: id
     *         schema:
     *           type: integer
     *           minimum: 1
     *         required: true
     *         description: 待删除的源 ID，必须为数字
     *         example: 1
     *     responses:
     *       200:
     *         description: 删除结果，true 表示删除成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-08-30T20:00:00.000Z"
     *               data: true
     *       600:
     *         description: 参数错误（如 id 非数字）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "待删除的任务ID必须为数字！"
     *               timestamp: "2026-08-30T20:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async deleteWebBookSources(ctx) {
        if (isNaN(ctx.query.id)) throw new UserInputError("待删除源ID需为正整数。")
        const id = Number(ctx.query.id);
        ctx.body = await this.#webBookCommandService.deleteSource(id);
    }


    /**
     * @swagger
     * /library/webbook:
     *   post:
     *     summary: 🧵创建网页图书
     *     description: 根据提供的源页面和信息页面创建网页图书记录（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/CreateWebBookRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/CreateWebBookRequestExample'
     *     responses:
     *       200:
     *         description: 创建成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如缺少必填字段或 URL 格式不正确）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "sourcePage 和 infoPage 为必填字段，且需为有效 URL"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async createWebBook(ctx) {
        const { url, ...setting } = ctx.request.body;
        if (url && !setting.sourcePage) setting.sourcePage = url;
        ctx.body = await this.#taskSchedulerService.submitCreateWebBookTask(setting);
    }

    /**
     * @swagger
     * /library/webbook/crawler:
     *   post:
     *     summary: 🧵创建网页图书——爬虫方式
     *     description: 根据提供的源页面和信息页面创建网页图书记录（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/CreateWebBookCrawlerRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/CreateWebBookCrawlerRequestExample'
     *     responses:
     *       200:
     *         description: 创建成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如缺少必填字段或 URL 格式不正确）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "需要提供开始网址或已注册书籍ID。"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async createWebBookByCrawler(ctx) {
        const { url, bookName, bookId, ...setting } = ctx.request.body;
        if (!url && !bookId) throw new UserInputError("需要提供开始网址或已注册书籍ID。");
        if (url && !bookName) throw new UserInputError("需要提供书名初始化书籍。");
        ctx.body = await this.#taskSchedulerService.submitCreateWebBookByCrawlerTask({ url, bookName, bookId, ...setting });
    }

    /**
     * @swagger
     * /library/webbook/singlechapter:
     *   post:
     *     summary: 🧵采集单章
     *     description: 根据提供的网址采集单章（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/CreateWebBookRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/CreateWebBookRequestExample'
     *     responses:
     *       200:
     *         description: 创建成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如缺少必填字段或 URL 格式不正确）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "sourcePage 和 infoPage 为必填字段，且需为有效 URL"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async collectSingleChapter(ctx) {
        const setting = ctx.request.body;
        // if (url && !setting.sourcePage) setting.sourcePage = url;
        ctx.body = await this.#taskSchedulerService.submitCollectSingleChapterTask(setting);
    }

    /**
     * @swagger
     * /library/webbook/mergeindex:
     *   patch:
     *     summary: 🧵更新目录
     *     description: 尝试更新目录章节
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/BookIdRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/BookIdRequestExample'
     *     responses:
     *       200:
     *         description: 热度更新成功，返回统一成功信息
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *       600:
     *         description: 请求参数错误（如 bookId 缺失或非数字）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookId 必须为有效整数"
     *               timestamp: "2026-08-19T12:00:00.000Z"
     *       404:
     *         description: 图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "未找到该图书"
     *               timestamp: "2026-08-19T12:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async updateWebBookIndex(ctx) {
        const bookId = BookIdRequest.fromBody(ctx.request.body);
        ctx.body = await this.#taskSchedulerService.submitUpdateIndex({ bookId });
    }

    /**
     * @swagger
     * /library/webbook/updatechapter:
     *   patch:
     *     summary: 🧵批量更新网页图书章节
     *     description: 根据章节 ID 列表批量更新网页图书的章节内容（如重新抓取、标记更新等），通过 `isUpdate` 控制是否执行实际更新（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/UpdateWebBookChapterRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/UpdateWebBookChapterRequestExample'
     *     responses:
     *       200:
     *         description: 更新操作成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-09-01T10:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如 chapterIds 为空、非数组或 isUpdate 缺失）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "chapterIds 必须为非空整数数组，isUpdate 为必填布尔字段"
     *               timestamp: "2026-09-01T10:00:00.000Z"
     *       404:
     *         description: 部分或所有章节不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "部分章节 ID 无效"
     *               timestamp: "2026-09-01T10:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async updateWebBookChapters(ctx) {
        const chapterIds = ChapterRequest.fromBodyIds(ctx.request.body);
        const bookId = BookIdRequest.fromBody(ctx.request.body);
        const setting = ctx.request.body;
        ctx.body = await this.#taskSchedulerService.submitUpdateChapters(chapterIds, bookId, setting);
    }

    /**
     * @swagger
     * /library/webbook/autosync:
     *   post:
     *     summary: 设置网页图书自动同步
     *     description: 开启或关闭指定网页图书的自动同步功能（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/AutoSyncWebBookRequest'
     *           examples:
     *             default:
     *               $ref: '#/components/examples/AutoSyncWebBookRequestExample'
     *     responses:
     *       200:
     *         description: 操作成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-09-01T12:00:00.000Z"
     *       400:
     *         description: 请求参数错误（如 bookid 缺失或非数字、autoSyncEnabled 缺失或非布尔）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookid 必须为有效整数，autoSyncEnabled 必须为布尔值"
     *               timestamp: "2026-09-01T12:00:00.000Z"
     *       404:
     *         description: 网页图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "未找到该网页图书"
     *               timestamp: "2026-09-01T12:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async setAutoSync(ctx) {
        const { bookid: bookId, autoSyncEnabled } = ctx.request.body;   //TODO: 接入DTO层，改用bookId规范
        const result = await this.#webBookCommandService.setAutoSync(bookId, autoSyncEnabled);
        ctx.body = result;
    }

    /**
     * @swagger
     * /library/webbook:
     *   delete:
     *     summary: 删除图书
     *     description: 根据图书 ID 删除指定的图书及其关联数据（如章节、分卷等）（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     parameters:
     *       - $ref: '#/components/parameters/BookIdQuery'
     *     responses:
     *       200:
     *         description: 删除成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *       600:
     *         description: 参数错误（如 bookid 缺失或非数字）
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 60000
     *               msg: "bookid 必须为有效整数"
     *               timestamp: "2026-08-21T11:00:00.000Z"
     *       404:
     *         description: 图书不存在
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiErrorResponse'
     *             example:
     *               code: 40400
     *               msg: "未找到该图书"
     *               timestamp: "2026-08-21T11:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async deleteBook(ctx) {
        const bookId = BookIdRequest.fromQuery(ctx.query);
        ctx.body = await this.#bookCommandService.deleteBook(bookId);
    }

    /**
     * @swagger
     * /library/webbook/fetchlist:
     *   post:
     *     summary: 🧵缓存图书列表
     *     description: 抓取列表页面内容（统一包装格式）
     *     tags:
     *       - Library - WebBook —— 网文图书馆
     *       - WebBook
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               url: string
     *           examples:
     *             url: https://example.com/path/a/
     *     responses:
     *       200:
     *         description: 创建成功
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ApiSuccessResponse'
     *             example:
     *               code: 20000
     *               msg: "success"
     *               timestamp: "2026-08-31T14:00:00.000Z"
     *       500:
     *         description: 服务器内部错误
     */
    async fetchList(ctx) {
        const { url } = ctx.request.body;
        ctx.body = await this.#taskSchedulerService.submitFetchListTask(url);
    }

}

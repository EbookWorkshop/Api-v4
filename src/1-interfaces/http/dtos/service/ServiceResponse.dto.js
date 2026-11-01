/**
 * @swagger
 * components:
 *   schemas:
 *     CpuInfo:
 *       type: object
 *       description: CPU 信息
 *       properties:
 *         model:
 *           type: string
 *           description: CPU 型号
 *           example: "Intel(R) Pentium(R) CPU  J3710  @ 1.60GHz"
 *
 *     PackageVersionEntry:
 *       type: object
 *       description: 单个依赖包的版本信息（不同包可能包含额外字段）
 *       properties:
 *         version:
 *           type: string
 *           description: 当前安装版本
 *           example: "15.7.0"
 *         resolved:
 *           type: string
 *           description: 包来源路径
 *           example: "file:../.pnpm/@koa+router@15.7.0_koa@3.2.1/node_modules/@koa/router"
 *         overridden:
 *           type: boolean
 *           description: 是否被覆盖
 *           example: false
 *         current:
 *           type: string
 *           description: 当前版本（仅部分包存在）
 *           example: "0.35.3"
 *         wanted:
 *           type: string
 *           description: 期望版本（仅部分包存在）
 *           example: "0.35.4"
 *         latest:
 *           type: string
 *           description: 最新版本（仅部分包存在）
 *           example: "0.35.4"
 *         dependent:
 *           type: string
 *           description: 依赖者（仅部分包存在）
 *           example: "Api"
 *         location:
 *           type: string
 *           description: 安装路径（仅部分包存在）
 *           example: "/path/to/Api/node_modules/sharp"
 *       additionalProperties: true   # 允许其他未列出的字段
 *
 *     VersionInfo:
 *       type: object
 *       description: 系统版本信息
 *       properties:
 *         version:
 *           type: string
 *           description: 应用版本号
 *           example: "3.12.3"
 *         packageVersion:
 *           type: object
 *           additionalProperties:
 *             $ref: '#/components/schemas/PackageVersionEntry'
 *           description: 依赖包版本信息，键为包名
 *           example:
 *             "@koa/router": { version: "15.7.0", resolved: "...", overridden: false }
 *             "sharp": { version: "0.35.3", resolved: "...", overridden: false, current: "0.35.3", wanted: "0.35.4", latest: "0.35.4", dependent: "Api", location: "..." }
 *         dataPath:
 *           type: string
 *           description: 数据存储路径
 *           example: "/path/to/data"
 *         databaseSize:
 *           type: integer
 *           description: 数据库大小（字节）
 *           example: 210264064
 *         nodeVersion:
 *           type: string
 *           description: Node.js 版本
 *           example: "v24.19.0"
 *         osType:
 *           type: string
 *           description: 操作系统类型
 *           example: "Linux"
 *         osRelease:
 *           type: string
 *           description: 操作系统发行版本
 *           example: "7.0.0-30-generic"
 *         cpu:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/CpuInfo'
 *           description: CPU 信息列表
 *         memFree:
 *           type: string
 *           description: 可用内存（GB）
 *           example: "1.93"
 *         memTotal:
 *           type: string
 *           description: 总内存（GB）
 *           example: "7.16"
 *       required:
 *         - version
 *         - dataPath
 *         - databaseSize
 *         - nodeVersion
 *         - osType
 *         - osRelease
 *         - cpu
 *         - memFree
 *         - memTotal
 *
 *     VersionInfoResponse:
 *       allOf:
 *         - $ref: '#/components/schemas/ApiResponse'
 *         - type: object
 *           properties:
 *             data:
 *               $ref: '#/components/schemas/VersionInfo'
 *       required:
 *         - data
 *
 *   examples:
 *     VersionInfoSuccess:
 *       summary: 版本信息成功响应示例
 *       value:
 *         code: 20000
 *         msg: "success"
 *         timestamp: "2026-08-28T10:00:00.000Z"
 *         data:
 *           version: "3.12.3"
 *           packageVersion:
 *             "@koa/router":
 *               version: "15.7.0"
 *               resolved: "file:../.pnpm/@koa+router@15.7.0_koa@3.2.1/node_modules/@koa/router"
 *               overridden: false
 *             sharp:
 *               version: "0.35.3"
 *               resolved: "file:.pnpm/sharp@0.35.3/node_modules/sharp"
 *               overridden: false
 *               current: "0.35.3"
 *               wanted: "0.35.4"
 *               latest: "0.35.4"
 *               dependent: "Api"
 *           dataPath: "/path/to/data"
 *           databaseSize: 210264064
 *           nodeVersion: "v24.19.0"
 *           osType: "Linux"
 *           osRelease: "7.0.0-30-generic"
 *           cpu:
 *             - model: "Intel(R) Pentium(R) CPU  J3710  @ 1.60GHz"
 *             - model: "Intel(R) Pentium(R) CPU  J3710  @ 1.60GHz"
 *             - model: "Intel(R) Pentium(R) CPU  J3710  @ 1.60GHz"
 *             - model: "Intel(R) Pentium(R) CPU  J3710  @ 1.60GHz"
 *           memFree: "1.93"
 *           memTotal: "7.16"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     SiteAccessibility:
 *       type: object
 *       description: 网站可访问性检测结果
 *       properties:
 *         status:
 *           type: integer
 *           description: HTTP 状态码
 *           example: 403
 *         result:
 *           type: boolean
 *           description: 是否可正常访问（根据内容或状态码判断）
 *           example: false
 *         location:
 *           type: string
 *           description: 检测的目标主机
 *           example: "www.test.com"
 *         title:
 *           type: string
 *           description: 返回页面的标题
 *           example: "Just a moment..."
 *       required:
 *         - status
 *         - result
 *         - location
 *         - title
 *
 *     SiteAccessibilityResponse:
 *       allOf:
 *         - $ref: '#/components/schemas/ApiResponse'
 *         - type: object
 *           properties:
 *             data:
 *               $ref: '#/components/schemas/SiteAccessibility'
 *       required:
 *         - data
 *
 *   parameters:
 *     HostQuery:
 *       in: query
 *       name: host
 *       schema:
 *         type: string
 *       required: true
 *       description: 要检测的网站主机名
 *       example: "www.test.com"
 *
 *   examples:
 *     SiteAccessibilitySuccess:
 *       summary: 网站可访问性检测成功响应示例
 *       value:
 *         code: 20000
 *         msg: "success"
 *         timestamp: "2026-08-30T16:00:00.000Z"
 *         data:
 *           status: 403
 *           result: false
 *           location: "www.test.com"
 *           title: "Just a moment..."
 *
 *     SiteAccessibilityBlocked:
 *       summary: 被屏蔽或无法访问的示例
 *       value:
 *         code: 20000
 *         msg: "success"
 *         timestamp: "2026-08-30T16:00:00.000Z"
 *         data:
 *           status: 0
 *           result: false
 *           location: "www.test.com"
 *           title: ""
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: 健康检查
 *     description: 返回服务器当前健康状态与时间戳，用于探活。
 *     tags:
 *       - Services - 基础 —— 系统服务：基础
 *       - Service
 *     responses:
 *       200:
 *         description: 服务器健康
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2026-10-15T10:00:00.000Z"
 *             example:
 *               status: "ok"
 *               timestamp: "2026-10-15T10:00:00.000Z"
 */

/**
 * @swagger
 * /services/message:
 *   get:
 *     summary: 系统消息占位接口
 *     description: 当前为占位实现（TODO），返回一段文本字符串，后续将替换为正式的消息推送能力。
 *     tags:
 *       - Services - 基础 —— 系统服务：基础
 *       - Service
 *     responses:
 *       200:
 *         description: 返回占位字符串
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "TODO: /services/message"
 */
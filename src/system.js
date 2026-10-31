import Koa from 'koa';
import { koaBody } from 'koa-body';
import { EventEmitter } from 'node:events';

import { DATABASE_VERSION } from "./2-application/constants/SystemConfigGroup.js"
import { EventManager } from './4-infrastructure/event/EventManager.js';
import { MemoryCache } from './4-infrastructure/cache/MemoryCache.js';
import { WorkerPool } from "./4-infrastructure/workers/index.js";
import { Cron } from './4-infrastructure/server/Cron.js';
import { loadConfig } from './4-infrastructure/config/index.js';
import { createMiniCore } from './4-infrastructure/container/miniCore.js';
import { createServices } from './2-application/services/index.js';
import { createControllers } from './1-interfaces/http/controllers/index.js';
import { setupHttpServer } from './1-interfaces/http/index.js';
import { setupWebsocket } from './1-interfaces/websocket/index.js';

// ============================================================
// 1. 加载配置
// ============================================================
const config = await loadConfig();

// ============================================================
// 2. 初始化数据库与领域层（Infrastructure + Domain）
// ============================================================
const miniCore = await createMiniCore(config);
const { sequelize, ShowLogo } = miniCore;
ShowLogo();

// ============================================================
// 3. 组装核心依赖链（依赖倒置：外层注入内层）
// ============================================================
// 3.1 仓储层、基础设施 (Infrastructure)
const eventManager = new EventManager(new EventEmitter());//消息管理模块
const memoryCache = new MemoryCache();
const workerPool = new WorkerPool(config, eventManager);//线程池
const cron = new Cron(memoryCache);
const { repositories, logger } = miniCore;
const { transactionManager } = miniCore;

// 3.2 服务层 (Application) - 依赖 Repositories
const services = createServices(repositories, transactionManager, memoryCache, workerPool, eventManager, cron, config);

// 3.3 控制器层 (Interfaces) - 依赖 Services
const controllers = createControllers(services, config);

// ============================================================
// 4. 组装接口层（HTTP 适配）
// ============================================================
const app = new Koa();
// 解析请求体（必须在路由前）
app.use(koaBody({
    multipart: true,
    formLimit: '50mb',
    jsonLimit: '50mb',
    textLimit: '50mb',
}));
// 4.2 装配 HTTP 层（返回原生 Server）
const httpServer = setupHttpServer(app, config, controllers);
// 4.3 装配 WebSocket 层（挂载到同一个原生 Server）
const io = setupWebsocket(httpServer, services, eventManager);


// ============================================================
// 5. 数据库同步与启动（开发环境）
// ============================================================
async function initializeDatabase() {
    /**
     * alter: false   默认，同步并创建不存在的表
     * alter: true	  尝试使用Alter修改表结构以适配
     * force: true	  无论什么情况都删表重建
     */
    await sequelize.sync();//{ alter: true, force: false }

    // 记录数据库初始化时使用的项目版本-便于跟踪后续升级
    await services.systemConfig.defaultConfig(DATABASE_VERSION, 'create_version', config.version)

    await services.autoTaskScheduler.start();//启动定时作业

    if (config.env === 'development') {
        logger.debug('✅ 数据库表结构已同步 (development)');
    }
}

async function closeDatabase() {
    httpServer.close();
    services.autoTaskScheduler.stop();
    await workerPool.close();
    await miniCore.close();
}

export { app, httpServer, io, config, initializeDatabase, closeDatabase, logger };

import { UserInputError } from '../../../5-shared/errors/index.js';

export class SettingController {
    #settingService;
    constructor(settingService) { this.#settingService = settingService; }

    /**
     * @swagger
     * /settings/schema:
     *   get:
     *     summary: 获取设置 Schema
     *     description: 返回所有设置分组与字段元数据；前端据此渲染。
     *     tags:
     *       - Services - 基础 —— 系统服务：基础
     *       - Service
     *     responses:
     *       200: { description: 成功 }
     */
    getSchema(ctx) {
        ctx.body = this.#settingService.getSchema();
    }

    /**
     * @swagger
     * /settings/values:
     *   get:
     *     summary: 获取所有设置值 + 运行时快照
     *     tags:
     *       - Services - 基础 —— 系统服务：基础
     *       - Service
     *     responses:
     *       200: { description: 成功 }
     */
    async getValues(ctx) {
        ctx.body = await this.#settingService.getValues();
    }

    /**
     * @swagger
     * /settings/values:
     *   patch:
     *     summary: 批量更新设置
     *     description: 按 key 写入；atomicGroup 内的字段前端会一起提交。
     *     tags:
     *       - Services - 基础 —— 系统服务：基础
     *       - Service
     *     requestBody:
     *       content:
     *         application/json:
     *           schema: { type: object, additionalProperties: true }
     *     responses:
     *       200: { description: 成功 }
     */
    async patchValues(ctx) {
        const payload = ctx.request.body;
        if (!payload) throw new UserInputError('payload 不能为空');
        ctx.body = await this.#settingService.patchValues(payload);
    }

    /**
     * @swagger
     * /settings/actions/{action}:
     *   post:
     *     summary: 执行设置动作
     *     tags:
     *       - Services - 基础 —— 系统服务：基础
     *       - Service
     *     parameters:
     *       - in: path
     *         name: action
     *         required: true
     *         schema: { type: string }
     *     responses:
     *       200: { description: 成功 }
     */
    async runAction(ctx) {
        const { action } = ctx.params;
        if (!action) throw new UserInputError('action 不能为空');
        ctx.body = await this.#settingService.runAction(action, ctx.request.body ?? {});
    }
}
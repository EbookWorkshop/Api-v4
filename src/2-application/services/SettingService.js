import path from 'node:path';
import { SETTING_SCHEMA, findSettingItem } from '../constants/SettingSchema.js';
import { UserInputError } from '../../5-shared/errors/index.js';

/**
 * 设置服务：schema 查询 + values 读写 + action 派发
 *
 * 设计要点：
 *   - schema 从 constants 直接读（纯静态，无需 DB）
 *   - values 从 systemConfig 分组批量读
 *   - patch 按 item.backend 写入；atomicGroup 内字段一起提交
 *   - 敏感字段（sensitive: true）在返回时脱敏为 "***"
 *   - action 派发到注册表，便于扩展
 */
export class SettingService {
    #systemConfigService;
    #config;
    #actionRegistry;

    /**
     * @param {import('./SystemConfigService.js').SystemConfigService} systemConfigService
     * @param {any} config
     * @param {Record<string, (payload:any)=>Promise<any>>} actionRegistry
     */
    constructor(systemConfigService, config, actionRegistry = {}) {
        this.#systemConfigService = systemConfigService;
        this.#config = config;
        this.#actionRegistry = actionRegistry;
    }

    /** 获取 schema（原样返回，前端只渲染） */
    getSchema() {
        return SETTING_SCHEMA;
    }

    /**
     * 获取所有值
     * @returns {Promise<{ values: Record<string,any>, runtime: Record<string,string> }>}
     */
    async getValues() {
        const values = {};

        // 1) 按分组批量读，减少 DB 往返
        /** @type {Map<string, Record<string, string>>} */
        const groupCache = new Map();

        for (const g of SETTING_SCHEMA) {
            for (const item of g.items) {
                if (!item.backend) continue;
                const { group, name } = item.backend;

                if (!groupCache.has(group)) {
                    /** @type {Array<{ Name: string, Value: string }>} */
                    const rows = (await this.#systemConfigService.getConfigGroup(group)) ?? [];
                    /** @type {Record<string, string>} */
                    const dict = {};
                    for (const r of rows) {
                        if (r && r.Name) dict[r.Name] = r.Value;
                    }
                    groupCache.set(group, dict);
                }

                const dict = groupCache.get(group) ?? {};
                const raw = dict[name];
                values[item.key] = raw !== undefined
                    ? this.#decode(item, raw)
                    : item.defaultValue ?? null;
            }
        }

        // 2) 敏感字段脱敏
        for (const g of SETTING_SCHEMA) {
            for (const item of g.items) {
                if (item.sensitive && values[item.key]) values[item.key] = '***';
            }
        }

        // 3) 运行时快照
        const repository = this.#config.repository?.path ?? './data';
        const runtime = {
            version: this.#config.version,
            dataPath: path.resolve(repository),
            databasePath: path.resolve(this.#config.database?.path ?? './data/dev.sqlite'),
            archivePath: path.resolve(repository, this.#config.archive?.path ?? ''),
            tempPath: path.resolve(repository, this.#config.tempDir?.path ?? ''),
            outputPath: path.resolve(repository, this.#config.outputDir?.path ?? this.#config.tempDir?.path ?? ''),
            inventoryPath: path.resolve(repository, this.#config.inventory?.path ?? ''),
            coverPath: path.resolve(repository, this.#config.cover?.path ?? ''),
            fontPath: path.resolve(repository, this.#config.font?.path ?? ''),
        };

        return { values, runtime };
    }

    /**
     * 批量更新
     * @param {Record<string, any>} payload
     */
    async patchValues(payload) {
        if (!payload || typeof payload !== 'object') {
            throw new UserInputError('payload 必须是对象');
        }

        // 1) 校验所有 key 合法、只读项不允许修改
        const updates = []; // { group, name, value }
        for (const [key, value] of Object.entries(payload)) {
            const found = findSettingItem(key);
            if (!found) throw new UserInputError(`未知设置项：${key}`);
            if (found.item.readonly) throw new UserInputError(`只读设置项不能修改：${key}`);
            if (!found.item.backend) throw new UserInputError(`设置项未定义持久化位置：${key}`);

            // 敏感字段若仍是 '***' 视为未修改
            if (found.item.sensitive && value === '***') continue;

            updates.push({
                key,
                group: found.item.backend.group,
                name: found.item.backend.name,
                value: this.#encode(found.item, value),
                item: found.item,
            });
        }

        if (updates.length === 0) return { updated: 0 };

        // 2) 写入
        for (const u of updates) {
            await this.#systemConfigService.setConfig(u.group, u.name, String(u.value));
        }
        return { updated: updates.length };
    }

    /**
     * 执行动作
     * @param {string} action
     * @param {any} payload
     */
    async runAction(action, payload = {}) {
        const handler = this.#actionRegistry[action];
        if (!handler) throw new UserInputError(`未知动作：${action}`);
        return handler(payload);
    }

    // ---------- 内部 ----------

    #decode(item, raw) {
        switch (item.type) {
            case 'number': return Number(raw);
            case 'switch':
                if (item.options) {
                    // 有 options 的 switch：raw 是 value 字符串本身
                    return raw;
                }
                return raw === 'true' || raw === '1';
            default: return raw;
        }
    }

    #encode(item, value) {
        switch (item.type) {
            case 'number': return Number(value) || 0;
            case 'switch':
                if (item.options) return String(value);
                return value ? 'true' : 'false';
            default: return String(value ?? '');
        }
    }
}
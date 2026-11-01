import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { SETTING_SCHEMA, findSettingItem } from '../constants/SettingSchema.js';
import { UserInputError } from '../../5-shared/errors/index.js';
import { logger } from '../../5-shared/logging/index.js';

const LEVEL_NAMES = Object.freeze(['none', 'error', 'warn', 'info', 'log', 'debug']);
const LEVEL_RANK = Object.freeze(
    Object.fromEntries(LEVEL_NAMES.map((n, i) => [n, i])),
);

/**
 * 归一化日志级别 
 * @param {*} raw
 * @returns {string|undefined}
 */
function normalizeLevel(raw) {
    if (typeof raw === 'string') {
        const s = raw.trim().toLowerCase();
        if (s in LEVEL_RANK) return s;
        const n = Number(s);
        if (Number.isInteger(n) && LEVEL_NAMES[n] !== undefined) return LEVEL_NAMES[n];
        return undefined;
    }

    return undefined;
}

function getByPath(obj, p) {
    if (!p) return undefined;
    return p.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
}

function setByPath(obj, p, value) {
    const keys = p.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i];
        if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
        cur = cur[k];
    }
    cur[keys[keys.length - 1]] = value;
}

export class SettingService {
    #systemConfigService;
    #config;
    #actionRegistry;
    #localConfigFile;

    constructor(systemConfigService, config, actionRegistry = {}) {
        this.#systemConfigService = systemConfigService;
        this.#config = config;
        this.#actionRegistry = actionRegistry;
        this.#localConfigFile = path.resolve(process.cwd(), 'config', 'local.js');
    }

    getSchema() {
        return SETTING_SCHEMA;
    }

    async #readLocalConfig() {
        try {
            const url = pathToFileURL(this.#localConfigFile);
            url.searchParams.set('t', `${Date.now()}_${Math.random().toString(36).slice(2)}`);
            const mod = await import(url.href);
            return { ...(mod?.default ?? mod ?? {}) };
        } catch (err) {
            if (err?.code === 'ERR_MODULE_NOT_FOUND' || err?.code === 'ENOENT') return {};
            logger.warn(`读取本地配置文件失败：${err.message}`);
            return {};
        }
    }

    async #writeLocalConfig(configObj) {
        await fs.mkdir(path.dirname(this.#localConfigFile), { recursive: true });
        const header = [
            '// 本文件由 Ebook Workshop 自动维护。',
            '// 内容可自由编辑，但通过「设置」保存时会被重新序列化。',
            '',
            'export default ',
        ].join('\n');
        const body = `${JSON.stringify(configObj, null, 4)};\n`;
        await fs.writeFile(this.#localConfigFile, header + body, 'utf8');
    }

    async getValues() {
        const values = {};

        let localConfig = {};
        let hasFileBackend = false;
        for (const g of SETTING_SCHEMA) {
            if (g.items.some(it => it.backend?.file)) { hasFileBackend = true; break; }
        }
        if (hasFileBackend) localConfig = await this.#readLocalConfig();

        const groupCache = new Map();

        for (const g of SETTING_SCHEMA) {
            for (const item of g.items) {
                if (item.backend?.file) {
                    const raw = getByPath(localConfig, item.backend.path);
                    let value;
                    if (item.key === 'debug.level') {
                        value = normalizeLevel(raw) ?? (item.defaultValue ?? 'info');
                    } else {
                        value = raw !== undefined ? raw : (item.defaultValue ?? null);
                    }
                    values[item.key] = value;
                    continue;
                }
                if (!item.backend) continue;

                const { group, name } = item.backend;
                if (!groupCache.has(group)) {
                    const rows = (await this.#systemConfigService.getConfigGroup(group)) ?? [];
                    const dict = {};
                    for (const r of rows) if (r?.Name) dict[r.Name] = r.Value;
                    groupCache.set(group, dict);
                }
                const dict = groupCache.get(group) ?? {};
                const raw = dict[name];
                values[item.key] = raw !== undefined
                    ? this.#decode(item, raw)
                    : item.defaultValue ?? null;
            }
        }

        for (const g of SETTING_SCHEMA) {
            for (const item of g.items) {
                if (item.sensitive && values[item.key]) values[item.key] = '***';
            }
        }

        // ★ 计算"当前生效"与"修改后"的路径快照
        const runtime = this.#buildRuntimeFromConfig(this.#config);
        const pendingPaths = this.#buildRuntimeFromLocal(localConfig);

        return { values, runtime, pendingPaths };
    }

    async patchValues(payload) {
        if (!payload || typeof payload !== 'object') {
            throw new UserInputError('payload 必须是对象');
        }

        const dbUpdates = [];
        const fileUpdates = [];

        for (const [key, value] of Object.entries(payload)) {
            const found = findSettingItem(key);
            if (!found) throw new UserInputError(`未知设置项：${key}`);
            if (found.item.readonly) throw new UserInputError(`只读设置项不能修改：${key}`);
            if (found.item.sensitive && value === '***') continue;

            if (found.item.backend?.file) {
                let finalValue = value;
                if (key === 'debug.level') {
                    const name = normalizeLevel(value);
                    if (name === undefined) {
                        throw new UserInputError(
                            `debug.level 值无效：${value}（可选：${LEVEL_NAMES.join(' / ')}）`
                        );
                    }
                    finalValue = name;
                }
                fileUpdates.push({ key, item: found.item, value: finalValue });
                continue;
            }

            if (!found.item.backend) {
                throw new UserInputError(`设置项未定义持久化位置：${key}`);
            }
            dbUpdates.push({
                key,
                group: found.item.backend.group,
                name: found.item.backend.name,
                value: this.#encode(found.item, value),
            });
        }

        // ---- 先写文件，落盘一律字符 ----
        let localConfig = null;
        if (fileUpdates.length > 0) {
            localConfig = await this.#readLocalConfig();
            for (const { item, value } of fileUpdates) {
                setByPath(localConfig, item.backend?.path, value);
            }
            await this.#writeLocalConfig(localConfig);

            const levelUpdate = fileUpdates.find(u => u.key === 'debug.level');
            if (levelUpdate) logger.setLevel(levelUpdate.value);
        }

        // ---- 再写数据库 ----
        for (const u of dbUpdates) {
            await this.#systemConfigService.setConfig(u.group, u.name, String(u.value));
        }

        // ---- 重新计算 pendingPaths，让前端立即刷新"重启后生效"预览 ----
        if (fileUpdates.length > 0) {
            const pendingPaths = this.#buildRuntimeFromLocal(localConfig);
            return {
                updated: dbUpdates.length + fileUpdates.length,
                pendingPaths,
            };
        }
        return { updated: dbUpdates.length + fileUpdates.length };
    }

    async runAction(action, payload = {}) {
        const handler = this.#actionRegistry[action];
        if (!handler) throw new UserInputError(`未知动作：${action}`);
        return handler(payload);
    }

    #decode(item, raw) {
        switch (item.type) {
            case 'number': return Number(raw);
            case 'switch':
                if (item.options) return raw;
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

    /**
     * 基于启动时的 config（已合并 default/env/local）计算实际路径
     * 用于展示"当前生效"的路径
     */
    #buildRuntimeFromConfig(config) {
        const repository = config.repository?.path ?? './data';
        const dataPath = path.resolve(repository);

        /**
         * 与 ConfigLoader 一致：
         *   - 绝对路径 → 直接使用
         *   - 相对 cwd 且位于 dataPath 之下（已被 ConfigLoader 用 @ 替换过）→ 直接使用
         *   - 其它相对路径 → 相对数据根目录
         */
        const resolveSub = (raw, fallback = '') => {
            if (typeof raw !== 'string' || raw.trim() === '') {
                return path.resolve(dataPath, fallback);
            }
            const s = raw.trim();
            if (path.isAbsolute(s)) return s;
            const fromCwd = path.resolve(s);
            if (fromCwd === dataPath || fromCwd.startsWith(dataPath + path.sep)) {
                return fromCwd;
            }
            return path.resolve(dataPath, s);
        };

        return {
            version: config.version,
            dataPath,
            databasePath: path.resolve(config.database?.path ?? './data/dev.sqlite'),
            archivePath: resolveSub(config.archive?.path),
            tempPath: resolveSub(config.tempDir?.path),
            outputPath: resolveSub(config.outputDir?.path ?? config.tempDir?.path),
            inventoryPath: resolveSub(config.inventory?.path),
            coverPath: resolveSub(config.cover?.path),
            fontPath: resolveSub(config.font?.path),
        };
    }

    /**
     * 模拟 ConfigLoader + runtime 的路径解析逻辑
     * 使用 local.js 中的原始值（缺省 fallback 到 schema.defaultValue）
     * 用于展示"修改后"的路径（重启服务前用户即可预览）
     *
     * 返回结构与 #buildRuntimeFromConfig 完全对齐，便于前端用同一 key 对比。
     *
     * 路径解析规则（与 ConfigLoader 保持一致）：
     *   - `@/xxx`    ：相对数据根目录
     *   - 绝对路径    ：直接使用
     *   - 空串        ：回退到数据根目录
     *   - 其它相对路径：以数据根目录为基准
     */
    #buildRuntimeFromLocal(localConfig) {
        const getDefault = (key) => findSettingItem(key)?.item?.defaultValue;
        const pick = (key, subPath, hardDefault) => {
            const raw = getByPath(localConfig, subPath);
            return raw !== undefined ? raw : (getDefault(key) ?? hardDefault);
        };

        // 1. 取各设置项的原始值（可能是：绝对路径 / 相对路径 / @ 前缀 / 空串）
        const repoRaw = pick('path.repository', 'repository.path', '../MyLibrary');
        const archiveRaw = pick('path.archive', 'archive.path', '@/Books');
        const coverRaw = pick('path.cover', 'cover.path', '@/Cover');
        const fontRaw = pick('path.font', 'font.path', '@/font');
        const tempDirRaw = pick('path.tempDir', 'tempDir.path', '@/temp');

        // 2. 数据根目录：相对路径以进程工作目录（cwd）为基准
        const dataPath = path.resolve(process.cwd(), String(repoRaw ?? ''));

        // 3. 子目录解析（与 ConfigLoader 语义一致）
        const resolveSub = (raw) => {
            if (typeof raw !== 'string' || raw.trim() === '') return dataPath;
            const s = raw.trim();
            if (path.isAbsolute(s)) return s;
            // `@/xxx` → 相对数据根目录
            const sub = s.startsWith('@') ? s.slice(1) : s;
            return path.resolve(dataPath, sub);
        };

        return {
            // 与 runtime 对齐的字段名（全部为绝对路径）
            dataPath,
            archivePath: resolveSub(archiveRaw),
            coverPath: resolveSub(coverRaw),
            fontPath: resolveSub(fontRaw),
            tempPath: resolveSub(tempDirRaw),
            // outputPath / inventoryPath 没有独立设置项，用 temp / archive 兜底
            outputPath: resolveSub(tempDirRaw),
            inventoryPath: resolveSub(archiveRaw),
        };
    }
}
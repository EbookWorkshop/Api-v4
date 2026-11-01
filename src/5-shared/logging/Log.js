import { workerData } from 'node:worker_threads';
import { normalizeError } from '../errors/index.js';
const { workerId } = workerData ?? {};

/**
 * 级别名称 → 内部排序权重（仅用于比较大小，不参与存储/记录）
 */
const LEVEL_RANK = Object.freeze({
    none: 0,
    error: 1,
    warn: 2,
    info: 3,
    log: 4,
    debug: 5,
});

/** 权值 → 级别名称（用于容错旧数据） */
const RANK_TO_NAME = Object.freeze(
    Object.fromEntries(Object.entries(LEVEL_RANK).map(([k, v]) => [v, k])),
);

export class Log {
    /** @type {{ write(type: string, message: string): void } | null} */
    #logger = null;
    /** @type {{ level?: string }} 级别一律以字符串存储 */
    #config = { level: 'info' };

    /**
     * @param {*} config
     * @param {{ write(type: string, message: string): void } | null} logger
     */
    initialize(config, logger) {
        // clone，避免被冻结的 config 影响 setLevel
        this.#config = { ...(config ?? {}) };
        this.#config.level = this.#normalizeName(this.#config.level) ?? 'info';
        this.#logger = logger;
    }

    /**
     * 动态修改日志级别（字符串）
     * 兼容数字输入，但内部始终转换为名称存储
     * @param {'none'|'error'|'warn'|'info'|'log'|'debug'|number} level
     */
    setLevel(level) {
        const name = this.#normalizeName(level);
        if (name) this.#config.level = name;
    }

    /** 获取当前级别（字符串） */
    getLevel() {
        return this.#config.level;
    }

    error(...param) {
        if (!this.#isEnabled('error')) return null;
        return this.#write('error', ...param);
    }
    warn(...param) {
        if (!this.#isEnabled('warn')) return null;
        return this.#write('warn', ...param);
    }
    info(...param) {
        if (!this.#isEnabled('info')) return null;
        return this.#write('info', ...param);
    }
    log(...param) {
        if (!this.#isEnabled('log')) return null;
        return this.#write('log', ...param);
    }
    debug(...param) {
        if (!this.#isEnabled('debug')) return null;
        return this.#write('debug', ...param);
    }

    /**
     * 容错：字符串名 / 数字 都归一化为级别名称
     * @returns {string|undefined}
     */
    #normalizeName(raw) {
        if (typeof raw === 'string') {
            const s = raw.trim().toLowerCase();
            if (s in LEVEL_RANK) return s;
            const n = Number(s);
            if (Number.isInteger(n) && RANK_TO_NAME[n] !== undefined) return RANK_TO_NAME[n];
            return undefined;
        }
        if (typeof raw === 'number' && RANK_TO_NAME[raw] !== undefined) {
            return RANK_TO_NAME[raw];
        }
        return undefined;
    }

    /**
     * 内部比较：把两边都临时映射成数字，仅此一次
     */
    #isEnabled(level) {
        const current = LEVEL_RANK[this.#config.level ?? 0] ?? LEVEL_RANK.info;
        const target = LEVEL_RANK[level];
        return current >= target;
    }

    #format(type, ...param) {
        const tInfo = workerId ? `\t【线程：${workerId}】` : ``;
        let showText = `(${new Date().toLocaleString()})[${type}]:\t${tInfo}${param.map(t => typeof t === 'object' ? JSON.stringify(normalizeError(t)) : String(t)).join('\t')}`;
        if (type === "error") showText = `\x1b[31m${showText}\x1b[0m`;
        else if (type === "info") showText = `\x1b[32m${showText}\x1b[0m`;
        else if (type === "warn") showText = `\x1b[33m${showText}\x1b[0m`;
        else if (type === "log") showText = `\x1b[34m${showText}\x1b[0m`;
        return showText;
    }

    #write(type, ...param) {
        if (!this.#logger) {
            console[type](...param);
            return;
        }
        return this.#logger?.write(type, this.#format(type, ...param));
    }
}
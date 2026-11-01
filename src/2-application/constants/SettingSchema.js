/**
 * 设置模块 Schema —— 唯一真源
 *
 * 设计原则：
 *   1. 前端只渲染，不硬编码；新增设置项 = 只改本文件
 *   2. type 决定前端渲染控件；backend 决定后端持久化位置
 *   3. 所有字段默认 immediate（改即存），atomicGroup 内的字段一起提交
 *   4. 只读字段用 readonly + valueFrom 指向 getValues 返回的 runtime
 *   5. visibleWhen 控制依赖显示（如：开启调试后才显示各子开关）
 *   6. action 类型前端渲染按钮，点击 POST /settings/actions/:action
 */
import {
    EMAIL_SETTING_GROUP, KINDLE_INBOX, SYSTEM_DEFAULT_FONT, READING_HABIT,
    UI_SETTING,
} from './SystemConfigGroup.js';

/**
 * @typedef {'select'|'switch'|'number'|'text'|'password'|'color'|'action'} SettingType
 *
 * @typedef {Object} SettingItem
 * @property {string}   key
 * @property {string}   label
 * @property {string}   [description]
 * @property {SettingType} type
 * @property {Array<{label:string,value:any}>} [options]
 * @property {string}   [optionsFrom]
 * @property {boolean}  [readonly]
 * @property {boolean}  [sensitive]
 * @property {string}   [valueFrom]
 * @property {string}   [runtimeFrom]   // 关联 runtime 字段，用于展示"计算后的实际路径"
 * @property {string}   [atomicGroup]
 * @property {{key:string, equals:any}} [visibleWhen]
 * @property {{group:string, name:string} | {file:string, path:string}} [backend]
 *           持久化位置：
 *             - {group,name} → 写 SystemConfig（数据库）
 *             - {file,path}  → 写 config/{file}.js（文件）
 * @property {any}      [defaultValue]
 * @property {string}   [action]
 * @property {string}   [buttonText]
 * @property {string}   [status]
 *
 * @typedef {Object} SettingGroup
 * @property {string}  group
 * @property {string}  groupLabel
 * @property {number}  order
 * @property {SettingItem[]} items
 */

const I = (o) => o; // 类型断言辅助（编译期占位，运行期透明）

/** @type {SettingGroup[]} */
export const SETTING_SCHEMA = [
    // ============ 1. 界面设置 ============
    {
        group: 'ui', groupLabel: '界面设置', order: 10,
        items: [
            I({
                key: 'ui.language', label: '显示语言', type: 'select',
                optionsFrom: 'locales',
                defaultValue: 'zh-CN',
                backend: { group: UI_SETTING, name: 'language' },
            }),
            I({
                key: 'ui.theme', label: '深色主题', type: 'switch',
                options: [{ label: '深色', value: 'dark' }, { label: '浅色', value: 'light' }],
                defaultValue: 'light',
                backend: { group: UI_SETTING, name: 'theme' },
            }),
            I({
                key: 'ui.defaultUIFont', label: '界面字体', type: 'select',
                description: '设置系统界面字体；留空则使用系统默认字体。',
                optionsFrom: 'fontList',
                backend: { group: SYSTEM_DEFAULT_FONT, name: 'defaultUIFont' },
            }),
        ],
    },

    // ============ 2. 阅读偏好 ============
    {
        group: 'reading', groupLabel: '阅读偏好', order: 20,
        items: [
            I({
                key: 'reading.defaultReadingFont', label: '阅读字体', type: 'select',
                description: '应用于网页阅读、PDF 导出等场景。',
                optionsFrom: 'fontList',
                backend: { group: SYSTEM_DEFAULT_FONT, name: 'defaultReadingFont' },
            }),
            I({
                key: 'reading.fontSize', label: '字体大小', type: 'number',
                defaultValue: 24,
                backend: { group: READING_HABIT, name: 'fontSize' },
                status: 'warning',
            }),
            I({
                key: 'reading.background', label: '阅读背景色', type: 'color',
                defaultValue: '#f5f5f5',
                backend: { group: READING_HABIT, name: 'background' },
                status: 'warning',
            }),
            I({
                key: 'reading.speed', label: '阅读速度', type: 'number',
                description: '用于评估阅读时间（字/分钟）。',
                defaultValue: 250,
                backend: { group: READING_HABIT, name: 'speed_words_per_minute' },
                status: 'warning',
            }),
        ],
    },
    // ============ 3. 数据存储（根目录） ============
    {
        group: 'data', groupLabel: '数据存储', order: 30,
        items: [
            I({
                key: 'path.repository',
                label: '数据根目录',
                description:
                    '应用数据的根目录。其它目录配置中 "@" 前缀即表示相对于此目录。\n' +
                    '可填相对路径（相对进程工作目录）或绝对路径。修改后需重启服务生效。',
                type: 'text',
                defaultValue: '../MyLibrary',
                backend: { file: 'local', path: 'repository.path' },
                runtimeFrom: 'dataPath',
            }),
            I({
                key: 'data.dbPath',
                label: '数据库文件',
                type: 'text',
                readonly: true,
                valueFrom: 'runtime.databasePath',
                description: '数据库文件的绝对路径（由数据根目录 + database.path 推导）。'
            }),
            I({
                key: 'data.compress', label: '数据库压缩', type: 'action',
                action: 'compressDB', buttonText: '压缩',
                description: '执行 VACUUM，回收空闲页；压缩期间写入会排队。',
            }),
        ],
    },

    // ============ 3.1 目录设置 ============
    {
        group: 'paths', groupLabel: '目录设置', order: 35,
        items: [
            I({
                key: 'path.archive',
                label: '库存图书目录',
                description:
                    '用于存放导入的 PDF/EPUB/TXT 等文件，以及导出生成的成品。\n' +
                    '"@" 前缀表示相对于数据根目录。修改后需重启服务生效。',
                type: 'text',
                defaultValue: '@/Books',
                backend: { file: 'local', path: 'archive.path' },
                runtimeFrom: 'archivePath',
            }),
            I({
                key: 'path.cover',
                label: '封面存储目录',
                description:
                    '封面上传与缓存的保存位置。\n' +
                    '"@" 前缀表示相对于数据根目录。修改后需重启服务生效。',
                type: 'text',
                defaultValue: '@/Cover',
                backend: { file: 'local', path: 'cover.path' },
                runtimeFrom: 'coverPath',
            }),
            I({
                key: 'path.font',
                label: '字体目录',
                description:
                    '上传的字体文件保存位置。\n' +
                    '"@" 前缀表示相对于数据根目录。修改后需重启服务生效。',
                type: 'text',
                defaultValue: '@/font',
                backend: { file: 'local', path: 'font.path' },
                runtimeFrom: 'fontPath',
            }),
            I({
                key: 'path.tempDir',
                label: '临时文件目录',
                description:
                    '导出、PDF 生成等任务的临时工作目录。\n' +
                    '"@" 前缀表示相对于数据根目录。修改后需重启服务生效。',
                type: 'text',
                defaultValue: '@/temp',
                backend: { file: 'local', path: 'tempDir.path' },
                runtimeFrom: 'tempPath',
            }),
        ],
    },

    // ============ 6. 临时文件 ============
    {
        group: 'temp', groupLabel: '临时文件', order: 60,
        items: [
            I({ key: 'temp.outputPath', label: '输出路径', type: 'text', readonly: true, valueFrom: 'runtime.outputPath' }),
            I({
                key: 'temp.clean', label: '清理临时文件', type: 'action', action: 'cleanTemp', buttonText: '清理',
                status: 'warning'
            }),
        ],
    },
    
    // ============ 8. 调试设置 ============
    {
        group: 'debug', groupLabel: '调试设置', order: 80,
        items: [
            I({
                key: 'debug.level', label: '日志级别',
                description: '系统日志输出级别。数值越大输出越详细（none=0，error=1，warn=2，info=3，log=4，debug=5）。',
                type: 'select',
                options: [
                    { label: 'none', value: 'none' },
                    { label: 'error', value: 'error' },
                    { label: 'warn', value: 'warn' },
                    { label: 'info', value: 'info' },
                    { label: 'log', value: 'log' },
                    { label: 'debug', value: 'debug' },
                ],
                defaultValue: 'info',
                backend: { file: 'local', path: 'debug.level' },
            }),
        ],
    },

    // ============ 9. 收件箱 ============
    {
        group: 'inbox', groupLabel: '默认收件箱', order: 90,
        items: [
            I({
                key: 'inbox.address', label: '默认收件箱', type: 'text',
                description: '接收导出数据用的邮箱地址，如 Kindle 等。',
                backend: { group: KINDLE_INBOX, name: 'address' },
            }),
        ],
    },

    // ============ 10. 发件箱 ============
    {
        group: 'outbox', groupLabel: '发件箱', order: 100,
        items: [
            I({
                key: 'outbox.address', label: '发件箱', type: 'text',
                description: '用于向收件箱发出邮件，可通过免费邮箱获得。',
                atomicGroup: 'smtp',
                backend: { group: EMAIL_SETTING_GROUP, name: 'address' },
            }),
            I({
                key: 'outbox.password', label: '授权码/密码', type: 'password', sensitive: true,
                atomicGroup: 'smtp',
                backend: { group: EMAIL_SETTING_GROUP, name: 'password' },
            }),
        ],
    },
];

/** 通过 key 快速索引 */
export function findSettingItem(key) {
    for (const g of SETTING_SCHEMA) {
        const item = g.items.find((it) => it.key === key);
        if (item) return { group: g, item };
    }
    return null;
}
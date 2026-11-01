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
  SYSTEM_AUTO_TASK, UI_SETTING, DEBUG_SETTING,
} from './SystemConfigGroup.js';

/**
 * @typedef {'select'|'switch'|'number'|'text'|'password'|'color'|'action'} SettingType
 *
 * @typedef {Object} SettingItem
 * @property {string}   key            前端唯一 ID
 * @property {string}   label          显示名
 * @property {string}   [description]  说明
 * @property {SettingType} type
 * @property {Array<{label:string,value:any}>} [options]    静态选项
 * @property {string}   [optionsFrom]  动态选项来源（'fontList' | 'locales'）
 * @property {boolean}  [readonly]     只读（不可编辑）
 * @property {boolean}  [sensitive]    敏感字段（前端用密码框渲染，values 中脱敏）
 * @property {string}   [valueFrom]    只读值来源（'runtime.xxx'）
 * @property {string}   [atomicGroup]  同组字段一起提交
 * @property {{key:string, equals:any}} [visibleWhen] 条件显示
 * @property {{group:string, name:string}} [backend]  持久化位置；缺省表示非持久化
 * @property {any}      [defaultValue] 无值时的默认
 * @property {string}   [action]       type=action 时，POST /settings/actions/:action
 * @property {string}   [buttonText]   type=action 时的按钮文案
 * @property {string}   [status]       'warning' | 'disabled' | undefined（仅样式提示）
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

  // ============ 3. 数据存储 ============
  {
    group: 'data', groupLabel: '数据存储', order: 30,
    items: [
      I({ key: 'data.path', label: '用户数据存储', type: 'text', readonly: true, valueFrom: 'runtime.dataPath' }),
      I({ key: 'data.dbPath', label: '数据库路径', type: 'text', readonly: true, valueFrom: 'runtime.databasePath' }),
      I({
        key: 'data.compress', label: '数据库压缩', type: 'action',
        action: 'compressDB', buttonText: '压缩',
        description: '执行 VACUUM，回收空闲页；压缩期间写入会排队。',
      }),
    ],
  },

  // ============ 4. 本地书库 ============
  {
    group: 'inventory', groupLabel: '本地书库', order: 40,
    items: [
      I({ key: 'inventory.path', label: '库存图书路径', type: 'text', readonly: true, valueFrom: 'runtime.inventoryPath',
         description: '用于存储文件型图书，如 PDF、EPUB 等。' }),
      I({ key: 'inventory.open', label: '查看库存图书', type: 'action', action: 'openInventory', buttonText: '查看' }),
    ],
  },

  // ============ 5. 封面 ============
  {
    group: 'cover', groupLabel: '封面', order: 50,
    items: [
      I({ key: 'cover.path', label: '封面存储路径', type: 'text', readonly: true, valueFrom: 'runtime.coverPath' }),
    ],
  },

  // ============ 6. 临时文件 ============
  {
    group: 'temp', groupLabel: '临时文件', order: 60,
    items: [
      I({ key: 'temp.outputPath', label: '输出路径', type: 'text', readonly: true, valueFrom: 'runtime.outputPath' }),
      I({ key: 'temp.tempPath', label: '临时缓存路径', type: 'text', readonly: true, valueFrom: 'runtime.tempPath' }),
      I({ key: 'temp.clean', label: '清理临时文件', type: 'action', action: 'cleanTemp', buttonText: '清理',
         status: 'warning' }),
    ],
  },

  // ============ 7. 自动任务 ============
  {
    group: 'autowork', groupLabel: '自动任务', order: 70,
    items: [
      I({
        key: 'autowork.enabled', label: '开启自动任务', type: 'switch',
        atomicGroup: 'autowork',
        backend: { group: SYSTEM_AUTO_TASK, name: 'enabled' },
        defaultValue: false,
      }),
      I({
        key: 'autowork.interval', label: '执行间隔', type: 'number',
        description: '单位：秒；开启自动任务后生效。',
        atomicGroup: 'autowork',
        backend: { group: SYSTEM_AUTO_TASK, name: 'interval' },
        defaultValue: 3600,
        visibleWhen: { key: 'autowork.enabled', equals: true },
      }),
    ],
  },

  // ============ 8. 调试设置 ============
  {
    group: 'debug', groupLabel: '调试设置', order: 80,
    items: [
      I({
        key: 'debug.enabled', label: '开启调试',
        description: '开启后各模块的调试开关才可配置。',
        type: 'switch', backend: { group: DEBUG_SETTING, name: 'enabled' }, defaultValue: false,
      }),
      ...buildDebugItems(),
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

/** 调试子开关：全部 visibleWhen=debug.enabled */
function buildDebugItems() {
  const sw = (name, label) => I({
    key: `debug.${name}`, label, type: 'switch',
    backend: { group: DEBUG_SETTING, name },
    defaultValue: false,
    visibleWhen: { key: 'debug.enabled', equals: true },
  });
  return [
    sw('init', '监控模块装载情况'),
    sw('database', '开启数据库调试'),
    sw('workerPool', '开启线程池调试'),
    sw('email', '开启邮件服务调试'),
    sw('puppeteer', '开启爬虫调试'),
    sw('router', '开启路由调试'),
    sw('pdf', '开启 PDF 制作调试'),
    sw('bookIndex', '开启书籍目录更新调试'),
    sw('bookChapter', '开启书籍章节抓取调试'),
    sw('saveBookCover', '开启书籍封面抓取调试'),
  ];
}

/** 通过 key 快速索引 */
export function findSettingItem(key) {
  for (const g of SETTING_SCHEMA) {
    const item = g.items.find((it) => it.key === key);
    if (item) return { group: g, item };
  }
  return null;
}
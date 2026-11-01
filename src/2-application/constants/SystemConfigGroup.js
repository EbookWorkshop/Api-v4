/**
 * 系统配置分组
 * NOTE: 同组内的配置在语义上有关联（一起读写/一起清空），不同组之间无依赖。
 */

/** 发件邮箱账号 */
export const EMAIL_SETTING_GROUP = 'send_email_account';

/** Kindle / 默认收件箱 */
export const KINDLE_INBOX = 'kindle_inbox';

/** 系统默认字体（阅读 + UI） */
export const SYSTEM_DEFAULT_FONT = 'system_default_font';

/** 数据库版本 */
export const DATABASE_VERSION = 'database_version';

/** 站点抓取设置（Timeou/UA/Scraping），Name 为站点 host */
export const WEBSITE_TIMEOUT = 'website_timeout';
export const WEBSITE_USERAGENT = 'website_useragent';
export const WEBSITE_SCRAPING = 'website_scraping';

/** 阅读偏好 */
export const READING_HABIT = 'reading_habit';

/** 自动任务（AutoTaskSchedulerService 用） */
export const SYSTEM_AUTO_TASK = 'system_auto_task';

// ===== 新增分组（重构后）=====

/** 界面设置（语言、主题、UI 字体） */
export const UI_SETTING = 'ui';

/** 调试设置（总开关 + 各模块开关） */
export const DEBUG_SETTING = 'debug';
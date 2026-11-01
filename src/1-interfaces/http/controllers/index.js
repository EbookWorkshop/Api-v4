// src/1-interfaces/http/controllers/index.js
import { BookController } from './BookController.js';
import { VolumeController } from "./VolumeController.js"
import { ChapterController } from './ChapterController.js';
import { TagController } from './TagController.js';
import { FontController } from "./FontController.js";
import { WebBookController } from "./WebBookController.js"
import { WebBookSourceURLController } from "./WebBookSourceURLController.js"
import { WebBookChapterURLController } from "./WebBookChapterURLController.js"
import { ReviewBookController } from "./ReviewBookController.js"
import { ReviewRuleController } from "./ReviewRuleController.js"
import { ReviewRuleUsingController } from "./ReviewRuleUsingController.js"
import { AssetsController } from "./AssetsController.js"
import { EmailController } from './EmailController.js';
import { RuleForWebController } from "./RuleForWebController.js"
import { ImportController } from './ImportController.js';
import { ExportController } from './ExportController.js';
import { ServiceController } from "./ServiceController.js"
import { BookmarkController } from "./BookmarkController.js";
import { AutoTaskController } from "./AutoTaskController.js";
import { StorageController } from "./StorageController.js";
import { SettingController } from './SettingController.js';
//文档
import { AsyncApiController } from "./AsyncApiController.js"
import { SwaggerController } from "./SwaggerController.js";


/**
 * 
 * @param {*} services 
 * @returns 
 */
export function createControllers(services, config) {
    const { bookQuery, bookCommand, bookDetailQuery } = services;
    const { tagQuery, tagCommand } = services;

    //注意：路由聚合器的设计要求了，路由对应的控制器必须是路由模块名字的小骆峰名字。即：abcRouter必须对应的控制器为abc。
    return {
        book: new BookController(bookQuery, bookCommand, bookDetailQuery, services.bookAnalysis),
        webBook: new WebBookController(services.webBookQuery, services.webBookCommand, services.webBookDetailQuery, bookCommand, services.task),
        webBookSourceURL: new WebBookSourceURLController(services.webBookSourceURL),
        webBookChapterURL: new WebBookChapterURLController(services.webBookChapterURL),
        volume: new VolumeController(services.volumeQuery, services.volumeCommand),
        chapter: new ChapterController(services.chapterQuery, services.chapterCommand),
        tag: new TagController(tagQuery, tagCommand),
        font: new FontController(services.font),
        bookmark: new BookmarkController(services.bookmark),

        ruleForWeb: new RuleForWebController(services.ruleForWebQuery, services.ruleForWebCommand),
        reviewRule: new ReviewRuleController(services.reviewRuleQuery, services.reviewRuleCommand),
        reviewRuleUsing: new ReviewRuleUsingController(services.reviewRuleUsing),
        reviewBook: new ReviewBookController(services.reviewBook),
        assets: new AssetsController(services.assets),
        email: new EmailController(services.email),

        import: new ImportController(services.import),
        export: new ExportController(services.task),
        service: new ServiceController(services.serviceQuery, services.task, services.batchProgressTracker, services.pdf),
        storage: new StorageController(services.storage),
        autoTask: new AutoTaskController(services.autoTaskScheduler),
        setting: new SettingController(services.setting),
        asyncApi: new AsyncApiController(config),
        swagger: new SwaggerController(config),
    };
}
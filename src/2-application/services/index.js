import path from 'node:path';
import { ITransaction } from "../ports/ITransaction.js"
import { BookQueryService } from './BookQueryService.js';
import { BookCommandService } from './BookCommandService.js';
import { BookDetailQueryService } from "./BookDetailQueryService.js";
import { VolumeQueryService } from './VolumeQueryService.js';
import { VolumeCommandService } from './VolumeCommandService.js';
import { ChapterQueryService } from "./ChapterQueryService.js"
import { ChapterCommandService } from './ChapterCommandService.js';
import { BookmarkService } from './BookmarkService.js';
import { BookAnalysisService } from './BookAnalysisService.js';

import { WebBookQueryService } from "./WebBookQueryService.js"
import { WebBookDetailQueryService } from './WebBookDetailQueryService.js';
import { WebBookCommandService } from './WebBookCommandService.js';
import { WebBookSourceURLService } from './WebBookSourceURLService.js';
import { WebBookChapterURLService } from './WebBookChapterURLService.js';
import { WebBookChapterService } from "./WebBookChapterService.js";
import { WebBookSyncService } from "./WebBookSyncService.js"
import { CoverService } from "./CoverService.js"
import { SettingService } from './SettingService.js';
import { SystemConfigService } from "./SystemConfigService.js";
import { TagQueryService } from './TagQueryService.js';
import { TagCommandService } from "./TagCommandService.js";
import { EmailService } from "./EmailService.js";
import { NodemailerEmailSender } from '../../4-infrastructure/email/NodemailerEmailSender.js';

import { FontService } from './FontService.js';
import { ServiceServer } from "../../4-infrastructure/server/ServiceServer.js"
import { FileSystemScanner } from '../../4-infrastructure/server/adapters/FileSystemScanner.js';
import { FileSystemWriter } from '../../4-infrastructure/server/adapters/FileSystemWriter.js';

import { ReviewRuleQueryService } from './ReviewRuleQueryService.js';
import { ReviewRuleCommandService } from './ReviewRuleCommandService.js';
import { TextCleanupService } from "./TextCleanupService.js"

import { RuleForWebQueryService } from './RuleForWebQueryService.js';
import { RuleForWebCommandService } from './RuleForWebCommandService.js';
import { ReviewDictionaryService } from "./ReviewDictionaryService.js";
import { ReviewRuleUsingService } from './ReviewRuleUsingService.js';
import { BookReviewService } from './BookReviewService.js';

import { AutoTaskSchedulerService } from './AutoTaskSchedulerService.js';
import { AssetsService } from './AssetsService.js';
import { PdfService } from './PdfService.js';
import { BatchProgressTracker } from "./BatchProgressTracker.js";

import { TaskSchedulerService } from "./TaskSchedulerService.js";
import { ServiceQueryService } from './ServiceQueryService.js';
import { ImportService } from "./ImportService.js";
import { StorageService } from "./StorageService.js";

// import { MemoryCache } from "../../4-infrastructure/cache/MemoryCache.js";
import { PdfGenerator } from '../../4-infrastructure/server/generators/PdfGenerator.js';
/**
 * 服务层 组装所有 Service
 * @param {*} repositories 
 * @param {ITransaction} databaseTransaction 
 * @param {*} workerPool 
 * @param {*} eventManager 
 * @param {*} cron 
 * @param {Object} config 
 * @returns 
 */
export function createServices(repositories, databaseTransaction, memoryCache, workerPool, eventManager, cron, config = {}) {
    const { ebookRepository, volumeRepository, indexRepository, chapterRepository, bookmarkRepository } = repositories;
    const { tagRepository, systemConfigRepository, } = repositories;

    const bookDetailQueryService = new BookDetailQueryService(ebookRepository, volumeRepository, indexRepository, chapterRepository, bookmarkRepository);

    // ========== 基础服务 ==========
    const systemConfigService = new SystemConfigService(systemConfigRepository);
    const fileScanner = new FileSystemScanner(path.join(process.cwd(), config?.repository.path));
    const fileWriter = new FileSystemWriter(path.join(process.cwd(), config?.repository.path));
    const emailSender = new NodemailerEmailSender();
    const fontService = new FontService(
        systemConfigService,
        fileScanner,
        fileWriter,
        config.font.path,        //字体目录路径
        '/font'
    );
    // const memoryCache = new MemoryCache();
    const textCleanup = new TextCleanupService(repositories.reviewRuleRepository, memoryCache);
    const batchProgressTracker = new BatchProgressTracker(eventManager);
    const task = new TaskSchedulerService(workerPool, batchProgressTracker);
    const reviewBookService = new BookReviewService(
        chapterRepository,
        // repositories.reviewRuleRepository,
        databaseTransaction
    );
    const rdSer = new ReviewDictionaryService(repositories.dictionaryRepository);
    const chapterQuery = new ChapterQueryService(chapterRepository, textCleanup);
    const webBookQueryService = new WebBookQueryService(repositories.webBookRepository, repositories.webBookSourceURLRepository);
    const coverService = new CoverService(fileWriter, null, config);
    const webBookChapterService = new WebBookChapterService(
        databaseTransaction,
        repositories.chapterRepository,
        repositories.webBookChapterRepository,
        repositories.webBookChapterURLRepository
    );
    const webBookSync = new WebBookSyncService(task, repositories.webBookChapterRepository, repositories.webBookRepository);
    const settingService = new SettingService(systemConfigService, config, {
        compressDB: async () => {
            // 复用现有 TaskSchedulerService 提交压缩任务
            return task.submitCompressDdatabase();
        },
        cleanTemp: async () => {
            // TODO: 实现临时文件清理（后续单独 PR）
            return { cleaned: 0, message: '临时文件清理待实现' };
        },
        openInventory: async () => ({ opened: true }), // 前端本地处理，后端透传
    });
    return {
        bookQuery: new BookQueryService(ebookRepository),
        bookDetailQuery: bookDetailQueryService,
        bookCommand: new BookCommandService(ebookRepository, chapterRepository, databaseTransaction, coverService),
        bookAnalysis: new BookAnalysisService(ebookRepository, chapterRepository, systemConfigService),

        webBookQuery: webBookQueryService,
        webBookDetailQuery: new WebBookDetailQueryService(repositories.webBookRepository, bookDetailQueryService),
        webBookCommand: new WebBookCommandService(repositories.webBookRepository, databaseTransaction, ebookRepository, chapterRepository, repositories.webBookSourceURLRepository, webBookChapterService),
        webBookSourceURL: new WebBookSourceURLService(repositories.webBookSourceURLRepository, repositories.webBookChapterURLRepository, repositories.webBookRepository, databaseTransaction),
        webBookChapterURL: new WebBookChapterURLService(repositories.webBookChapterURLRepository, webBookQueryService),

        volumeQuery: new VolumeQueryService(volumeRepository),
        volumeCommand: new VolumeCommandService(volumeRepository),

        chapterQuery,
        chapterCommand: new ChapterCommandService(chapterRepository, indexRepository, volumeRepository, databaseTransaction),

        tagQuery: new TagQueryService(tagRepository),
        tagCommand: new TagCommandService(tagRepository /*, databaseTransaction */),
        bookmark: new BookmarkService(bookmarkRepository),

        systemConfig: systemConfigService,
        email: new EmailService(emailSender, systemConfigService, databaseTransaction, eventManager),
        font: fontService,
        pdf: new PdfService(new PdfGenerator(config.tempDir.path), chapterQuery, fileScanner, config),

        reviewRuleQuery: new ReviewRuleQueryService(repositories.reviewRuleRepository),
        reviewRuleCommand: new ReviewRuleCommandService(repositories.reviewRuleRepository, chapterRepository),
        reviewRuleUsing: new ReviewRuleUsingService(repositories.reviewRuleUsingRepository),
        reviewBook: reviewBookService,
        ruleForWebQuery: new RuleForWebQueryService(repositories.ruleForWebRepository, systemConfigService, rdSer),
        ruleForWebCommand: new RuleForWebCommandService(repositories.ruleForWebRepository, rdSer, systemConfigService, databaseTransaction, fileScanner, task),

        autoTaskScheduler: new AutoTaskSchedulerService({ systemConfigService, cron, taskScheduler: task, webBookSync, cache: memoryCache }),
        assets: new AssetsService(fileScanner, fileWriter, config),
        import: new ImportService(fileWriter, config.archive?.path),
        serviceQuery: new ServiceQueryService(config, new ServiceServer(config)),
        batchProgressTracker, task,
        workerPool,
        storage: new StorageService(repositories.storageRepository), setting: settingService,
    };
}
/**
 * @swagger
 * components:
 *   schemas:
 *     BookAnalysisChapterItem:
 *       type: object
 *       description: 单章文本统计结果
 *       properties:
 *         chapterId:
 *           type: integer
 *           description: 章节 ID（目录项 ID）
 *           example: 49017
 *         chapterTitle:
 *           type: string
 *           description: 章节标题
 *           example: "一、演绎法的研究"
 *         paragraphs:
 *           type: integer
 *           description: 段落数
 *           example: 12
 *         words:
 *           type: integer
 *           description: 字数（去除噪声字符后）
 *           example: 1523
 *         readingTime:
 *           type: number
 *           description: 预计阅读时长（分钟）
 *           example: 6.1
 *       required:
 *         - chapterId
 *         - chapterTitle
 *         - paragraphs
 *         - words
 *         - readingTime
 *
 *     BookAnalysisResult:
 *       type: object
 *       description: 书籍文本规模统计结果
 *       properties:
 *         totalChapters:
 *           type: integer
 *           description: 章节总数（含空章节）
 *           example: 100
 *         emptyChapters:
 *           type: integer
 *           description: 空章节数（Content 为 null）
 *           example: 3
 *         totalWords:
 *           type: integer
 *           description: 总字数
 *           example: 152300
 *         totalParagraphs:
 *           type: integer
 *           description: 总段落数
 *           example: 1200
 *         readingTime:
 *           type: number
 *           description: 预计总阅读时长（分钟）
 *           example: 609.2
 *         wpm:
 *           type: integer
 *           description: 采用的阅读速度（字/分钟）
 *           example: 250
 *         avgWordsPerChapter:
 *           type: string
 *           description: 平均每章字数（保留两位小数的字符串）
 *           example: "1523.00"
 *         avgParagraphsPerChapter:
 *           type: string
 *           description: 平均每章段落数（保留两位小数的字符串）
 *           example: "12.00"
 *         chapters:
 *           type: array
 *           description: 各章节的统计明细
 *           items:
 *             $ref: '#/components/schemas/BookAnalysisChapterItem'
 *       required:
 *         - totalChapters
 *         - emptyChapters
 *         - totalWords
 *         - totalParagraphs
 *         - readingTime
 *         - wpm
 *         - avgWordsPerChapter
 *         - avgParagraphsPerChapter
 *         - chapters
 *
 *     BookAnalysisResponse:
 *       allOf:
 *         - $ref: '#/components/schemas/ApiResponse'
 *         - type: object
 *           properties:
 *             data:
 *               $ref: '#/components/schemas/BookAnalysisResult'
 *       required:
 *         - data
 *
 *   examples:
 *     BookAnalysisSuccess:
 *       summary: 书籍文本统计成功响应示例
 *       value:
 *         code: 20000
 *         msg: "success"
 *         timestamp: "2026-10-15T10:00:00.000Z"
 *         data:
 *           totalChapters: 100
 *           emptyChapters: 3
 *           totalWords: 152300
 *           totalParagraphs: 1200
 *           readingTime: 609.2
 *           wpm: 250
 *           avgWordsPerChapter: "1523.00"
 *           avgParagraphsPerChapter: "12.00"
 *           chapters:
 *             - chapterId: 49017
 *               chapterTitle: "一、演绎法的研究"
 *               paragraphs: 12
 *               words: 1523
 *               readingTime: 6.1
 *             - chapterId: 49018
 *               chapterTitle: "二、犯罪现场"
 *               paragraphs: 10
 *               words: 1280
 *               readingTime: 5.1
 */
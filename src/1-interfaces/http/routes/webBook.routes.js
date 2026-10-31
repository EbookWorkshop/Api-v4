import Router from '@koa/router';
import { WebBookController } from '../controllers/WebBookController.js';

/**
 * 
 * @param {WebBookController} bookController 
 * @returns 
 */
export function createWebBookRoutes(bookController) {
    const router = new Router({ prefix: '/library/webbook' });
    router.get('/', (ctx) => bookController.getBookById(ctx));
    router.get('/list', (ctx) => bookController.listBooks(ctx));
    router.get('/sources', (ctx) => bookController.getWebBookSources(ctx));
    router.get('/defsources', (ctx) => bookController.getWebBookDefSources(ctx));

    router.post('/', (ctx) => bookController.createWebBook(ctx));
    router.post('/crawler', (ctx) => bookController.createWebBookByCrawler(ctx));
    router.post('/sources', (ctx) => bookController.addWebBookSources(ctx));
    router.post('/autosync', (ctx) => bookController.setAutoSync(ctx));
    router.post('/singlechapter', (ctx) => bookController.collectSingleChapter(ctx));
    router.post('/fetchlist', (ctx) => bookController.fetchList(ctx));

    router.put('/sources', (ctx) => bookController.editWebBookSources(ctx));

    router.patch('/mergeindex', (ctx) => bookController.updateWebBookIndex(ctx));
    router.patch('/updatechapter', (ctx) => bookController.updateWebBookChapters(ctx));

    router.delete('/', (ctx) => bookController.deleteBook(ctx));
    router.delete('/sources', (ctx) => bookController.deleteWebBookSources(ctx));
    return router;
}
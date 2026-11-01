import Router from '@koa/router';

export function createSettingRoutes(controller) {
  const router = new Router({ prefix: '/settings' });
  router.get('/schema', (ctx) => controller.getSchema(ctx));
  router.get('/values', (ctx) => controller.getValues(ctx));
  router.patch('/values', (ctx) => controller.patchValues(ctx));
  router.post('/actions/:action', (ctx) => controller.runAction(ctx));
  return router;
}
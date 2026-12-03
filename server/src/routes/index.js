import { Router } from 'express';
import { createListsRouter } from './lists.js';
import { createTasksRouter } from './tasks.js';

// Every API URL in one place. Mounted at /api in app.js.
export function createApiRouter(service) {
  const router = Router();

  router.use('/lists', createListsRouter(service));
  router.use('/lists/:listId/tasks', createTasksRouter(service));

  return router;
}

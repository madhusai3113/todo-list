import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createListsRouter } from './routes/lists.js';
import { createTodoService } from './services/todoService.js';

// No listen() here: index.js starts the server, tests use createApp() directly.
// The store is passed in, so each test can use a fresh one.
export function createApp({ store }) {
  const app = express();
  const service = createTodoService(store);

  app.use(express.json());

  app.use('/api/lists', createListsRouter(service));

  // These two must stay last, after every route.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

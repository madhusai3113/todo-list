import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';
import { createTodoService } from './services/todoService.js';

// No listen() here: index.js starts the server, tests use createApp() directly.
// The models are passed in, so tests can use the test database.
export function createApp({ models }) {
  const app = express();
  const service = createTodoService(models);

  app.use(express.json());

  app.use('/api', createApiRouter(service));

  // These two must stay last, after every route.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

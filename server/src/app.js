import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// No listen() here: index.js starts the server, tests use createApp() directly.
export function createApp() {
  const app = express();

  app.use(express.json());

  // These two must stay last, after every route.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

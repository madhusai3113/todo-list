import express from 'express';

// No listen() here: index.js starts the server, tests use createApp() directly.
export function createApp() {
  const app = express();

  app.use(express.json());

  return app;
}

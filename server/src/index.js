import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 8000;

createApp().listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

import { createApp } from './app.js';
import { createMemoryStore } from './store/memoryStore.js';

const PORT = Number(process.env.PORT) || 8000;

createApp({ store: createMemoryStore() }).listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

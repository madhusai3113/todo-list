import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Every setting comes from here. Values are read from server/.env (copy
// .env.example to start); variables already set in the shell win.
const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export const config = {
  port: Number(process.env.PORT) || 8000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME || 'todo',
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  },
  // The tests' own database, so they never touch the app's data.
  testDatabase: process.env.DB_TEST_NAME || 'todo_test',
};

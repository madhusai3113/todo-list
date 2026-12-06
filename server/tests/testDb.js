import { afterAll, beforeEach } from 'vitest';
import { config } from '../src/config.js';
import { createSequelize } from '../src/db/sequelize.js';
import { initModels } from '../src/models/index.js';

// The same MySQL server and login as the app, but a separate database.
export const testDbConfig = { ...config.db, database: config.testDatabase };

// Connects a test file to the test database. Every test starts with empty
// tables, and the connection closes when the file is done.
export function useTestDb() {
  const sequelize = createSequelize(testDbConfig);
  const models = initModels(sequelize);

  // Deleting the lists deletes their tasks too (ON DELETE CASCADE).
  beforeEach(() => sequelize.query('DELETE FROM lists'));
  afterAll(() => sequelize.close());

  return { models };
}

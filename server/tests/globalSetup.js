import { migrate } from '../src/db/migrate.js';
import { createDatabaseIfMissing, createSequelize } from '../src/db/sequelize.js';
import { testDbConfig } from './testDb.js';

// Creates and migrates the test database once, before any test file runs.
export async function setup() {
  try {
    await createDatabaseIfMissing(testDbConfig);
  } catch (err) {
    throw new Error(
      `The tests need MySQL. Check that it's running and that server/.env has the right login. (${err.message})`,
      { cause: err },
    );
  }

  const sequelize = createSequelize(testDbConfig);
  try {
    await migrate(sequelize);
  } finally {
    await sequelize.close();
  }
}

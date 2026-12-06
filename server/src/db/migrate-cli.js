// Migration commands, run through npm scripts:
//   npm run db:migrate        apply every pending migration
//   npm run db:migrate:undo   undo the last applied migration
// Umzug's built-in CLI also has `pending` and `executed` to list them.
import { createMigrator } from './migrate.js';
import { createDatabaseIfMissing, createSequelize } from './sequelize.js';

// One plain line per step, e.g. "migrated 20261206000000-create-lists-and-tasks.js".
const logger = {
  info: ({ event, name, message }) => console.log(message ?? `${event} ${name}`),
  warn: console.warn,
  error: console.error,
  debug: () => {},
};

await createDatabaseIfMissing();
const sequelize = createSequelize();

try {
  await createMigrator(sequelize, { logger }).runAsCLI();
} finally {
  await sequelize.close();
}

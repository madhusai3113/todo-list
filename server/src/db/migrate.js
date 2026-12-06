import { fileURLToPath, pathToFileURL } from 'node:url';
import { Sequelize } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';

const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations/', import.meta.url));

// Finds the migration files and records which have run in the SequelizeMeta
// table (as sequelize-cli does). Pass a logger to print each step.
export function createMigrator(sequelize, { logger } = {}) {
  return new Umzug({
    migrations: {
      glob: ['*.js', { cwd: MIGRATIONS_DIR }],
      // Calls each file's up/down(queryInterface, Sequelize), the sequelize-cli format.
      resolve: ({ name, path, context }) => ({
        name,
        up: async () => (await import(pathToFileURL(path))).up(context, Sequelize),
        down: async () => (await import(pathToFileURL(path))).down(context, Sequelize),
      }),
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger,
  });
}

// Runs every migration that hasn't run yet, in filename order.
export function migrate(sequelize) {
  return createMigrator(sequelize).up();
}

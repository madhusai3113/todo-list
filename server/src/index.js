import { createApp } from './app.js';
import { config } from './config.js';
import { migrate } from './db/migrate.js';
import { createDatabaseIfMissing, createSequelize } from './db/sequelize.js';
import { initModels } from './models/index.js';

const sequelize = createSequelize();

try {
  // Creates the database if needed and brings its tables up to date
  // before the API accepts requests.
  await createDatabaseIfMissing();
  await migrate(sequelize);
} catch (err) {
  console.error(`Could not set up MySQL at ${config.db.host}:${config.db.port}: ${err.message}`);
  console.error('Check that MySQL is running and that server/.env has the right login.');
  process.exit(1);
}

createApp({ models: initModels(sequelize) }).listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

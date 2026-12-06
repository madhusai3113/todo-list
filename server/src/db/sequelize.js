import { Sequelize } from 'sequelize';
import { config } from '../config.js';

export function createSequelize(db = config.db, database = db.database) {
  return new Sequelize(database, db.username, db.password, {
    host: db.host,
    port: db.port,
    dialect: 'mysql',
    logging: false,
    dialectOptions: {
      // MySQL 8's default sign-in (caching_sha2_password) needs the server's
      // public key the first time a user connects after MySQL starts. Fine
      // for a local database; a remote one should use TLS instead.
      allowPublicKeyRetrieval: true,
    },
  });
}

// Creates the database if it doesn't exist yet, so setting up only needs
// a MySQL login in .env.
export async function createDatabaseIfMissing(db = config.db) {
  const server = createSequelize(db, '');
  try {
    await server.getQueryInterface().createDatabase(db.database);
  } finally {
    await server.close();
  }
}

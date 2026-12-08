const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

async function runSqlFile(connection, filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  await connection.query(sql);
}

async function main() {
  console.log(`Connecting to MySQL at ${env.db.host}:${env.db.port} as ${env.db.user}...`);
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    charset: 'utf8',
  });

  try {
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

    console.log('Executing database/schema.sql...');
    await runSqlFile(connection, schemaPath);
    console.log('Executing database/seed.sql...');
    await runSqlFile(connection, seedPath);

    console.log('CableConnect database initialized and seeded successfully!');
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});

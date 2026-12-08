const env = require('./src/config/env');
const { pool } = require('./src/config/db');
const app = require('./src/app');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connection verified successfully.');
  } catch (err) {
    console.warn('Warning: Could not verify MySQL connection at startup:', err.message);
    console.warn('Make sure MySQL is running and .env credentials are configured.');
  }

  app.listen(env.port, () => {
    console.log(`CableConnect API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

start();

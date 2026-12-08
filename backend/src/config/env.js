const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'cableconnect',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'cableconnect_dev_secret_change_in_production_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || 'cableconnect_sandbox_hmac_secret_2026',
  },
  notifyMode: process.env.NOTIFY_MODE || 'console',
  maxUploadMb: parseInt(process.env.MAX_UPLOAD_MB || '5', 10),
};

env.razorpay.isLiveTestConfigured =
  Boolean(env.razorpay.keyId) &&
  !env.razorpay.keyId.startsWith('rzp_test_demo') &&
  Boolean(process.env.RAZORPAY_KEY_SECRET);

module.exports = env;

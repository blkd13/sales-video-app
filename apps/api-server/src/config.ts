import dotenv from 'dotenv';

dotenv.config({ path: '../../.env' });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Azure Communication Services
  acsConnectionString: process.env.ACS_CONNECTION_STRING || '',

  // CORS origins
  corsOrigins: [
    process.env.SALES_PORTAL_URL || 'http://localhost:5173',
    process.env.CUSTOMER_APP_URL || 'http://localhost:5174',
  ],

  // Session settings
  sessionTtlSeconds: 60 * 60 * 24, // 24 hours
};

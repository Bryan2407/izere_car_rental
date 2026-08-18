// ============================================================
// Environment Configuration
// Validates required env variables at startup.
// ============================================================

import dotenv from 'dotenv';

dotenv.config();

const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const optionalEnv = (key: string, defaultValue = ''): string => {
  return process.env[key] ?? defaultValue;
};

const isProduction = optionalEnv('NODE_ENV', 'development') === 'production';

// In production, Cloudinary is required. In development, it can be left empty
// (uploads will fail but the server will still start for local testing).
const cloudinaryEnv = (key: string): string => {
  const value = process.env[key] ?? '';
  if (!value && isProduction) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  // Server
  NODE_ENV: optionalEnv('NODE_ENV', 'development'),
  PORT: parseInt(optionalEnv('PORT', '5000'), 10),
  API_VERSION: optionalEnv('API_VERSION', 'v1'),
  isProduction,

  // MongoDB
  MONGO_URI: requireEnv('MONGO_URI'),
  MONGO_DB_NAME: optionalEnv('MONGO_DB_NAME', 'izere-car-rental'),

  // JWT
  JWT_ACCESS_SECRET: requireEnv('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: requireEnv('JWT_REFRESH_SECRET'),
  JWT_ACCESS_EXPIRES_IN: optionalEnv('JWT_ACCESS_EXPIRES_IN', '15m'),
  JWT_REFRESH_EXPIRES_IN: optionalEnv('JWT_REFRESH_EXPIRES_IN', '7d'),

  // Password Reset
  PASSWORD_RESET_SECRET: requireEnv('PASSWORD_RESET_SECRET'),
  PASSWORD_RESET_EXPIRES_IN: optionalEnv('PASSWORD_RESET_EXPIRES_IN', '10m'),

  // Bcrypt
  BCRYPT_SALT_ROUNDS: parseInt(optionalEnv('BCRYPT_SALT_ROUNDS', '12'), 10),

  // Account lockout
  MAX_LOGIN_ATTEMPTS: parseInt(optionalEnv('MAX_LOGIN_ATTEMPTS', '5'), 10),
  LOCK_TIME_MINUTES: parseInt(optionalEnv('LOCK_TIME_MINUTES', '30'), 10),

  // CORS
  CLIENT_URL: optionalEnv('CLIENT_URL', 'http://localhost:3000'),
  ALLOWED_ORIGINS: optionalEnv('ALLOWED_ORIGINS', 'http://localhost:3000').split(','),

  // Cloudinary (required in production only)
  CLOUDINARY_CLOUD_NAME: cloudinaryEnv('CLOUDINARY_CLOUD_NAME'),
  CLOUDINARY_API_KEY: cloudinaryEnv('CLOUDINARY_API_KEY'),
  CLOUDINARY_API_SECRET: cloudinaryEnv('CLOUDINARY_API_SECRET'),

  // MTN MoMo
  MTN_MOMO_BASE_URL: optionalEnv('MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com'),
  MTN_MOMO_SUBSCRIPTION_KEY: optionalEnv('MTN_MOMO_SUBSCRIPTION_KEY', ''),
  MTN_MOMO_API_USER: optionalEnv('MTN_MOMO_API_USER', ''),
  MTN_MOMO_API_KEY: optionalEnv('MTN_MOMO_API_KEY', ''),
  MTN_MOMO_ENVIRONMENT: optionalEnv('MTN_MOMO_ENVIRONMENT', 'sandbox'),
  MTN_MOMO_CALLBACK_URL: optionalEnv('MTN_MOMO_CALLBACK_URL', ''),

  // Airtel Money
  AIRTEL_MONEY_BASE_URL: optionalEnv('AIRTEL_MONEY_BASE_URL', 'https://openapi.airtel.africa'),
  AIRTEL_MONEY_CLIENT_ID: optionalEnv('AIRTEL_MONEY_CLIENT_ID', ''),
  AIRTEL_MONEY_CLIENT_SECRET: optionalEnv('AIRTEL_MONEY_CLIENT_SECRET', ''),
  AIRTEL_MONEY_CALLBACK_URL: optionalEnv('AIRTEL_MONEY_CALLBACK_URL', ''),

  // Email
  SMTP_HOST: optionalEnv('SMTP_HOST', 'smtp.gmail.com'),
  SMTP_PORT: parseInt(optionalEnv('SMTP_PORT', '587'), 10),
  SMTP_USER: optionalEnv('SMTP_USER', ''),
  SMTP_PASS: optionalEnv('SMTP_PASS', ''),
  EMAIL_FROM: optionalEnv('EMAIL_FROM', 'noreply@izere-car-rental.com'),

  // Logging
  LOG_LEVEL: optionalEnv('LOG_LEVEL', 'debug'),

  // WhatsApp Cloud API (Meta)
  WHATSAPP_API_BASE_URL: optionalEnv('WHATSAPP_API_BASE_URL', 'https://graph.facebook.com'),
  WHATSAPP_API_VERSION: optionalEnv('WHATSAPP_API_VERSION', 'v20.0'),
  WHATSAPP_PHONE_NUMBER_ID: optionalEnv('WHATSAPP_PHONE_NUMBER_ID', ''),
  WHATSAPP_BUSINESS_ACCOUNT_ID: optionalEnv('WHATSAPP_BUSINESS_ACCOUNT_ID', ''),
  WHATSAPP_ACCESS_TOKEN: optionalEnv('WHATSAPP_ACCESS_TOKEN', ''),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: optionalEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN', ''),
  WHATSAPP_WEBHOOK_SECRET: optionalEnv('WHATSAPP_WEBHOOK_SECRET', ''),
  WHATSAPP_BOOKING_CONFIRMED_TEMPLATE: optionalEnv('WHATSAPP_BOOKING_CONFIRMED_TEMPLATE', ''),
  WHATSAPP_PAYMENT_RECEIVED_TEMPLATE: optionalEnv('WHATSAPP_PAYMENT_RECEIVED_TEMPLATE', ''),
} as const;

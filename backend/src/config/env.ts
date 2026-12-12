import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized application configuration loaded from environment variables
 * with sensible defaults for local development.
 */
export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'stagepass-dev-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  dbPath: process.env.DB_PATH ?? path.resolve(__dirname, '../../data/database.sqlite'),
};

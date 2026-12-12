import { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController';
import { errorHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { AuthService } from './services/authService';

/**
 * Builds and wires the Express application with all repositories, services,
 * controllers, and routes bound to the provided SQLite database connection.
 */
export function createApp(db: DatabaseSync): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);
  return app;
}

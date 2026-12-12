import { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController';
import { EventController } from './controllers/eventController';
import { errorHandler } from './middleware/errorHandler';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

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

  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController));

  app.use(errorHandler);
  return app;
}

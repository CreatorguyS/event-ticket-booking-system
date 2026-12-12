import { createApp } from './app';
import { createDatabaseConnection, initializeSchema } from './config/database';
import { env } from './config/env';
import { seedDatabase } from './config/seed';

async function bootstrap(): Promise<void> {
  const db = createDatabaseConnection(env.dbPath);
  initializeSchema(db);
  await seedDatabase(db);

  const app = createApp(db);

  app.listen(env.port, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${env.port}`);
    console.log(`SQLite database: ${env.dbPath}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import { createApp } from '../backend/src/app';
import { createDatabaseConnection, initializeSchema } from '../backend/src/config/database';
import { seedDatabase } from '../backend/src/config/seed';

const dbPath = process.env.DB_PATH || '/tmp/stagepass.sqlite';

let appPromise: Promise<ReturnType<typeof createApp>> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const db = createDatabaseConnection(dbPath);
      initializeSchema(db);
      await seedDatabase(db);
      return createApp(db);
    })();
  }
  return appPromise;
}

export default async function handler(req: any, res: any) {
  const app = await getApp();
  return app(req, res);
}

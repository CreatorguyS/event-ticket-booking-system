import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';

/**
 * Seeds initial demo accounts and upcoming sample events when the database is empty.
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const userCountRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (userCountRow.count === 0) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const userHash = await bcrypt.hash('User@123', 10);

    db.prepare('INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)').run(
      'StagePass Admin',
      'admin@stagepass.com',
      adminHash,
      'admin'
    );
    db.prepare('INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)').run(
      'Alex Rivera',
      'demo@stagepass.com',
      userHash,
      'user'
    );
  }

  const eventCountRow = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
  if (eventCountRow.count === 0) {
    const daysFromNow = (days: number, hour = 19): string => {
      const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      date.setUTCHours(hour, 0, 0, 0);
      return date.toISOString();
    };

    const insertEvent = db.prepare(`
      INSERT INTO events (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const sampleEvents = [
      ['CON-2027-01', 'Midnight Neon Symphony', 'Skyline Amphitheatre', 'concert', daysFromNow(5, 20), 79.0, 120],
      ['CONF-2027-02', 'Cloud & AI Builders Summit', 'Metro Convention Center', 'conference', daysFromNow(9, 9), 199.0, 250],
      ['SPRT-2027-03', 'Premier League All-Stars', 'National Arena', 'sports', daysFromNow(14, 18), 95.0, 40],
      ['THTR-2027-04', 'The Phantom Encore', 'Royal Lyric Theatre', 'theatre', daysFromNow(18, 19), 110.0, 65],
      ['CON-2027-05', 'Acoustic Sunset Sessions', 'Harborfront Pavilion', 'concert', daysFromNow(22, 17), 55.0, 8],
      ['CONF-2027-06', 'Design Systems Live', 'Innovation Hub Hall B', 'conference', daysFromNow(30, 10), 149.0, 0],
    ] as const;

    for (const evt of sampleEvents) {
      insertEvent.run(...evt);
    }
  }
}

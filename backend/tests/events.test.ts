import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../src/app';
import { createDatabaseConnection, initializeSchema } from '../src/config/database';

const TEST_DB_PATH = path.resolve(__dirname, '../test-data/events-test.sqlite');

const futureDate = (daysAhead: number): string =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Events API (/api/events)', () => {
  let db: ReturnType<typeof createDatabaseConnection>;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeAll(() => {
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
    db = createDatabaseConnection(TEST_DB_PATH);
    initializeSchema(db);
    app = createApp(db);
  });

  beforeEach(async () => {
    db.exec('DELETE FROM bookings; DELETE FROM events; DELETE FROM users;');

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPass123!',
      role: 'admin',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'UserPass123!',
    });
    userToken = userRes.body.token;
  });

  afterAll(() => {
    if (db) {
      db.close();
    }
    for (const suffix of ['', '-wal', '-shm']) {
      const file = `${TEST_DB_PATH}${suffix}`;
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }
  });

  it('rejects unauthenticated requests to /api/events with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  describe('POST /api/events (Admin only)', () => {
    it('forbids regular users from creating an event (403)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(403);
    });

    it('allows admin to create an event and returns 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: 'EVT-001',
        name: 'Rock Night',
        venue: 'Main Arena',
        category: 'concert',
        ticketPrice: 50,
        seatsAvailable: 200,
      });
      expect(res.body.id).toBeTypeOf('number');
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP',
          name: 'First Event',
          venue: 'Hall A',
          category: 'conference',
          dateTime: futureDate(5),
          ticketPrice: 100,
          seatsAvailable: 50,
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'conference',
          dateTime: futureDate(6),
          ticketPrice: 120,
          seatsAvailable: 60,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '',
          name: 'Bad Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: -5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Gala',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastDate(2),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONC-01',
          name: 'Symphony Live',
          venue: 'Grand Hall',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 80,
          seatsAvailable: 150,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-01',
          name: 'Tech Summit 2027',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureDate(20),
          ticketPrice: 200,
          seatsAvailable: 300,
        });
    });

    it('returns only upcoming events sorted by dateTime ascending', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].eventCode).toBe('CONC-01');
      expect(res.body[1].eventCode).toBe('CONF-01');
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('CONC-01');

      const byNameAndVenue = await request(app)
        .get('/api/events/search?name=Tech&venue=Convention')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byNameAndVenue.status).toBe(200);
      expect(byNameAndVenue.body).toHaveLength(1);
      expect(byNameAndVenue.body[0].eventCode).toBe('CONF-01');

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=250')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body).toHaveLength(1);
      expect(byPriceRange.body[0].eventCode).toBe('CONF-01');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(5)}&endDate=${futureDate(15)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body).toHaveLength(1);
      expect(byDateRange.body[0].eventCode).toBe('CONC-01');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    let eventId: number;

    beforeEach(async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPRT-01',
          name: 'City Derby',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureDate(12),
          ticketPrice: 60,
          seatsAvailable: 100,
        });
      eventId = createRes.body.id;
    });

    it('allows admin to update event details and keeps own eventCode', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPRT-01',
          name: 'City Derby Finals',
          ticketPrice: 75,
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('City Derby Finals');
      expect(res.body.ticketPrice).toBe(75);
    });

    it('rejects updating eventCode to one already used by another event', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPRT-02',
          name: 'Tennis Open',
          venue: 'Center Court',
          category: 'sports',
          dateTime: futureDate(15),
          ticketPrice: 90,
          seatsAvailable: 80,
        });

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'SPRT-02' });

      expect(res.status).toBe(409);
    });

    it('allows admin to add seats and rejects invalid seat counts', async () => {
      const badRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(400);

      const userRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userRes.status).toBe(403);

      const okRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.seatsAvailable).toBe(150);
    });

    it('allows admin to delete an event and forbids regular user', async () => {
      const forbiddenRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbiddenRes.status).toBe(403);

      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body).toHaveLength(0);
    });
  });
});

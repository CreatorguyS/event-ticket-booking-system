import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { EventEntity } from '../domain/entities';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Data access layer for Event records in SQLite.
 */
export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventEntity | undefined {
    const stmt = this.db.prepare('SELECT * FROM events WHERE id = ?');
    return stmt.get(id) as EventEntity | undefined;
  }

  findByEventCode(eventCode: string): EventEntity | undefined {
    const stmt = this.db.prepare('SELECT * FROM events WHERE LOWER(eventCode) = LOWER(?)');
    return stmt.get(eventCode.trim()) as EventEntity | undefined;
  }

  findUpcoming(nowIso: string): EventEntity[] {
    const stmt = this.db.prepare(
      'SELECT * FROM events WHERE dateTime > ? ORDER BY dateTime ASC'
    );
    return stmt.all(nowIso) as unknown as EventEntity[];
  }

  search(filters: EventSearchFilters, nowIso: string): EventEntity[] {
    const conditions: string[] = ['dateTime > ?'];
    const params: SQLInputValue[] = [nowIso];

    if (filters.name) {
      conditions.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name.trim()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue.trim()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category.trim());
    }
    if (filters.startDate) {
      conditions.push('dateTime >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('dateTime <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticketPrice >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticketPrice <= ?');
      params.push(filters.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY dateTime ASC`;
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as unknown as EventEntity[];
  }

  create(input: CreateEventInput): EventEntity {
    const stmt = this.db.prepare(`
      INSERT INTO events (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      input.eventCode.trim(),
      input.name.trim(),
      input.venue.trim(),
      input.category.trim().toLowerCase(),
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created event');
    }
    return created;
  }

  update(id: number, input: UpdateEventInput): EventEntity | undefined {
    const existing = this.findById(id);
    if (!existing) {
      return undefined;
    }

    const next = {
      eventCode: input.eventCode?.trim() ?? existing.eventCode,
      name: input.name?.trim() ?? existing.name,
      venue: input.venue?.trim() ?? existing.venue,
      category: input.category?.trim().toLowerCase() ?? existing.category,
      dateTime: input.dateTime ?? existing.dateTime,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable,
    };

    this.db
      .prepare(
        `UPDATE events
         SET eventCode = ?, name = ?, venue = ?, category = ?, dateTime = ?, ticketPrice = ?, seatsAvailable = ?
         WHERE id = ?`
      )
      .run(
        next.eventCode,
        next.name,
        next.venue,
        next.category,
        next.dateTime,
        next.ticketPrice,
        next.seatsAvailable,
        id
      );

    return this.findById(id);
  }

  addSeats(id: number, seatsToAdd: number): EventEntity | undefined {
    const result = this.db
      .prepare('UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?')
      .run(seatsToAdd, id);

    if (Number(result.changes) === 0) {
      return undefined;
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }
}

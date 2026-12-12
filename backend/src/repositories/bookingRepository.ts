import { DatabaseSync } from 'node:sqlite';
import { BookingEntity, BookingWithEvent } from '../domain/entities';

/**
 * Data access layer for Booking records with transactional seat updates.
 */
export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingEntity | undefined {
    const stmt = this.db.prepare('SELECT * FROM bookings WHERE id = ?');
    return stmt.get(id) as BookingEntity | undefined;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(`
      SELECT
        b.id,
        b.userId,
        b.eventId,
        b.tickets,
        b.totalPrice,
        b.bookedAt,
        b.status,
        e.name AS eventName,
        e.eventCode AS eventCode,
        e.venue AS venue,
        e.category AS category,
        e.dateTime AS eventDateTime,
        e.ticketPrice AS ticketPrice
      FROM bookings b
      INNER JOIN events e ON e.id = b.eventId
      WHERE b.userId = ?
      ORDER BY b.bookedAt DESC, b.id DESC
    `);
    return stmt.all(userId) as unknown as BookingWithEvent[];
  }

  /**
   * Atomically decrements available seats and creates a confirmed booking record.
   * Returns undefined if seats were insufficient at commit time.
   */
  createBookingTransaction(
    userId: number,
    eventId: number,
    tickets: number,
    totalPrice: number,
    bookedAt: string
  ): BookingEntity | undefined {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const updateResult = this.db
        .prepare(
          'UPDATE events SET seatsAvailable = seatsAvailable - ? WHERE id = ? AND seatsAvailable >= ?'
        )
        .run(tickets, eventId, tickets);

      if (Number(updateResult.changes) === 0) {
        this.db.exec('ROLLBACK');
        return undefined;
      }

      const insertResult = this.db
        .prepare(
          `INSERT INTO bookings (userId, eventId, tickets, totalPrice, bookedAt, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(userId, eventId, tickets, totalPrice, bookedAt);

      this.db.exec('COMMIT');
      return this.findById(Number(insertResult.lastInsertRowid));
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /**
   * Atomically marks a booking as cancelled and returns its tickets to the event.
   */
  cancelBookingTransaction(bookingId: number, eventId: number, tickets: number): BookingEntity | undefined {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const cancelResult = this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
        .run(bookingId);

      if (Number(cancelResult.changes) === 0) {
        this.db.exec('ROLLBACK');
        return undefined;
      }

      this.db
        .prepare('UPDATE events SET seatsAvailable = seatsAvailable + ? WHERE id = ?')
        .run(tickets, eventId);

      this.db.exec('COMMIT');
      return this.findById(bookingId);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

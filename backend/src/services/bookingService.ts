import { BookingEntity, BookingWithEvent } from '../domain/entities';
import { BadRequestError, ForbiddenError, NotFoundError } from '../domain/errors';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';

/**
 * Business logic for booking tickets and cancelling existing bookings.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  bookTickets(userId: number, eventId: number, tickets: unknown): BookingEntity {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('tickets must be a whole number of at least 1');
    }

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot book tickets for a past event');
    }

    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Only ${event.seatsAvailable} seats available for this event`
      );
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    const bookedAt = new Date().toISOString();

    const booking = this.bookingRepository.createBookingTransaction(
      userId,
      eventId,
      tickets,
      totalPrice,
      bookedAt
    );

    if (!booking) {
      throw new BadRequestError('Insufficient seats available for this event');
    }

    return booking;
  }

  getMyBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): BookingEntity {
    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestError('Booking is already cancelled');
    }

    const event = this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot cancel a booking after the event has already started');
    }

    const cancelled = this.bookingRepository.cancelBookingTransaction(
      bookingId,
      booking.eventId,
      booking.tickets
    );

    if (!cancelled) {
      throw new BadRequestError('Booking is already cancelled');
    }

    return cancelled;
  }
}

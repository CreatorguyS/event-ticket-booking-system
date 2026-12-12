import { EventEntity } from '../domain/entities';
import { BadRequestError, ConflictError, NotFoundError } from '../domain/errors';
import {
  CreateEventInput,
  EventRepository,
  EventSearchFilters,
  UpdateEventInput,
} from '../repositories/eventRepository';

/**
 * Business logic for managing events, enforcing unique event codes,
 * input validation, upcoming filtering, and seat inventory updates.
 */
export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  listUpcoming(): EventEntity[] {
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(filters: EventSearchFilters): EventEntity[] {
    if (
      filters.minPrice !== undefined &&
      (Number.isNaN(filters.minPrice) || filters.minPrice < 0)
    ) {
      throw new BadRequestError('minPrice must be a non-negative number');
    }
    if (
      filters.maxPrice !== undefined &&
      (Number.isNaN(filters.maxPrice) || filters.maxPrice < 0)
    ) {
      throw new BadRequestError('maxPrice must be a non-negative number');
    }
    return this.eventRepository.search(filters, new Date().toISOString());
  }

  createEvent(input: Partial<CreateEventInput>): EventEntity {
    const eventCode = input.eventCode?.trim() ?? '';
    const name = input.name?.trim() ?? '';
    const venue = input.venue?.trim() ?? '';
    const category = input.category?.trim() ?? '';
    const dateTime = input.dateTime ?? '';
    const ticketPrice = Number(input.ticketPrice);
    const seatsAvailable = Number(input.seatsAvailable);

    if (!eventCode || !name || !venue || !category || !dateTime) {
      throw new BadRequestError(
        'eventCode, name, venue, category, and dateTime are required'
      );
    }

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new BadRequestError('dateTime must be a valid ISO date string');
    }

    if (Number.isNaN(ticketPrice) || ticketPrice < 0) {
      throw new BadRequestError('ticketPrice must be a non-negative number');
    }

    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      throw new BadRequestError('seatsAvailable must be a non-negative whole number');
    }

    const existing = this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError(`An event with event code "${eventCode}" already exists`);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime: parsedDate.toISOString(),
      ticketPrice,
      seatsAvailable,
    });
  }

  updateEvent(id: number, input: UpdateEventInput): EventEntity {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const trimmedCode = input.eventCode.trim();
      if (!trimmedCode) {
        throw new BadRequestError('eventCode cannot be empty');
      }
      const duplicate = this.eventRepository.findByEventCode(trimmedCode);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(`An event with event code "${trimmedCode}" already exists`);
      }
    }

    if (input.dateTime !== undefined) {
      const parsed = new Date(input.dateTime);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestError('dateTime must be a valid ISO date string');
      }
      input.dateTime = parsed.toISOString();
    }

    if (input.ticketPrice !== undefined && (Number.isNaN(Number(input.ticketPrice)) || Number(input.ticketPrice) < 0)) {
      throw new BadRequestError('ticketPrice must be a non-negative number');
    }

    if (
      input.seatsAvailable !== undefined &&
      (!Number.isInteger(Number(input.seatsAvailable)) || Number(input.seatsAvailable) < 0)
    ) {
      throw new BadRequestError('seatsAvailable must be a non-negative whole number');
    }

    const updated = this.eventRepository.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  addSeats(id: number, seats: unknown): EventEntity {
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('seats must be a whole number of at least 1');
    }

    const updated = this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }
}

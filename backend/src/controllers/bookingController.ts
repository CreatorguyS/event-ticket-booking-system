import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors';
import { BookingService } from '../services/bookingService';
import { parsePositiveIntId } from '../utils/validation';

/**
 * HTTP controller for booking and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const eventId = parsePositiveIntId(req.params.id, 'Invalid event ID');
      const booking = this.bookingService.bookTickets(
        req.user.id,
        eventId,
        req.body?.tickets
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  myBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getMyBookings(req.user.id);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookingId = parsePositiveIntId(req.params.id, 'Invalid booking ID');
      const cancelled = this.bookingService.cancelBooking(req.user.id, bookingId);
      res.status(200).json(cancelled);
    } catch (error) {
      next(error);
    }
  };
}

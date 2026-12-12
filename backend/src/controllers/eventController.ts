import { NextFunction, Request, Response } from 'express';
import { BadRequestError } from '../domain/errors';
import { EventService } from '../services/eventService';

/**
 * HTTP controller for /api/events endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  listUpcoming = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.listUpcoming();
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
      const events = this.eventService.searchEvents({
        name: typeof name === 'string' ? name : undefined,
        venue: typeof venue === 'string' ? venue : undefined,
        category: typeof category === 'string' ? category : undefined,
        startDate: typeof startDate === 'string' ? startDate : undefined,
        endDate: typeof endDate === 'string' ? endDate : undefined,
        minPrice: minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined,
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const created = this.eventService.createEvent(req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseId(req.params.id);
      const updated = this.eventService.updateEvent(id, req.body);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseId(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseId(req.params.id);
      const updated = this.eventService.addSeats(id, req.body?.seats);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  private parseId(raw: string | string[]): number {
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestError('Invalid event ID');
    }
    return id;
  }
}

import { Router } from 'express';
import { BookingController } from '../controllers/bookingController';
import { EventController } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);
  router.post('/:id/book', bookingController.book);

  return router;
}

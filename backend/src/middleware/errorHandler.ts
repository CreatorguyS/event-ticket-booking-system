import { NextFunction, Request, Response } from 'express';
import { AppError } from '../domain/errors';

/**
 * Centralized Express error-handling middleware that formats domain errors
 * into consistent JSON responses without leaking internal stack traces.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
}

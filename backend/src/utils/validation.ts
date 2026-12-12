import { BadRequestError } from '../domain/errors';

/**
 * Parses a route parameter into a positive integer ID or throws BadRequestError.
 */
export function parsePositiveIntId(raw: string | string[], errorMessage: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError(errorMessage);
  }
  return id;
}

/**
 * Validates that a value is a whole number of at least 1.
 */
export function assertPositiveWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

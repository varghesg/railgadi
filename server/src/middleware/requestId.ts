import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/** Gives every request a fresh id. Ids sent by the client are ignored. */
export const requestId: RequestHandler = (_req, res, next) => {
  const id = randomUUID();
  res.locals['requestId'] = id;
  res.setHeader('X-Request-Id', id);
  next();
};

export function requestIdOf(locals: Record<string, unknown>): string {
  const id = locals['requestId'];
  return typeof id === 'string' ? id : 'unknown';
}

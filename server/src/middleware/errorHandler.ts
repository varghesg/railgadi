import type { ErrorRequestHandler } from 'express';
import type { ApiError } from '@railgadi/shared';
import { STATUS_BY_CODE, codeForError } from '../errors.js';
import type { Logger } from '../logging/logger.js';
import { requestIdOf } from './requestId.js';

/**
 * Last-resort handler. Logs the error category and request id only, and answers with
 * a generic body. The original message and stack trace are never logged or returned.
 */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const code = codeForError(error);
    logger.error({ requestId: requestIdOf(res.locals), errorCategory: code }, 'request failed');
    const body: ApiError = { error: { code } };
    res.status(STATUS_BY_CODE[code]).json(body);
  };
}

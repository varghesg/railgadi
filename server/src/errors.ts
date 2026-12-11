import type { ApiErrorCode } from '@railgadi/shared';
import { UpstreamError, UpstreamTimeoutError } from './providers/types.js';

export const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  UPSTREAM_ERROR: 502,
  UPSTREAM_TIMEOUT: 504,
};

/** Maps an unexpected error to the generic code returned to the client. */
export function codeForError(error: unknown): ApiErrorCode {
  if (error instanceof UpstreamTimeoutError) {
    return 'UPSTREAM_TIMEOUT';
  }
  if (error instanceof UpstreamError) {
    return 'UPSTREAM_ERROR';
  }
  return 'INTERNAL_ERROR';
}

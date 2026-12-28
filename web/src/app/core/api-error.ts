import { HttpErrorResponse } from '@angular/common/http';

/** Turns an API failure (RFC 7807 problem details) into a message for the user. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 429) {
      return 'Too many attempts. Wait a minute and try again.';
    }
    const fieldErrors = Object.values((error.error?.errors ?? {}) as Record<string, string[]>);
    if (fieldErrors.length) {
      return fieldErrors.flat().join(' ');
    }
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }
    if (error.status === 404) {
      return 'This order does not exist, or you do not have access to it.';
    }
  }
  return 'Could not reach the server. Try again in a moment.';
}

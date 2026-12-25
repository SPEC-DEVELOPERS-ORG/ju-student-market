// Implement request validation for the notifications module here.
export {}
import { ApiError } from '../../shared/http.js';

export function parseNotificationId(value: string) {
  if (!/^[0-9a-f-]{36}$/i.test(value)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Invalid notification identifier.'
    );
  }

  return value;
}
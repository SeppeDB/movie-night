const REFUSED_BY_DATABASE = 'P0001';

export const GENERAL_ERROR = 'Something went wrong. Check your connection and try again.';

/**
 * Turns an error of a database function into one the user can read (Story_016, code review R-39).
 *
 * Our own SQL functions refuse with a readable reason (`raise exception`, code P0001). Any other
 * error, such as no connection, has a technical text and gets a general message.
 */
export function toUserError(error: { code?: string; message: string }): Error {
  return new Error(error.code === REFUSED_BY_DATABASE ? error.message : GENERAL_ERROR);
}

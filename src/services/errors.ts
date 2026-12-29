const REFUSED_BY_DATABASE = 'P0001';
// PostgREST's codes when it can't reach the database itself
const DATABASE_UNAVAILABLE = /^PGRST00\d$/;

export const GENERAL_ERROR = 'Something went wrong. Check your connection and try again.';
export const OFFLINE_ERROR = "You're offline. Connect to the internet and try again.";

/** The server wasn't reached, so the data that was loaded before may still be right (Story_007). */
export class ConnectionError extends Error {}

/** The server refused, with the reason for the user. */
export class RefusedError extends Error {}

/**
 * Turns an error of a database function into one the user can read (Story_016, code review R-39).
 *
 * Our own SQL functions refuse with a readable reason (`raise exception`, code P0001). Any other
 * error, such as no connection, has a technical text and gets a general message. Without a code, the
 * error didn't come from the database, but from the connection (Story_006, AC4). When the database is
 * unavailable for a moment, the data that was loaded before may still be right too.
 */
export function toUserError(error: { code?: string; message: string }): Error {
  if (error.code === REFUSED_BY_DATABASE) return new RefusedError(error.message);
  if (!error.code || DATABASE_UNAVAILABLE.test(error.code)) return new ConnectionError(GENERAL_ERROR);
  return new Error(GENERAL_ERROR);
}

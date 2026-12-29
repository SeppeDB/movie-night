import { supabase } from './api';
import { ConnectionError, GENERAL_ERROR, OFFLINE_ERROR } from './errors';
import { useConnectivityStore } from '../state/useConnectivityStore';

/**
 * Stops an action that needs internet while the phone is offline (Story_006, BR-OFFLINE-003).
 *
 * @throws With a message for the user.
 */
export function requireOnline(): void {
  if (!useConnectivityStore.getState().isOnline) throw new ConnectionError(OFFLINE_ERROR);
}

/**
 * For every request of a logged-in user: also makes sure that there is a login. When it can't be read or
 * renewed, Supabase sends the request without one, and the answer is an empty list of groups instead of
 * an error (Story_007, R-77).
 *
 * @throws With a message for the user.
 */
export async function requireConnection(): Promise<void> {
  requireOnline();
  const { data } = await supabase.auth.getSession();
  if (data.session === null) throw new ConnectionError(GENERAL_ERROR);
}

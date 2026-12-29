import type { User as SupabaseUser } from '@supabase/supabase-js';
import { SESSION_KEY } from './api';
import { secureSessionStorage } from './secureSessionStorage';

/**
 * The user of the login stored on the phone, also when that login needs renewing and there is no
 * connection. Supabase itself then says that nobody is logged in (Story_007, AF-SESSION-003).
 *
 * @returns `null` when nobody is logged in.
 */
export async function readStoredUser(): Promise<SupabaseUser | null> {
  const stored = await secureSessionStorage.getItem(SESSION_KEY);
  if (stored === null) return null;
  try {
    return JSON.parse(stored).user ?? null;
  } catch {
    return null;
  }
}

/** Removes the login from the phone without asking the server (Story_008, BR-SESSION-004). */
export async function removeStoredSession(): Promise<void> {
  await secureSessionStorage.removeItem(SESSION_KEY);
}

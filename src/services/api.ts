import { createClient } from "@supabase/supabase-js";
import { secureSessionStorage } from "./secureSessionStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (url === undefined || key === undefined) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY");
}

export const REQUEST_TIMEOUT_MS = 15_000;
/** Under which the login is stored. The same name as Supabase's own default, so nobody is logged out. */
export const SESSION_KEY = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;

/**
 * Gives up on a request that isn't completely answered after 15 seconds. Android itself sets no limit, so
 * the app could wait forever when the connection drops (R-70, D-12). The timer isn't stopped when the
 * answer starts, because the rest of it can still get stuck.
 */
function fetchWithTimeLimit(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetch(input, { ...init, signal: controller.signal });
}

/**
 * Shared Supabase client used by every service in the app.
 *
 * One configuration for Android and the web (Story_001, Story_011): no session detection
 * from a page URL.
 *
 * The login session is persisted through `secureSessionStorage`, so users stay logged in
 * until they log out: in Android secure storage (Story_002, ADR002), or in the browser's
 * storage on the web (Story_011, ADR008). Token renewal runs while the app is in the foreground;
 * see `watchAppStateForTokenRefresh` in `authService`.
 *
 * A failed request isn't repeated by itself: the app then shows what was loaded before (Story_007).
 */
export const supabase = createClient(url, key, {
  auth: {
    storage: secureSessionStorage,
    storageKey: SESSION_KEY,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
  db: { retry: false },
  global: { fetch: fetchWithTimeLimit },
});

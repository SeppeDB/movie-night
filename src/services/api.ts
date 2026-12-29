import { createClient } from "@supabase/supabase-js";
import { secureSessionStorage } from "./secureSessionStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (url === undefined || key === undefined) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY");
}

export const REQUEST_TIMEOUT_MS = 15_000;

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
 * A database request fails after 15 seconds: Android itself sets no limit, so without one it could wait
 * forever when the connection drops (R-70).
 */
export const supabase = createClient(url, key, {
  auth: {
    storage: secureSessionStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
  db: { timeout: REQUEST_TIMEOUT_MS },
});

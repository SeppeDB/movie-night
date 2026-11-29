import { createClient } from "@supabase/supabase-js";
import { secureSessionStorage } from "./secureSessionStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (url === undefined || key === undefined) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY");
}

/**
 * Shared Supabase client used by every service in the app.
 *
 * Configured for the native Android app (Story_001): no browser storage and no
 * session detection from a page URL.
 *
 * The login session is persisted in Android secure storage through
 * `secureSessionStorage`, so users stay logged in across app restarts until they
 * log out (Story_002, ADR002). Token renewal runs while the app is in the foreground;
 * see `watchAppStateForTokenRefresh` in `authService`.
 */
export const supabase = createClient(url, key, {
  auth: {
    storage: secureSessionStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

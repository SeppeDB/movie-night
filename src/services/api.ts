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
 * One configuration for Android and the web (Story_001, Story_011): no session detection
 * from a page URL.
 *
 * The login session is persisted through `secureSessionStorage`, so users stay logged in
 * until they log out: in Android secure storage (Story_002, ADR002), or in the browser's
 * storage on the web (Story_011, ADR008). Token renewal runs while the app is in the foreground;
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

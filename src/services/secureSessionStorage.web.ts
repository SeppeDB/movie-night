/**
 * Finds the browser's own storage.
 *
 * During the static web export the code runs in Node, where there is no browser window
 * and nobody is logged in (Story_011, ADR008 §3).
 *
 * @returns The browser's `localStorage`, or `null` when there is no browser window.
 */
function browserStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

/**
 * Web version of the Supabase auth storage, used to keep users logged in in the browser
 * until they log out (Story_011, ADR008 §3, BR-WEB-002, NFR-SEC-003).
 *
 * Browsers have no Keystore, so the login is kept in `localStorage`. It has the same
 * interface as the Android version in `secureSessionStorage.ts`; the bundler picks the right
 * file per platform. Values fit in one entry, so they are not split into chunks.
 */
export const secureSessionStorage = {
  /**
   * Reads a stored value.
   *
   * @returns The value, or `null` when nothing is stored, there is no browser window, or the
   *   browser blocks storage. The user is then treated as logged out, as on Android.
   */
  async getItem(key: string): Promise<string | null> {
    try {
      return browserStorage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },

  /**
   * Stores a value. Does nothing when there is no browser window.
   *
   * Fails when the browser blocks storage or it is full (code review R-22). Logging in then
   * fails with the browser's error, instead of a login that is lost on the next refresh.
   */
  async setItem(key: string, value: string): Promise<void> {
    browserStorage()?.setItem(key, value);
  },

  /** Removes a value. Does nothing when there is no browser window. */
  async removeItem(key: string): Promise<void> {
    browserStorage()?.removeItem(key);
  },
};

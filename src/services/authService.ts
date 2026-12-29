import { AppState } from "react-native";
import {
  isAuthApiError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type User as SupabaseUser,
} from "@supabase/supabase-js";
import { supabase } from "./api";
import { ConnectionError, GENERAL_ERROR, toUserError } from "./errors";
import { requireConnection, requireOnline } from "./requireConnection";
import { readStoredUser, removeStoredSession } from "./storedSession";
import { useConnectivityStore } from "../state/useConnectivityStore";
import type { User } from "../types/User";

function toUser(user: SupabaseUser): User {
  const name = user.user_metadata.name as string | undefined;
  return { id: user.id, email: user.email ?? "", name: name ?? user.email ?? "" };
}

/** Without a connection, Supabase gives a technical text (test defect D-2). Its other messages are readable. */
function toLoginError(error: Error): Error {
  return isAuthRetryableFetchError(error) ? new ConnectionError(GENERAL_ERROR) : error;
}

export async function login(email: string, password: string): Promise<User> {
  requireOnline();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error !== null) throw toLoginError(error);
  return toUser(data.user);
}

export async function signUp(name: string, email: string, password: string): Promise<User | null> {
  requireOnline();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error !== null) throw toLoginError(error);
  return data.session !== null && data.user !== null ? toUser(data.user) : null;
}

/**
 * Logs out, which always works (Story_008, BR-SESSION-004, ADR002). Online, the server ends the login
 * too. Offline it can't, so the login is only removed from the phone.
 */
export async function logout(): Promise<void> {
  if (useConnectivityStore.getState().isOnline) {
    try {
      const { error } = await supabase.auth.signOut();
      if (error !== null) throw error;
    } catch (error) {
      console.warn("Login not ended on the server:", error);
    }
  }
  // Supabase keeps the login when it needs renewing and that fails
  await removeStoredSession();
}

/**
 * Changes the name in the profile, which the other members see, and in the login. The login goes last:
 * when it fails, the user still sees the old name and can save again (Story_006, AC4).
 */
export async function updateName(userId: string, name: string): Promise<User> {
  await requireConnection();
  const { error: profileError } = await supabase.from("profiles").update({ name }).eq("id", userId);
  if (profileError !== null) throw toUserError(profileError);
  const { data, error } = await supabase.auth.updateUser({ data: { name } });
  if (error !== null) throw toLoginError(error);
  return toUser(data.user);
}

/**
 * Restores the login stored on the phone (Story_002, AC1). The app opens right away, also offline
 * (Story_007, AC2). Meanwhile the server is asked whether it still accepts the login, because it may
 * have been ended elsewhere: if so, the app goes back to the login screen (AC4, code review R-05).
 *
 * @returns The logged-in user, or `null` when nothing is stored.
 */
export async function getCurrentUser(): Promise<User | null> {
  const user = await readStoredUser();
  if (user === null) return null;
  void revalidateStoredLogin();
  return toUser(user);
}

/** Whether the server says that the login is no longer valid, and not, for example, that it is too busy (D-20). */
function isLoginRefused(error: Error): boolean {
  return isAuthSessionMissingError(error) || (isAuthApiError(error) && [401, 403].includes(error.status));
}

/**
 * Asks the server whether the current login is still accepted (Story_002, AC4; code review R-05).
 *
 * - Accepted → keep the login.
 * - No clear answer (no internet, or the server has a problem or is too busy) → keep the stored
 *   login, so the app still opens (BR-SESSION-001, AF-SESSION-003).
 * - Rejected (ended elsewhere, expired refresh, deleted account) → remove the login from
 *   the phone. Supabase then emits a logout event, which returns the app to the login screen.
 *
 * @returns `false` only when the server rejected the login.
 */
export async function confirmSessionWithServer(): Promise<boolean> {
  const { error } = await supabase.auth.getUser();
  if (error === null || !isLoginRefused(error)) return true;

  await supabase.auth.signOut({ scope: "local" });
  return false;
}

/**
 * Re-checks a stored login with the server when the app starts or comes back to the foreground
 * (Story_002, AC4; code review R-05). Does nothing when no one is logged in, or while offline.
 *
 * Runs in the background, so unexpected errors are swallowed: the next foreground return
 * or the regular token renewal checks again.
 */
async function revalidateStoredLogin(): Promise<void> {
  if (!useConnectivityStore.getState().isOnline) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session !== null) await confirmSessionWithServer();
  } catch {
    // Intentionally ignored; see above.
  }
}

/**
 * Calls `callback` when somebody logs in or out, or the login changes.
 *
 * Not for the first state: offline, Supabase then says "nobody" when the login needs renewing.
 * `getCurrentUser` gives the right one (Story_007, AF-SESSION-003).
 */
export function onAuthChange(callback: (user: User | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION") return;
    callback(session !== null ? toUser(session.user) : null);
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Keeps the login renewed only while the app is on screen, and re-checks it whenever the
 * app returns to the foreground (Story_002, ADR002, BR-SESSION-001, AC4; code review R-05).
 *
 * Supabase renews the access token with a timer. On a phone that timer should only run
 * while the app is active: it is started when the app comes to the foreground (and right
 * away if it already is) and stopped in the background. Each return to the foreground
 * also asks the server whether the login is still accepted, so a login ended elsewhere
 * sends the user to the login screen without waiting for the token to expire. The first
 * check, at app start, is done by `getCurrentUser`.
 *
 * Both also stop while offline and start again when the connection returns: after a failed attempt,
 * Supabase refuses to renew the login for a minute, also when there is a connection again (R-78).
 *
 * @returns A function that stops watching.
 */
export function watchAppStateForTokenRefresh(): () => void {
  let appState: string | null | undefined = AppState.currentState;
  const applyRefreshState = () => {
    if (appState === "active" && useConnectivityStore.getState().isOnline) supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  };
  const update = () => {
    applyRefreshState();
    if (appState === "active") void revalidateStoredLogin();
  };

  applyRefreshState();
  const subscription = AppState.addEventListener("change", (state) => {
    appState = state;
    update();
  });
  const stopWatchingConnection = useConnectivityStore.subscribe((current, previous) => {
    if (current.isOnline !== previous.isOnline) update();
  });
  return () => {
    subscription.remove();
    stopWatchingConnection();
  };
}

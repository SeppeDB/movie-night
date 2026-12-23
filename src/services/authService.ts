import { AppState } from "react-native";
import { isAuthRetryableFetchError, type User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "./api";
import type { User } from "../types/User";

function toUser(user: SupabaseUser): User {
  const name = user.user_metadata.name as string | undefined;
  return { id: user.id, email: user.email ?? "", name: name ?? user.email ?? "" };
}

export async function login(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error !== null) throw error;
  return toUser(data.user);
}

export async function signUp(name: string, email: string, password: string): Promise<User | null> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error !== null) throw error;
  return data.session !== null && data.user !== null ? toUser(data.user) : null;
}

export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error !== null) throw error;
}

export async function updateName(name: string): Promise<User> {
  const { data, error } = await supabase.auth.updateUser({ data: { name } });
  if (error !== null) throw error;
  const { error: profileError } = await supabase.from("profiles").update({ name }).eq("id", data.user.id);
  if (profileError !== null) throw new Error(profileError.message);
  return toUser(data.user);
}

/**
 * Restores the login stored on the phone and confirms it with the server
 * (Story_002, AC1, AC4; code review R-05).
 *
 * A stored session alone is not proof that the login is still valid: it may have been
 * ended elsewhere. When one exists, the server is asked whether it still accepts it.
 *
 * @returns The logged-in user, or `null` when nothing is stored or the server rejected
 *   the login (in which case it has been removed from the phone).
 */
export async function getCurrentUser(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session === null) return null;

  const accepted = await confirmSessionWithServer();
  return accepted ? toUser(data.session.user) : null;
}

/**
 * Asks the server whether the current login is still accepted (Story_002, AC4; code review R-05).
 *
 * - Accepted → keep the login.
 * - Server not reachable (no internet) → keep the stored login, so the app still opens
 *   offline (BR-SESSION-001, AF-SESSION-003).
 * - Rejected (ended elsewhere, expired refresh, deleted account) → remove the login from
 *   the phone. Supabase then emits a logout event, which returns the app to the login screen.
 *
 * @returns `false` only when the server rejected the login.
 */
export async function confirmSessionWithServer(): Promise<boolean> {
  const { error } = await supabase.auth.getUser();
  if (error === null || isAuthRetryableFetchError(error)) return true;

  await supabase.auth.signOut({ scope: "local" });
  return false;
}

/**
 * Re-checks a stored login with the server when the app comes back to the foreground
 * (Story_002, AC4; code review R-05). Does nothing when no one is logged in.
 *
 * Runs in the background, so unexpected errors are swallowed: the next foreground return
 * or the regular token renewal checks again.
 */
async function revalidateStoredLogin(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session !== null) await confirmSessionWithServer();
  } catch {
    // Intentionally ignored; see above.
  }
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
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
 * sends the user to the login screen without waiting for the token to expire. The initial
 * check at app start is done by `getCurrentUser`.
 *
 * @returns A function that stops watching the app state.
 */
export function watchAppStateForTokenRefresh(): () => void {
  const applyRefreshState = (state: string | null | undefined) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  };

  applyRefreshState(AppState.currentState);
  const subscription = AppState.addEventListener("change", (state) => {
    applyRefreshState(state);
    if (state === "active") void revalidateStoredLogin();
  });
  return () => subscription.remove();
}

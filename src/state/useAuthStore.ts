import { create } from "zustand";
import { clearCache } from "../services/cache";
import {
  getCurrentUser,
  login as loginService,
  logout as logoutService,
  onAuthChange,
  watchAppStateForTokenRefresh,
  signUp as signUpService,
  updateName as updateNameService,
} from "../services/authService";
import type { User } from "../types/User";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  init: () => () => void;
  login: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  /**
   * Restores a stored login and keeps the auth state in sync (Story_002).
   *
   * Reads the session kept in secure storage (a failure to restore it shows the login screen
   * instead of hanging; code review R-06), follows login/logout/rejected-session changes from
   * Supabase, and renews the login while the app is in the foreground. A rejected session sets the
   * user to `null`, which sends the app back to the login screen, and removes what was saved for
   * offline use (Story_008).
   *
   * @returns A cleanup function that stops both listeners.
   */
  init: () => {
    getCurrentUser()
      .then((user) => {
        set({ user, isAuthenticated: user !== null, isInitialized: true });
        // The login can be gone without logging out, for example when the phone can't read it any more (R-83)
        if (user === null) clearCache();
      })
      .catch(() => {
        set({ user: null, isAuthenticated: false, isInitialized: true });
      });
    const stopAuthListener = onAuthChange((user) => {
      set({ user, isAuthenticated: user !== null });
      if (user === null) clearCache();
    });
    const stopRefreshWatcher = watchAppStateForTokenRefresh();
    return () => {
      stopAuthListener();
      stopRefreshWatcher();
    };
  },
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const user = await loginService(email, password);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  signUp: async (name, email, password) => {
    set({ isLoading: true });
    try {
      const user = await signUpService(name, email, password);
      set({ user, isAuthenticated: user !== null, isLoading: false });
      return user !== null;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  logout: async () => {
    await logoutService();
    set({ user: null, isAuthenticated: false });
    // After the user is gone, so that a screen that is still loading can't save anything any more
    await clearCache();
  },
  updateName: async (name) => {
    const current = get().user;
    if (current === null) return;
    set({ user: await updateNameService(current.id, name) });
  },
}));

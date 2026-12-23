import { AppState } from 'react-native';
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { supabase } from './api';
import { confirmSessionWithServer, getCurrentUser, watchAppStateForTokenRefresh } from './authService';

jest.mock('./api', () => ({
  supabase: {
    auth: {
      startAutoRefresh: jest.fn(),
      stopAutoRefresh: jest.fn(),
      getSession: jest.fn(),
      getUser: jest.fn(),
      signOut: jest.fn(),
    },
  },
}));

const auth = supabase.auth as unknown as Record<string, jest.Mock>;

const storedSession = {
  user: { id: 'user-1', email: 'demo@movienight.app', user_metadata: { name: 'Demo' } },
};

/** Makes the phone report a stored login (or none). */
function givenStoredSession(session: typeof storedSession | null) {
  auth.getSession.mockResolvedValue({ data: { session }, error: null });
}

/** Makes the server answer the "is this login still valid?" check. */
function givenServerAnswers(error: Error | null) {
  auth.getUser.mockResolvedValue({ data: { user: error === null ? storedSession.user : null }, error });
}

/** Lets pending promise callbacks run. */
function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

type Listener = (state: string) => void;

/** Replaces AppState's listener registration and returns access to the registered handler. */
function captureAppStateListener() {
  const remove = jest.fn();
  let listener: Listener | undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    listener = handler as Listener;
    return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
  return { remove, emit: (state: string) => listener?.(state) };
}

/** Makes `AppState.currentState` report the given state for the current test. */
function setCurrentAppState(state: string | null) {
  Object.defineProperty(AppState, 'currentState', { get: () => state, configurable: true });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  givenStoredSession(null);
});

describe('watchAppStateForTokenRefresh (Story_002, ADR002)', () => {
  it('starts renewing right away when the app is already in the foreground', () => {
    setCurrentAppState('active');
    captureAppStateListener();

    watchAppStateForTokenRefresh();

    expect(supabase.auth.startAutoRefresh).toHaveBeenCalledTimes(1);
  });

  it('stops renewing in the background and resumes in the foreground', () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();
    watchAppStateForTokenRefresh();

    appState.emit('background');
    expect(supabase.auth.stopAutoRefresh).toHaveBeenCalledTimes(1);

    appState.emit('active');
    expect(supabase.auth.startAutoRefresh).toHaveBeenCalledTimes(2);
  });

  it('does not renew while the app state is not yet known', () => {
    setCurrentAppState(null);
    captureAppStateListener();

    watchAppStateForTokenRefresh();

    expect(supabase.auth.startAutoRefresh).not.toHaveBeenCalled();
    expect(supabase.auth.stopAutoRefresh).toHaveBeenCalledTimes(1);
  });

  it('stops listening when cleaned up', () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();

    const stop = watchAppStateForTokenRefresh();
    stop();

    expect(appState.remove).toHaveBeenCalledTimes(1);
  });
});

describe('getCurrentUser / confirmSessionWithServer (Story_002 AC4, code review R-05)', () => {
  it('returns null without asking the server when nothing is stored', async () => {
    givenStoredSession(null);

    expect(await getCurrentUser()).toBeNull();
    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it('restores the user when the server accepts the stored login', async () => {
    givenStoredSession(storedSession);
    givenServerAnswers(null);

    expect(await getCurrentUser()).toEqual({ id: 'user-1', email: 'demo@movienight.app', name: 'Demo' });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('removes the login from the phone when the server rejects it', async () => {
    givenStoredSession(storedSession);
    givenServerAnswers(new AuthApiError('Session not found', 403, 'session_not_found'));

    expect(await getCurrentUser()).toBeNull();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('keeps the stored login when the server cannot be reached (offline start)', async () => {
    givenStoredSession(storedSession);
    givenServerAnswers(new AuthRetryableFetchError('Network request failed', 0));

    expect(await getCurrentUser()).toEqual({ id: 'user-1', email: 'demo@movienight.app', name: 'Demo' });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('reports only a rejected login as not accepted', async () => {
    givenServerAnswers(null);
    expect(await confirmSessionWithServer()).toBe(true);

    givenServerAnswers(new AuthRetryableFetchError('Network request failed', 0));
    expect(await confirmSessionWithServer()).toBe(true);

    givenServerAnswers(new AuthApiError('Invalid token', 401, 'bad_jwt'));
    expect(await confirmSessionWithServer()).toBe(false);
  });
});

describe('re-check on returning to the foreground (Story_002 AC4, code review R-05)', () => {
  it('asks the server again when a logged-in user brings the app back', async () => {
    setCurrentAppState('background');
    const appState = captureAppStateListener();
    givenStoredSession(storedSession);
    givenServerAnswers(new AuthApiError('Session not found', 403, 'session_not_found'));
    watchAppStateForTokenRefresh();

    appState.emit('active');
    await flushPromises();

    expect(auth.getUser).toHaveBeenCalledTimes(1);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('does not ask the server when no one is logged in', async () => {
    setCurrentAppState('background');
    const appState = captureAppStateListener();
    givenStoredSession(null);
    watchAppStateForTokenRefresh();

    appState.emit('active');
    await flushPromises();

    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it('does not re-check when the app goes to the background', async () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();
    givenStoredSession(storedSession);
    watchAppStateForTokenRefresh();

    appState.emit('background');
    await flushPromises();

    expect(auth.getUser).not.toHaveBeenCalled();
  });
});

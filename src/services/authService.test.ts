import { AppState } from 'react-native';
import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from '@supabase/supabase-js';
import { supabase } from './api';
import {
  confirmSessionWithServer,
  getCurrentUser,
  login,
  logout,
  onAuthChange,
  updateName,
  watchAppStateForTokenRefresh,
} from './authService';
import { readStoredUser, removeStoredSession } from './storedSession';
import { useConnectivityStore } from '../state/useConnectivityStore';

jest.mock('./storedSession', () => ({ readStoredUser: jest.fn(), removeStoredSession: jest.fn() }));
jest.mock('./api', () => ({
  supabase: {
    from: jest.fn(),
    auth: {
      startAutoRefresh: jest.fn(),
      stopAutoRefresh: jest.fn(),
      getSession: jest.fn(),
      getUser: jest.fn(),
      signOut: jest.fn(),
      signInWithPassword: jest.fn(),
      updateUser: jest.fn(),
      onAuthStateChange: jest.fn(),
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
  // `never`: only the fields that the app uses are imitated
  jest.mocked(readStoredUser).mockResolvedValue((session?.user ?? null) as never);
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

let stops: (() => void)[] = [];
/** Starts watching, and stops after the test. */
function watchAppState() {
  const stop = watchAppStateForTokenRefresh();
  stops.push(stop);
  return stop;
}

afterEach(() => {
  stops.forEach((stop) => stop());
  stops = [];
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  givenStoredSession(null);
});

describe('watchAppStateForTokenRefresh (Story_002, ADR002)', () => {
  it('starts renewing right away when the app is already in the foreground', () => {
    setCurrentAppState('active');
    captureAppStateListener();

    watchAppState();

    expect(supabase.auth.startAutoRefresh).toHaveBeenCalledTimes(1);
  });

  it('stops renewing in the background and resumes in the foreground', () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();
    watchAppState();

    appState.emit('background');
    expect(supabase.auth.stopAutoRefresh).toHaveBeenCalledTimes(1);

    appState.emit('active');
    expect(supabase.auth.startAutoRefresh).toHaveBeenCalledTimes(2);
  });

  it('does not renew while the app state is not yet known', () => {
    setCurrentAppState(null);
    captureAppStateListener();

    watchAppState();

    expect(supabase.auth.startAutoRefresh).not.toHaveBeenCalled();
    expect(supabase.auth.stopAutoRefresh).toHaveBeenCalledTimes(1);
  });

  it('does not renew or check while offline, and does both when the connection returns (R-78)', async () => {
    setCurrentAppState('active');
    captureAppStateListener();
    givenStoredSession(storedSession);
    givenServerAnswers(null);
    useConnectivityStore.setState({ isOnline: false });
    const stop = watchAppState();
    await getCurrentUser();
    await flushPromises();
    expect(supabase.auth.startAutoRefresh).not.toHaveBeenCalled();
    expect(auth.getSession).not.toHaveBeenCalled();

    useConnectivityStore.setState({ isOnline: true });
    await flushPromises();
    expect(supabase.auth.startAutoRefresh).toHaveBeenCalledTimes(1);
    expect(auth.getUser).toHaveBeenCalledTimes(1);

    stop();
    useConnectivityStore.setState({ isOnline: false });
    expect(supabase.auth.stopAutoRefresh).toHaveBeenCalledTimes(1);
    useConnectivityStore.setState({ isOnline: true });
  });

  it('stops listening when cleaned up', () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();

    const stop = watchAppState();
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

    await getCurrentUser();
    await flushPromises();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('opens right away, also when the server does not answer or the login needs renewing (Story_007, AC2)', async () => {
    givenStoredSession(storedSession);
    auth.getSession.mockReturnValue(new Promise(() => {}));

    expect(await getCurrentUser()).toMatchObject({ id: 'user-1' });
  });

  it('keeps the stored login when the server cannot be reached (offline start)', async () => {
    givenStoredSession(storedSession);
    givenServerAnswers(new AuthRetryableFetchError('Network request failed', 0));

    expect(await getCurrentUser()).toEqual({ id: 'user-1', email: 'demo@movienight.app', name: 'Demo' });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('keeps the login when the server is too busy to check it (D-20)', async () => {
    givenServerAnswers(new AuthApiError('Request rate limit reached', 429, 'over_request_rate_limit'));

    expect(await confirmSessionWithServer()).toBe(true);
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('removes a login that was ended elsewhere', async () => {
    givenServerAnswers(new AuthSessionMissingError());

    expect(await confirmSessionWithServer()).toBe(false);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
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
    watchAppState();

    appState.emit('active');
    await flushPromises();

    expect(auth.getUser).toHaveBeenCalledTimes(1);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('does not ask the server when no one is logged in', async () => {
    setCurrentAppState('background');
    const appState = captureAppStateListener();
    givenStoredSession(null);
    watchAppState();

    appState.emit('active');
    await flushPromises();

    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it('does not re-check when the app goes to the background', async () => {
    setCurrentAppState('active');
    const appState = captureAppStateListener();
    givenStoredSession(storedSession);
    watchAppState();

    appState.emit('background');
    await flushPromises();

    expect(auth.getUser).not.toHaveBeenCalled();
  });
});

describe('onAuthChange (Story_007)', () => {
  it('ignores the first state, because offline that can wrongly be "nobody"', () => {
    auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } });
    const onChange = jest.fn();
    onAuthChange(onChange);
    const [emit] = auth.onAuthStateChange.mock.lastCall ?? [];

    emit('INITIAL_SESSION', null);
    expect(onChange).not.toHaveBeenCalled();
    emit('SIGNED_OUT', null);
    expect(onChange).toHaveBeenLastCalledWith(null);
    emit('TOKEN_REFRESHED', storedSession);
    expect(onChange).toHaveBeenLastCalledWith({ id: 'user-1', email: 'demo@movienight.app', name: 'Demo' });
  });
});

describe('logout (Story_008)', () => {
  afterEach(() => useConnectivityStore.setState({ isOnline: true }));

  it('ends the login on the server and removes it from the phone (AC1)', async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await logout();

    expect(auth.signOut).toHaveBeenCalledWith();
    expect(removeStoredSession).toHaveBeenCalledTimes(1);
  });

  it('does not wait for the server while offline (AC2)', async () => {
    useConnectivityStore.setState({ isOnline: false });
    await logout();

    expect(auth.signOut).not.toHaveBeenCalled();
    expect(removeStoredSession).toHaveBeenCalledTimes(1);
  });

  it('also works when the server is not reached', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    auth.signOut.mockResolvedValueOnce({ error: new Error('Failed') }).mockRejectedValueOnce(new Error('Broken'));
    await logout();
    await logout();

    expect(removeStoredSession).toHaveBeenCalledTimes(2);
  });
});

describe('Lost connection during an action (Story_006, AC4, D-2)', () => {
  const GENERAL = 'Something went wrong. Check your connection and try again.';
  const lost = new AuthRetryableFetchError('Network request failed', 0);

  it('gives a readable error for logging in, and keeps the message for a wrong password', async () => {
    auth.signInWithPassword.mockResolvedValueOnce({ data: {}, error: lost });
    await expect(login('a@b.c', 'secret')).rejects.toThrow(GENERAL);
    auth.signInWithPassword.mockResolvedValueOnce({ data: {}, error: new AuthApiError('Invalid login credentials', 400, 'x') });
    await expect(login('a@b.c', 'wrong')).rejects.toThrow('Invalid login credentials');
  });

  it('does not change the name in the login when the profile could not be changed', async () => {
    givenStoredSession(storedSession);
    const eq = jest.fn().mockResolvedValue({ error: { code: '', message: 'Network request failed' } });
    // `never`: only the two steps that `updateName` uses are imitated
    jest.mocked(supabase.from).mockReturnValue({ update: () => ({ eq }) } as never);
    await expect(updateName('user-1', 'Anna')).rejects.toThrow(GENERAL);
    expect(auth.updateUser).not.toHaveBeenCalled();

    eq.mockResolvedValue({ error: null });
    auth.updateUser.mockResolvedValue({ data: storedSession, error: null });
    expect(await updateName('user-1', 'Anna')).toMatchObject({ id: 'user-1' });
    expect(eq).toHaveBeenLastCalledWith('id', 'user-1');
  });
});

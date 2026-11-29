import { AppState } from 'react-native';
import { supabase } from './api';
import { watchAppStateForTokenRefresh } from './authService';

jest.mock('./api', () => ({
  supabase: {
    auth: {
      startAutoRefresh: jest.fn(),
      stopAutoRefresh: jest.fn(),
    },
  },
}));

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

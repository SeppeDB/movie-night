import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { usePushRegistration } from './usePushRegistration';
import { registerPushDevice, removePushDevice, watchPushAddress } from '../services/pushService';
import { useAuthStore } from '../state/useAuthStore';
import { useConnectivityStore } from '../state/useConnectivityStore';

jest.mock('../services/api', () => ({ supabase: {} }));
jest.mock('../services/pushService', () => ({
  registerPushDevice: jest.fn(),
  removePushDevice: jest.fn(),
  watchPushAddress: jest.fn(),
}));

const register = jest.mocked(registerPushDevice);
const removeDevice = jest.mocked(removePushDevice);
const watch = jest.mocked(watchPushAddress);
const stop = jest.fn();
const logIn = (id: string | null) =>
  act(async () => useAuthStore.setState({ user: id === null ? null : { id, email: '', name: '' } }));

describe('usePushRegistration (Story_023)', () => {
  beforeEach(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    register.mockReset().mockResolvedValue(undefined);
    removeDevice.mockReset().mockResolvedValue(undefined);
    watch.mockReset().mockResolvedValue(stop);
    stop.mockReset();
    useAuthStore.setState({ user: null, isInitialized: true });
  });
  afterEach(() => jest.restoreAllMocks());

  it('registers for each user who logs in, and not without one', async () => {
    await renderHook(() => usePushRegistration());
    expect(register).not.toHaveBeenCalled();

    await logIn('u1');
    expect(register).toHaveBeenCalledTimes(1);
    await logIn('u2');
    expect(register).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledTimes(1);

    await logIn(null);
    expect(register).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('registers again when the phone gets a new address', async () => {
    await logIn('u1');
    await renderHook(() => usePushRegistration());

    const address = { type: 'android', data: 'new' } as const;
    await act(async () => watch.mock.calls[0][0](address));

    expect(register.mock.calls).toEqual([[], [address]]);
  });

  it('registers again each time the user returns (R-65, R-71)', async () => {
    const remove = jest.fn();
    // Cleared, because React Native's own mock still has the calls of the tests before. Only `remove` is used
    const listen = jest.spyOn(AppState, 'addEventListener').mockClear().mockReturnValue({ remove } as never);
    register.mockRejectedValueOnce(new Error('No connection'));
    await logIn('u1');
    const { unmount } = await renderHook(() => usePushRegistration());
    const returnToApp = () => act(async () => listen.mock.calls[0][1]('active'));

    await act(async () => listen.mock.calls[0][1]('background'));
    expect(register).toHaveBeenCalledTimes(1);
    await returnToApp();
    await returnToApp();
    expect(register).toHaveBeenCalledTimes(3);

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('takes the phone off the list after logging out, and tries again later (Story_025)', async () => {
    // Only `remove` of the subscription is used
    const listen = jest.spyOn(AppState, 'addEventListener').mockClear().mockReturnValue({ remove: jest.fn() } as never);
    removeDevice.mockRejectedValueOnce(new Error('No connection'));
    await logIn('u1');
    await renderHook(() => usePushRegistration());
    expect(removeDevice).not.toHaveBeenCalled();

    await logIn(null);
    expect(removeDevice).toHaveBeenCalledTimes(1);
    const returnToApp = () => act(async () => listen.mock.lastCall?.[1]('active'));
    await returnToApp();

    expect(removeDevice).toHaveBeenCalledTimes(2);
    expect(register).toHaveBeenCalledTimes(1);
    expect(watch).toHaveBeenCalledTimes(1);
  });

  it('waits until it knows whether somebody is logged in', async () => {
    await act(async () => useAuthStore.setState({ isInitialized: false }));
    await renderHook(() => usePushRegistration());
    expect(removeDevice).not.toHaveBeenCalled();

    await act(async () => useAuthStore.setState({ isInitialized: true }));
    expect(removeDevice).toHaveBeenCalledTimes(1);
  });

  it('stops watching when that was not ready yet', async () => {
    let ready: (value: () => void) => void = () => {};
    watch.mockReturnValue(new Promise((resolve) => { ready = resolve; }));
    await logIn('u1');
    const { unmount } = await renderHook(() => usePushRegistration());
    await unmount();

    await act(async () => ready(stop));

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('keeps the app working when registering fails', async () => {
    register.mockRejectedValue(new Error('No connection'));
    watch.mockRejectedValue(new Error('No connection'));
    await logIn('u1');

    await renderHook(() => usePushRegistration());

    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it('takes the phone off the list once the connection returns, after logging out offline (Story_025, AC2)', async () => {
    useAuthStore.setState({ user: { id: 'u1', email: '', name: '' } });
    await renderHook(() => usePushRegistration());
    await act(async () => useConnectivityStore.setState({ isOnline: false }));
    await logIn(null);
    expect(removeDevice).not.toHaveBeenCalled();

    await act(async () => useConnectivityStore.setState({ isOnline: true }));
    expect(removeDevice).toHaveBeenCalledTimes(1);
  });
});

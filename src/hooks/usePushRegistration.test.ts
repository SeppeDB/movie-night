import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { usePushRegistration } from './usePushRegistration';
import { registerPushDevice, watchPushAddress } from '../services/pushService';
import { useAuthStore } from '../state/useAuthStore';

jest.mock('../services/api', () => ({ supabase: {} }));
jest.mock('../services/pushService', () => ({ registerPushDevice: jest.fn(), watchPushAddress: jest.fn() }));

const register = jest.mocked(registerPushDevice);
const watch = jest.mocked(watchPushAddress);
const stop = jest.fn();
const logIn = (id: string | null) =>
  act(async () => useAuthStore.setState({ user: id === null ? null : { id, email: '', name: '' } }));

describe('usePushRegistration (Story_023)', () => {
  beforeEach(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    register.mockReset().mockResolvedValue(true);
    watch.mockReset().mockResolvedValue(stop);
    stop.mockReset();
    useAuthStore.setState({ user: null });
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

  it('tries again when the user returns, until the phone is registered (R-65)', async () => {
    const remove = jest.fn();
    // Cleared, because React Native's own mock still has the calls of the tests before. Only `remove` is used
    const listen = jest.spyOn(AppState, 'addEventListener').mockClear().mockReturnValue({ remove } as never);
    // Not allowed yet, then no connection, then it works
    register.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('No connection'));
    await logIn('u1');
    const { unmount } = await renderHook(() => usePushRegistration());
    const returnToApp = () => act(async () => listen.mock.calls[0][1]('active'));

    await act(async () => listen.mock.calls[0][1]('background'));
    expect(register).toHaveBeenCalledTimes(1);
    await returnToApp();
    await returnToApp();
    expect(register).toHaveBeenCalledTimes(3);
    await returnToApp();
    expect(register).toHaveBeenCalledTimes(3);

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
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
});

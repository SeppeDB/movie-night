import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { useCachedData } from './useCachedData';
import { readFromCache, saveToCache } from '../services/cache';
import { ConnectionError, RefusedError } from '../services/errors';
import { useAuthStore } from '../state/useAuthStore';
import { useConnectivityStore } from '../state/useConnectivityStore';

jest.mock('../services/api', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const load = jest.fn<Promise<string>, []>();
const user = (id: string) => ({ id, email: '', name: '' });
const goOnline = (isOnline: boolean) => act(async () => useConnectivityStore.setState({ isOnline }));
const show = async () => (await renderHook(() => useCachedData('groups', load))).result;

describe('useCachedData (Story_007)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    load.mockReset();
    useAuthStore.setState({ user: user('u1') });
    useConnectivityStore.setState({ isOnline: true });
  });

  it('saves what was loaded, and what the user changed', async () => {
    load.mockResolvedValue('from the server');
    const result = await show();
    expect(result.current).toMatchObject({ data: 'from the server', error: '' });
    expect(await readFromCache('u1', 'groups')).toBe('from the server');

    await act(async () => result.current.show('changed'));
    expect(result.current.data).toBe('changed');
    expect(await readFromCache('u1', 'groups')).toBe('changed');
  });

  it('shows the saved data offline without an error, and the latest when the connection returns (AC1, AC4)', async () => {
    await saveToCache('u1', 'groups', 'saved');
    load.mockRejectedValueOnce(new ConnectionError('Offline')).mockResolvedValue('latest');
    useConnectivityStore.setState({ isOnline: false });
    const result = await show();
    expect(result.current).toMatchObject({ data: 'saved', error: '' });

    await goOnline(true);
    expect(result.current.data).toBe('latest');
  });

  it('says so when nothing was saved before (AC3)', async () => {
    load.mockRejectedValue(new ConnectionError('Offline'));
    useConnectivityStore.setState({ isOnline: false });

    expect((await show()).current).toMatchObject({ data: null, error: 'Offline' });
  });

  it("never shows another user's data (AC5)", async () => {
    await saveToCache('u2', 'groups', 'of somebody else');
    load.mockRejectedValue(new ConnectionError('Offline'));

    expect((await show()).current.data).toBeNull();
  });

  it('shows the saved data with the error when the phone is online but the server is not reached', async () => {
    await saveToCache('u1', 'groups', 'saved');
    load.mockRejectedValue(new ConnectionError('Check your connection'));

    expect((await show()).current).toMatchObject({ data: 'saved', error: 'Check your connection' });
  });

  it('keeps newer data on the screen when loading again fails', async () => {
    load.mockResolvedValueOnce('on the screen').mockRejectedValue(new ConnectionError('Offline'));
    const result = await show();
    await saveToCache('u1', 'groups', 'older');
    await act(async () => { await result.current.reload(); });

    expect(result.current).toMatchObject({ data: 'on the screen', error: 'Offline' });
  });

  it('forgets a group that the server refuses, for example after being removed from it', async () => {
    await saveToCache('u1', 'groups', 'saved');
    load.mockRejectedValue(new RefusedError('You are not a member.'));
    const result = await show();

    expect(result.current).toMatchObject({ data: null, error: 'You are not a member.' });
    expect(await readFromCache('u1', 'groups')).toBeNull();
  });

  it('keeps the saved data after another kind of error', async () => {
    await saveToCache('u1', 'groups', 'saved');
    load.mockRejectedValue(new Error('Something else'));
    await show();

    expect(await readFromCache('u1', 'groups')).toBe('saved');
  });

  it('saves nothing when the user logged out while it was loading (Story_008)', async () => {
    let answer: (value: string) => void = () => {};
    load.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    load.mockResolvedValue('later');
    const { unmount } = await renderHook(() => useCachedData('groups', load));
    await unmount();
    useAuthStore.setState({ user: user('u2') });
    await act(async () => answer('of u1'));

    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });

  it('tries again after a failure when the login is renewed, and only then', async () => {
    load.mockRejectedValueOnce(new ConnectionError('Login not renewed')).mockResolvedValue('loaded');
    const result = await show();
    await act(async () => useAuthStore.setState({ user: user('u1') }));
    expect(result.current).toMatchObject({ data: 'loaded', error: '' });

    await act(async () => useAuthStore.setState({ user: user('u1') }));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('shows the saved data after 2 seconds without an answer, and then the latest (R-81)', async () => {
    await saveToCache('u1', 'groups', 'saved');
    let answer: (value: string) => void = () => {};
    load.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    jest.useFakeTimers();
    const result = await show();
    await act(async () => { await jest.advanceTimersByTimeAsync(1_900); });
    expect(result.current.data).toBeNull();
    await act(async () => { await jest.advanceTimersByTimeAsync(200); });
    expect(result.current).toMatchObject({ data: 'saved', error: '' });

    await act(async () => answer('latest'));
    jest.useRealTimers();
    expect(result.current.data).toBe('latest');
  });
});

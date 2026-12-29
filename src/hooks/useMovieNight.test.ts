import { AppState } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useMovieNight } from './useMovieNight';
import { getMovieNight } from '../services/movieNightService';
import type { MovieNight } from '../types/MovieNight';

jest.mock('../services/api', () => ({ supabase: {} }));
jest.mock('../services/movieNightService', () => ({ getMovieNight: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const load = jest.mocked(getMovieNight);
const night = (id: string): MovieNight => ({ id, phase: 'SUGGESTING', winnerId: null, films: [], memberCount: 1, membersDone: 0 });

describe('useMovieNight (Story_016)', () => {
  beforeEach(() => load.mockReset());
  afterEach(() => jest.restoreAllMocks());

  it('loads on focus and again when the app returns to the foreground', async () => {
    const remove = jest.fn();
    // Only `remove` of the subscription is used
    const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
    load.mockResolvedValueOnce(night('first')).mockResolvedValueOnce(night('second'));
    const { result, unmount } = await renderHook(() => useMovieNight('g1'));
    await waitFor(() => expect(result.current.night?.id).toBe('first'));

    await act(async () => listen.mock.calls[0][1]('background'));
    expect(load).toHaveBeenCalledTimes(1);
    await act(async () => listen.mock.calls[0][1]('active'));

    expect(result.current.night?.id).toBe('second');
    await unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('ignores a slow answer to an earlier request', async () => {
    let answerFirst: (value: MovieNight) => void = () => {};
    load.mockReturnValueOnce(new Promise((resolve) => { answerFirst = resolve; }));
    load.mockResolvedValueOnce(night('new'));
    const { result } = await renderHook(() => useMovieNight('g1'));
    await act(async () => { await result.current.reload(); });

    await act(async () => answerFirst(night('old')));

    expect(result.current.night?.id).toBe('new');
  });

  it('reports an error, and clears it after loading again', async () => {
    load.mockRejectedValueOnce(new Error('No connection.')).mockResolvedValueOnce(night('n1'));
    const { result } = await renderHook(() => useMovieNight('g1'));
    await waitFor(() => expect(result.current.error).toBe('No connection.'));

    await act(async () => { await result.current.reload(); });

    expect(result.current).toMatchObject({ error: '', night: night('n1') });
  });
});

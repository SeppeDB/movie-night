import { act, renderHook } from '@testing-library/react-native';
import { useFilmSearch } from './useFilmSearch';
import { searchFilms } from '../services/filmService';
import type { Film } from '../types/Film';

jest.mock('../services/filmService', () => ({ searchFilms: jest.fn() }));

const search = jest.mocked(searchFilms);
const film = (title: string): Film => ({ tmdbId: title.length, title, year: 1995, posterPath: null, synopsis: null });
const pause = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

describe('useFilmSearch (Story_015)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    search.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  it('searches once, only after typing pauses', async () => {
    search.mockResolvedValue([film('Heat')]);
    const { result, rerender } = await renderHook(({ text }: { text: string }) => useFilmSearch(text), {
      initialProps: { text: 'he' },
    });
    await pause(300);
    await rerender({ text: 'heat ' });
    await pause(300);
    expect(search).not.toHaveBeenCalled();
    expect(result.current.status).toBe('loading');

    await pause(100);

    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('heat');
    expect(result.current).toMatchObject({ status: 'done', films: [film('Heat')] });
  });

  it('does not search for fewer than 2 characters', async () => {
    const { result } = await renderHook(() => useFilmSearch(' h '));
    await pause(1000);

    expect(search).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('ignores the late answer to an earlier search', async () => {
    let answerFirst: (films: Film[]) => void = () => {};
    search.mockReturnValueOnce(new Promise((resolve) => { answerFirst = resolve; }));
    search.mockResolvedValueOnce([film('Alien')]);
    const { result, rerender } = await renderHook(({ text }: { text: string }) => useFilmSearch(text), {
      initialProps: { text: 'heat' },
    });
    await pause(400);
    await rerender({ text: 'alien' });
    await pause(400);

    await act(async () => answerFirst([film('Heat')]));

    expect(result.current.films).toEqual([film('Alien')]);
  });

  it('can be repeated after an error', async () => {
    search.mockRejectedValueOnce(new Error('Not possible right now.')).mockResolvedValueOnce([film('Heat')]);
    const { result } = await renderHook(() => useFilmSearch('heat'));
    await pause(400);
    expect(result.current).toMatchObject({ status: 'error', error: 'Not possible right now.' });

    await act(async () => result.current.retry());
    await pause(400);

    expect(result.current).toMatchObject({ status: 'done', films: [film('Heat')] });
  });
});

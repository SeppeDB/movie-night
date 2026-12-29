import { posterUrl, searchFilms } from './filmService';
import { supabase } from './api';

jest.mock('./api', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: {} } }) }, functions: { invoke: jest.fn() } } }));

const invoke = jest.mocked(supabase.functions.invoke);

describe('filmService (Story_015)', () => {
  it('returns the films that the function found', async () => {
    const films = [{ tmdbId: 1, title: 'Heat', year: 1995, posterPath: '/heat.jpg', synopsis: null }];
    invoke.mockResolvedValue({ data: { films }, error: null });

    expect(await searchFilms('heat')).toEqual(films);
    expect(invoke).toHaveBeenCalledWith('search-films', { body: { query: 'heat' } });
  });

  it('gives a readable error when the search is unavailable', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('Edge Function returned a non-2xx status code') });

    await expect(searchFilms('heat')).rejects.toThrow('Searching for films is not possible right now.');
  });

  it.each([null, {}, 'plain text'])('gives the same error for an answer without films: %j (D-6)', async (data) => {
    invoke.mockResolvedValue({ data, error: null });

    await expect(searchFilms('heat')).rejects.toThrow('Searching for films is not possible right now.');
  });

  it('builds the address of a poster', () => {
    expect(posterUrl('/heat.jpg')).toBe('https://image.tmdb.org/t/p/w185/heat.jpg');
    expect(posterUrl('/heat.jpg', 500)).toBe('https://image.tmdb.org/t/p/w500/heat.jpg');
  });
});

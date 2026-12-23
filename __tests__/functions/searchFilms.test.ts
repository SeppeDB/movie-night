/** @jest-environment node */

const mockWithSupabase = jest.fn((_options: unknown, handler: unknown) => handler);
jest.mock('npm:@supabase/server@1', () => ({ withSupabase: mockWithSupabase }), { virtual: true });

// `require`, because the app's type check doesn't know Deno and its `npm:` imports
const searchFilms = require('../../supabase/functions/search-films/index').default.fetch;

const search = (body: unknown) =>
  searchFilms(new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }));

describe('Edge Function search-films (Story_015, ADR010)', () => {
  const tmdb = jest.fn();

  beforeEach(() => {
    tmdb.mockReset();
    global.fetch = tmdb;
    Object.assign(globalThis, { Deno: { env: { get: (name: string) => `value of ${name}` } } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('is only for logged-in users', () => {
    expect(mockWithSupabase).toHaveBeenCalledWith({ auth: 'user' }, expect.any(Function));
  });

  it('returns only what the app needs, and null for what is missing', async () => {
    tmdb.mockResolvedValue(
      Response.json({
        results: [
          { id: 1, title: 'Heat', release_date: '1995-12-15', poster_path: '/heat.jpg', overview: 'A heist.', popularity: 9 },
          { id: 2, title: 'Unknown', release_date: '', poster_path: null, overview: '' },
        ],
      })
    );

    const response = await search({ query: '  heat & fire ' });

    expect(await response.json()).toEqual({
      films: [
        { tmdbId: 1, title: 'Heat', year: 1995, posterPath: '/heat.jpg', synopsis: 'A heist.' },
        { tmdbId: 2, title: 'Unknown', year: null, posterPath: null, synopsis: null },
      ],
    });
    const [url, options] = tmdb.mock.calls[0];
    expect(url).toBe('https://api.themoviedb.org/3/search/movie?query=heat+%26+fire&include_adult=false');
    expect(options.headers.Authorization).toBe('Bearer value of TMDB_TOKEN');
  });

  it.each([{}, { query: 'a' }, { query: 5 }, { query: 'a'.repeat(101) }])('refuses the query %j', async (body) => {
    const response = await search(body);

    expect(response.status).toBe(400);
    expect(tmdb).not.toHaveBeenCalled();
  });

  it.each([
    ['refuses', () => Promise.resolve(new Response('secret details', { status: 401 }))],
    ['is unreachable', () => Promise.reject(new Error('offline'))],
  ])('answers 502 without details when TMDB %s', async (_case, answer) => {
    tmdb.mockImplementation(answer);

    const response = await search({ query: 'heat' });

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'The film database is unavailable.' });
  });
});

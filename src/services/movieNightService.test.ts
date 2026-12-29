import { castVote, endVoting, getMovieNight, removeSuggestion, startNewNight, startVoting, suggestFilm } from './movieNightService';
import { supabase } from './api';

jest.mock('./api', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: {} } }) }, rpc: jest.fn() } }));

// The real `rpc` returns a query builder; the service only awaits its result
const rpc = supabase.rpc as unknown as jest.Mock;

describe('movieNightService (Story_016)', () => {
  it('returns the night of a group', async () => {
    const night = { id: 'n1', phase: 'SUGGESTING', films: [] };
    rpc.mockResolvedValue({ data: night, error: null });

    expect(await getMovieNight('g1')).toEqual(night);
    expect(rpc).toHaveBeenCalledWith('get_movie_night', { target_group: 'g1' });
  });

  it.each([null, {}, { films: null }])('gives an error for an answer without films: %j (D-9)', async (data) => {
    rpc.mockResolvedValue({ data, error: null });

    await expect(getMovieNight('g1')).rejects.toThrow('Something went wrong. Check your connection and try again.');
  });

  it('sends the details of a suggested film', async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await suggestFilm('g1', { tmdbId: 5, title: 'Heat', year: 1995, posterPath: '/heat.jpg', synopsis: null });

    expect(rpc).toHaveBeenCalledWith('suggest_film', {
      target_group: 'g1',
      film_id: 5,
      film_title: 'Heat',
      film_year: 1995,
      film_poster_path: '/heat.jpg',
      film_synopsis: null,
    });
  });

  it('passes on why something was refused', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'This film is already in the list.' } });

    await expect(getMovieNight('g1')).rejects.toThrow('This film is already in the list.');
    await expect(
      suggestFilm('g1', { tmdbId: 5, title: 'Heat', year: null, posterPath: null, synopsis: null })
    ).rejects.toThrow('This film is already in the list.');
  });

  it('removes a film, or passes on why that was refused (Story_026)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await removeSuggestion('s1');
    expect(rpc).toHaveBeenLastCalledWith('remove_suggestion', { target_suggestion: 's1' });

    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'You can only remove your own films.' } });
    await expect(removeSuggestion('s1')).rejects.toThrow('You can only remove your own films.');
  });

  it('starts the voting, or passes on why that was refused (Story_017)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await startVoting('n1');
    expect(rpc).toHaveBeenLastCalledWith('start_voting', { target_night: 'n1' });

    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'The voting has already started.' } });
    await expect(startVoting('n1')).rejects.toThrow('The voting has already started.');
  });

  it('ends the voting, or passes on why that was refused (Story_020)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await endVoting('n1');
    expect(rpc).toHaveBeenLastCalledWith('end_voting', { target_night: 'n1' });

    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'The voting has already ended.' } });
    await expect(endVoting('n1')).rejects.toThrow('The voting has already ended.');
  });

  it('starts a new night, or passes on why that was refused (Story_021)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await startNewNight('n1');
    expect(rpc).toHaveBeenLastCalledWith('start_new_night', { target_night: 'n1' });

    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'A new night has already started.' } });
    await expect(startNewNight('n1')).rejects.toThrow('A new night has already started.');
  });

  it('saves a vote, or passes on why that was refused (Story_018)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await castVote('s1', false);
    expect(rpc).toHaveBeenLastCalledWith('cast_vote', { target_suggestion: 's1', wants_to_watch: false });

    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'The voting has ended.' } });
    await expect(castVote('s1', true)).rejects.toThrow('The voting has ended.');
  });

  it('hides technical errors behind a readable message (R-39)', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '', message: 'TypeError: Network request failed' } });

    await expect(getMovieNight('g1')).rejects.toThrow('Something went wrong. Check your connection and try again.');
  });
});

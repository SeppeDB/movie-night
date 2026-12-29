import { supabase } from './api';
import { login, signUp, updateName } from './authService';
import { ConnectionError, GENERAL_ERROR, OFFLINE_ERROR, RefusedError, toUserError } from './errors';
import { searchFilms } from './filmService';
import * as groups from './groupService';
import * as nights from './movieNightService';
import { requireConnection } from './requireConnection';
import { useConnectivityStore } from '../state/useConnectivityStore';

jest.mock('./api', () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
    functions: { invoke: jest.fn() },
    auth: { getSession: jest.fn(), signInWithPassword: jest.fn(), signUp: jest.fn(), updateUser: jest.fn() },
  },
}));

const session = supabase.auth.getSession as jest.Mock;
const film = { tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null };

describe('Actions without a connection (Story_006, AC3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    session.mockResolvedValue({ data: { session: {} }, error: null });
  });
  afterEach(() => useConnectivityStore.setState({ isOnline: true }));

  it.each<[string, () => Promise<unknown>]>([
    ['log in', () => login('a@b.c', 'secret')],
    ['sign up', () => signUp('Anna', 'a@b.c', 'secret')],
    ['change the name', () => updateName('u1', 'Anna')],
    ['load the groups', () => groups.getMyGroups()],
    ['load a group', () => groups.getGroup('g1')],
    ['start a group', () => groups.createGroup('Roommates')],
    ['join a group', () => groups.joinGroup('ABC234')],
    ['leave a group', () => groups.leaveGroup('g1')],
    ['delete a group', () => groups.deleteGroup('g1')],
    ['rename a group', () => groups.renameGroup('g1', 'Friends')],
    ['make somebody owner', () => groups.transferOwnership('g1', 'u2')],
    ['remove a member', () => groups.removeMember('g1', 'u2')],
    ['make a new invite code', () => groups.newInviteCode('g1')],
    ['load the night', () => nights.getMovieNight('g1')],
    ['suggest a film', () => nights.suggestFilm('g1', film)],
    ['remove a film', () => nights.removeSuggestion('s1')],
    ['start the voting', () => nights.startVoting('n1')],
    ['vote', () => nights.castVote('s1', true)],
    ['end the voting', () => nights.endVoting('n1')],
    ['start a new night', () => nights.startNewNight('n1')],
    ['search films', () => searchFilms('heat')],
  ])('%s: says that it needs a connection, and sends nothing', async (_name, action) => {
    useConnectivityStore.setState({ isOnline: false });

    await expect(action()).rejects.toThrow(OFFLINE_ERROR);
    const { rpc, from, functions, auth } = supabase;
    [rpc, from, functions.invoke, auth.signInWithPassword, auth.signUp, auth.updateUser].forEach((send) =>
      expect(send).not.toHaveBeenCalled()
    );
  });

  it.each([
    ['renewed', new Error('Network request failed')],
    ['read (R-77)', null],
  ])('stops when the login cannot be %s, instead of asking without a login', async (_case, error) => {
    session.mockResolvedValue({ data: { session: null }, error });

    await expect(requireConnection()).rejects.toThrow(ConnectionError);
  });

  it('tells a lost connection and a refusal apart', () => {
    expect(toUserError({ code: '', message: 'Network request failed' })).toEqual(new ConnectionError(GENERAL_ERROR));
    expect(toUserError({ code: '', message: '' })).toBeInstanceOf(ConnectionError);
    expect(toUserError({ code: 'PGRST002', message: 'No schema cache' })).toBeInstanceOf(ConnectionError);
    expect(toUserError({ code: 'PGRST301', message: 'JWT expired' })).not.toBeInstanceOf(ConnectionError);
    expect(toUserError({ code: 'P0001', message: 'The voting has ended.' })).toBeInstanceOf(RefusedError);
    expect(toUserError({ code: '42501', message: 'denied' })).not.toBeInstanceOf(ConnectionError);
    expect(toUserError({ code: '42501', message: 'denied' })).not.toBeInstanceOf(RefusedError);
  });
});

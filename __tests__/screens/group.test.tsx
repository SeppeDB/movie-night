import { Share } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import GroupScreen from '../../app/(app)/group/[id]';
import { router } from 'expo-router';
import { deleteGroup, getGroup, leaveGroup, newInviteCode, removeMember, transferOwnership } from '../../src/services/groupService';
import { endVoting, getMovieNight, removeSuggestion, startNewNight, startVoting } from '../../src/services/movieNightService';
import { shouldAskForNotifications } from '../../src/services/pushService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useConnectivityStore } from '../../src/state/useConnectivityStore';
import type { GroupDetails } from '../../src/types/Group';
import type { MovieNight } from '../../src/types/MovieNight';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/services/groupService', () => ({
  getGroup: jest.fn(),
  leaveGroup: jest.fn(),
  deleteGroup: jest.fn(),
  transferOwnership: jest.fn(),
  removeMember: jest.fn(),
  newInviteCode: jest.fn(),
}));
jest.mock('../../src/services/movieNightService', () => ({
  getMovieNight: jest.fn(),
  removeSuggestion: jest.fn(),
  startVoting: jest.fn(),
  endVoting: jest.fn(),
  startNewNight: jest.fn(),
}));
jest.mock('../../src/services/pushService', () => ({
  shouldAskForNotifications: jest.fn().mockResolvedValue(false),
  rememberAsked: jest.fn(),
  askForNotifications: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 'g1' }),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const shouldAsk = jest.mocked(shouldAskForNotifications);
const loadGroup = jest.mocked(getGroup);
const loadNight = jest.mocked(getMovieNight);
const remove = jest.mocked(removeSuggestion);
const start = jest.mocked(startVoting);
const end = jest.mocked(endVoting);
const startNew = jest.mocked(startNewNight);

const group: GroupDetails = {
  id: 'g1',
  name: 'Roommates',
  inviteCode: 'ABC234',
  ownerId: 'u1',
  memberCount: 2,
  members: [
    { id: 'u1', name: 'Anna', joinedAt: '2026-01-01' },
    { id: 'u2', name: 'Ben', joinedAt: '2026-01-02' },
  ],
};
const night: MovieNight = {
  id: 'n1',
  phase: 'SUGGESTING',
  films: [{ id: 's1', tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null, suggestedBy: null, myVote: null, yesVotes: null }],
  winnerId: null,
  memberCount: 2,
  membersDone: 0,
};
const pullDown = () =>
  act(async () => { await screen.getByTestId('screen-scroll').props.refreshControl.props.onRefresh(); });

describe('Notifications on the group page (Story_023)', () => {
  beforeEach(() => {
    loadGroup.mockReset().mockResolvedValue(group);
    loadNight.mockReset().mockResolvedValue(night);
  });
  afterEach(() => shouldAsk.mockResolvedValue(false));

  it('asks once the group is shown', async () => {
    shouldAsk.mockResolvedValue(true);
    await render(<GroupScreen />);

    expect(await screen.findByText('Turn on notifications?')).toBeTruthy();
    expect(screen.getByText('Heat')).toBeTruthy();
  });

  it('does not ask when the group cannot be opened', async () => {
    shouldAsk.mockResolvedValue(true);
    loadGroup.mockRejectedValue(new Error('This group was not found.'));
    await render(<GroupScreen />);

    expect(await screen.findByText('This group was not found.')).toBeTruthy();
    expect(screen.queryByText('Turn on notifications?')).toBeNull();
  });
});

describe('Group page (Story_016)', () => {
  beforeEach(() => {
    loadGroup.mockReset().mockResolvedValue(group);
    loadNight.mockReset().mockResolvedValue(night);
  });

  it('shows new films after pulling the page down (BR-NIGHT-002)', async () => {
    await render(<GroupScreen />);
    expect(await screen.findByText('1 film')).toBeTruthy();
    loadNight.mockResolvedValue({ ...night, films: [...night.films, { ...night.films[0], id: 's2', title: 'Alien' }] });

    await pullDown();

    expect(screen.getByText('2 films')).toBeTruthy();
    expect(screen.getByText('Alien')).toBeTruthy();
  });

  it('keeps the films and members when a refresh fails, until it works again (R-38)', async () => {
    await render(<GroupScreen />);
    expect(await screen.findByText('Heat')).toBeTruthy();
    loadGroup.mockRejectedValueOnce(new Error('No connection.'));
    loadNight.mockRejectedValueOnce(new Error('No connection.'));

    await pullDown();

    expect(screen.getAllByText('No connection.')).toHaveLength(1);
    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.getByText('Anna')).toBeTruthy();

    await pullDown();
    expect(screen.queryByText('No connection.')).toBeNull();
  });

  describe('removing a film (Story_026)', () => {
    beforeEach(async () => {
      remove.mockReset().mockResolvedValue();
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      await fireEvent.press(await screen.findByLabelText('Remove Heat'));
    });

    it('asks first, then removes the film from the list (AC1, AC3)', async () => {
      expect(screen.getByText('Remove Heat?')).toBeTruthy();
      expect(remove).not.toHaveBeenCalled();
      loadNight.mockResolvedValue({ ...night, films: [] });

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(remove).toHaveBeenCalledWith('s1');
      expect(await screen.findByText('No films yet.')).toBeTruthy();
      expect(screen.getByText('Heat was removed')).toBeTruthy();
    });

    it('shows the message only when the film is out of the list, and ignores Cancel until then (R-41, R-42)', async () => {
      let finishLoading = (_night: MovieNight) => {};
      loadNight.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });

      await fireEvent.press(screen.getByTestId('dialog-cancel'));
      expect(screen.getByText('Remove Heat?')).toBeTruthy();
      expect(screen.queryByText('Heat was removed')).toBeNull();

      await act(async () => { finishLoading({ ...night, films: [] }); });
      expect(screen.queryByText('Remove Heat?')).toBeNull();
      expect(screen.getByText('Heat was removed')).toBeTruthy();
      expect(screen.getByText('No films yet.')).toBeTruthy();
    });

    it('does nothing after Cancel', async () => {
      await fireEvent.press(screen.getByTestId('dialog-cancel'));

      expect(remove).not.toHaveBeenCalled();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(screen.getByText('Heat')).toBeTruthy();
    });

    it('says why it was refused and refreshes the list', async () => {
      remove.mockRejectedValue(new Error('This film is no longer in the list.'));
      loadNight.mockResolvedValue({ ...night, films: [] });

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(await screen.findByText('This film is no longer in the list.')).toBeTruthy();
      expect(await screen.findByText('No films yet.')).toBeTruthy();
    });

    it('works again after a refusal, without the bins of a former owner (D-11)', async () => {
      const mine = { ...night.films[0], id: 's2', title: 'Alien', suggestedBy: { id: 'u1', name: 'Anna' } };
      loadNight.mockResolvedValue({ ...night, films: [night.films[0], mine] });
      loadGroup.mockResolvedValue({ ...group, ownerId: 'u2' });
      remove.mockRejectedValueOnce(new Error('You can only remove your own films.'));

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(await screen.findByText('You can only remove your own films.')).toBeTruthy();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(await screen.findByLabelText('Remove Alien')).toBeTruthy();
      expect(screen.queryByLabelText('Remove Heat')).toBeNull();

      await fireEvent.press(screen.getByLabelText('Remove Alien'));
      await fireEvent.press(screen.getByTestId('dialog-confirm'));
      expect(remove).toHaveBeenLastCalledWith('s2');
    });

    it('mentions suggesting another film only for your own film', async () => {
      const hint = 'You can suggest another film instead.';
      expect(screen.queryByText(hint)).toBeNull();
      await fireEvent.press(screen.getByTestId('dialog-cancel'));

      const mine = { ...night.films[0], suggestedBy: { id: 'u1', name: 'Anna' } };
      loadNight.mockResolvedValue({ ...night, films: [mine] });
      await pullDown();
      await fireEvent.press(screen.getByLabelText('Remove Heat'));

      expect(screen.getByText(hint)).toBeTruthy();
    });
  });

  describe('starting the voting (Story_017)', () => {
    const twoFilms: MovieNight = { ...night, films: [...night.films, { ...night.films[0], id: 's2', tmdbId: 2, title: 'Alien' }] };
    const voting: MovieNight = { ...twoFilms, phase: 'VOTING' };

    beforeEach(async () => {
      start.mockReset().mockResolvedValue();
      loadNight.mockResolvedValue(twoFilms);
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      await fireEvent.press(await screen.findByTestId('start-voting-button'));
    });

    it('asks first, then starts and shows the voting (AC1)', async () => {
      expect(screen.getByText('Start voting?')).toBeTruthy();
      expect(screen.getByText("After this, films can't be added or removed.")).toBeTruthy();
      expect(start).not.toHaveBeenCalled();
      loadNight.mockResolvedValue(voting);

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(start).toHaveBeenCalledWith('n1');
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(screen.getByTestId('voting-status')).toBeTruthy();
      expect(screen.getByText('Voting has started')).toBeTruthy();
      expect(screen.queryByLabelText(/^Remove /)).toBeNull();
    });

    it('shows the message only when the page shows the voting (R-46)', async () => {
      let finishLoading = (_night: MovieNight) => {};
      loadNight.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });

      expect(screen.getByText('Start voting?')).toBeTruthy();
      expect(screen.queryByText('Voting has started')).toBeNull();

      await act(async () => { finishLoading(voting); });
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(screen.getByText('Voting has started')).toBeTruthy();
      expect(screen.getByTestId('voting-status')).toBeTruthy();
    });

    it('starts only once when tapped twice (AC5)', async () => {
      let finish = () => {};
      start.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });

      await fireEvent.press(screen.getByTestId('dialog-confirm'));
      await act(async () => { finish(); });

      expect(start).toHaveBeenCalledTimes(1);
    });

    it('does nothing after Cancel', async () => {
      await fireEvent.press(screen.getByTestId('dialog-cancel'));

      expect(start).not.toHaveBeenCalled();
      expect(screen.getByTestId('start-voting-button')).toBeTruthy();
    });

    it('shows the voting when it had already started (AC5)', async () => {
      start.mockRejectedValue(new Error('The voting has already started.'));
      loadNight.mockResolvedValue(voting);

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(screen.getByText('The voting has already started.')).toBeTruthy();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(await screen.findByTestId('voting-status')).toBeTruthy();
    });

    it('takes the button away from someone who just lost ownership (AF-START-002)', async () => {
      start.mockRejectedValue(new Error('Only the owner of this group can do that.'));
      loadGroup.mockResolvedValue({ ...group, ownerId: 'u2' });

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(screen.getByText('Only the owner of this group can do that.')).toBeTruthy();
      expect(await screen.findByText('Alien')).toBeTruthy();
      expect(screen.queryByTestId('start-voting-button')).toBeNull();
    });
  });

  describe('ending the voting early (Story_020)', () => {
    const voting: MovieNight = { ...night, phase: 'VOTING' };
    const finished: MovieNight = { ...night, phase: 'FINISHED', winnerId: 's1', films: [{ ...night.films[0], yesVotes: 1 }] };

    beforeEach(async () => {
      end.mockReset().mockResolvedValue();
      loadNight.mockResolvedValue(voting);
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      await screen.findByTestId('end-voting-button');
    });

    const open = () => fireEvent.press(screen.getByTestId('end-voting-button'));

    it('says how many members have not finished, with the latest number', async () => {
      loadNight.mockResolvedValue({ ...voting, memberCount: 4, membersDone: 1 });
      await open();

      expect(screen.getByText('End voting?')).toBeTruthy();
      expect(await screen.findByText("3 members haven't finished voting. Only the votes given so far count.")).toBeTruthy();
      expect(end).not.toHaveBeenCalled();
    });

    it('leaves out the number when everyone has finished (R-57)', async () => {
      loadNight.mockResolvedValue({ ...voting, membersDone: voting.memberCount });
      await open();

      expect(await screen.findByText('Only the votes given so far count.')).toBeTruthy();
    });

    it('closes the dialog when the voting has ended meanwhile (R-56)', async () => {
      loadNight.mockResolvedValue(finished);
      await open();

      expect(await screen.findByTestId('winner')).toBeTruthy();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(end).not.toHaveBeenCalled();
    });

    it('leaves another dialog open when the voting has ended meanwhile (R-56)', async () => {
      let finishLoading = (_night: MovieNight) => {};
      loadNight.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('end-voting-button').props.onClick(); });
      await fireEvent.press(screen.getByTestId('dialog-cancel'));
      await fireEvent.press(screen.getByTestId('group-menu-button'));
      await fireEvent.press(screen.getByTestId('menu-leave'));

      await act(async () => { finishLoading(finished); });

      expect(screen.getByTestId('winner')).toBeTruthy();
      expect(screen.getByTestId('dialog')).toBeTruthy();
    });

    it('keeps the dialog open when loading the night again fails (R-56)', async () => {
      loadNight.mockRejectedValue(new Error('No connection.'));
      await open();

      expect(screen.getByText('End voting?')).toBeTruthy();
    });

    it('shows the winner before the message, after confirming (AC1)', async () => {
      await open();
      let finishLoading = (_night: MovieNight) => {};
      loadNight.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });
      expect(end).toHaveBeenCalledWith('n1');
      expect(screen.queryByText('Voting has ended')).toBeNull();

      await act(async () => { finishLoading(finished); });

      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(screen.getByText('Voting has ended')).toBeTruthy();
      expect(screen.getByTestId('winner')).toBeTruthy();
      expect(screen.queryByTestId('end-voting-button')).toBeNull();
    });

    it('does nothing after Cancel', async () => {
      await open();
      await fireEvent.press(screen.getByTestId('dialog-cancel'));

      expect(end).not.toHaveBeenCalled();
      expect(screen.getByTestId('voting-status')).toBeTruthy();
    });

    it('shows the winner when the last vote came first', async () => {
      await open();
      end.mockRejectedValue(new Error('The voting has already ended.'));
      loadNight.mockResolvedValue(finished);

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(screen.getByText('The voting has already ended.')).toBeTruthy();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(await screen.findByTestId('winner')).toBeTruthy();
    });
  });

  describe('starting a new night (Story_021)', () => {
    const finished: MovieNight = { ...night, phase: 'FINISHED', winnerId: 's1', films: [{ ...night.films[0], yesVotes: 1 }] };
    const empty: MovieNight = { ...night, id: 'n2', films: [] };

    beforeEach(async () => {
      startNew.mockReset().mockResolvedValue();
      loadNight.mockResolvedValue(finished);
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      await fireEvent.press(await screen.findByTestId('new-night-button'));
    });

    it('asks first, and keeps the result after Cancel (BR-NEW-001)', async () => {
      expect(screen.getByText('The films and votes of this night will be deleted.')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('dialog-cancel'));

      expect(startNew).not.toHaveBeenCalled();
      expect(screen.getByTestId('winner')).toBeTruthy();
    });

    it('shows the empty night before the message, after confirming (AC1)', async () => {
      let finishLoading = (_night: MovieNight) => {};
      loadNight.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });
      expect(startNew).toHaveBeenCalledWith('n1');
      expect(screen.queryByText('New night started')).toBeNull();

      await act(async () => { finishLoading(empty); });

      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(screen.getByText('New night started')).toBeTruthy();
      expect(screen.getByText('No films yet.')).toBeTruthy();
      expect(screen.queryByTestId('winner')).toBeNull();
      expect(screen.getByTestId('suggest-film-button')).toBeTruthy();
    });

    it('shows the new night when it was already started on another device (AC4)', async () => {
      startNew.mockRejectedValue(new Error('A new night has already started.'));
      loadNight.mockResolvedValue(empty);

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(screen.getByText('A new night has already started.')).toBeTruthy();
      expect(screen.queryByTestId('dialog')).toBeNull();
      expect(await screen.findByText('No films yet.')).toBeTruthy();
    });
  });

  describe('when another device changes the night while a dialog is open (R-58)', () => {
    const twoFilms: MovieNight = { ...night, films: [...night.films, { ...night.films[0], id: 's2', tmdbId: 2, title: 'Alien' }] };
    const voting: MovieNight = { ...twoFilms, phase: 'VOTING' };
    const finished: MovieNight = { ...twoFilms, phase: 'FINISHED' };

    const openDialog = async (before: MovieNight, button: string) => {
      loadNight.mockResolvedValue(before);
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      await fireEvent.press(await screen.findByTestId(button));
      expect(screen.getByTestId('dialog')).toBeTruthy();
    };

    it.each([
      ['remove-film-1', twoFilms],
      ['start-voting-button', twoFilms],
      ['end-voting-button', voting],
      ['new-night-button', finished],
    ])('closes the dialog of %s over a newer night, even in the same phase', async (button, before) => {
      await openDialog(before, button);
      loadNight.mockResolvedValue({ ...before, id: 'n2' });

      await pullDown();

      expect(screen.queryByTestId('dialog')).toBeNull();
    });

    it('closes the dialog when the voting has started', async () => {
      await openDialog(twoFilms, 'remove-film-1');
      loadNight.mockResolvedValue(voting);

      await pullDown();

      expect(screen.queryByTestId('dialog')).toBeNull();
    });

    it('keeps the dialog open when only the films changed', async () => {
      await openDialog(twoFilms, 'start-voting-button');
      loadNight.mockResolvedValue({ ...twoFilms, films: [...twoFilms.films, { ...night.films[0], id: 's3', title: 'Avatar' }] });

      await pullDown();

      expect(screen.getByText('Avatar')).toBeTruthy();
      expect(screen.getByTestId('dialog')).toBeTruthy();
    });
  });

  it('opens the voting screen of this group (Story_018)', async () => {
    loadNight.mockResolvedValue({ ...night, phase: 'VOTING' });
    await render(<GroupScreen />);

    await fireEvent.press(await screen.findByTestId('vote-button'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/group/[id]/vote', params: { id: 'g1' } });
  });

  it('shows the winner, with nothing left to vote on or suggest (Story_019)', async () => {
    const heat = { ...night.films[0], yesVotes: 2 };
    useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
    loadNight.mockResolvedValue({ ...night, phase: 'FINISHED', winnerId: 's1', films: [heat, { ...heat, id: 's2', tmdbId: 2, title: 'Alien', yesVotes: 1 }] });
    await render(<GroupScreen />);

    expect(within(await screen.findByTestId('winner')).getByText('Heat')).toBeTruthy();
    expect(screen.queryByTestId('vote-button')).toBeNull();
    expect(screen.queryByTestId('suggest-film-button')).toBeNull();
  });

  describe('managing the group', () => {
    beforeEach(async () => {
      jest.mocked(router.replace).mockClear();
      useAuthStore.setState({ user: { id: 'u1', email: 'anna@example.test', name: 'Anna' } });
      await render(<GroupScreen />);
      expect(await screen.findByText('you')).toBeTruthy();
    });

    it.each([
      ['menu-leave', leaveGroup],
      ['menu-delete', deleteGroup],
    ])('goes to the groups after confirming %s', async (option, action) => {
      await fireEvent.press(screen.getByTestId('group-menu-button'));
      await fireEvent.press(await screen.findByTestId(option));
      expect(action).not.toHaveBeenCalled();

      await fireEvent.press(screen.getByTestId('dialog-confirm'));

      expect(action).toHaveBeenCalledWith('g1');
      expect(router.replace).toHaveBeenCalledWith('/');
    });

    it.each([
      ['make-owner-option', transferOwnership, 'Ben is now the owner'],
      ['remove-member-option', removeMember, 'Ben was removed'],
    ])('confirms %s, and keeps other dialogs usable while the group reloads (D-10)', async (option, action, message) => {
      await fireEvent.press(screen.getByTestId('member-u2'));
      await fireEvent.press(await screen.findByTestId(option));
      loadGroup.mockReturnValue(new Promise(() => {}));

      await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });
      expect(action).toHaveBeenCalledWith('g1', 'u2');
      expect(screen.getByText(message)).toBeTruthy();

      await fireEvent.press(screen.getByLabelText('Remove Heat'));
      await fireEvent.press(screen.getByTestId('dialog-cancel'));
      expect(screen.queryByTestId('dialog')).toBeNull();
    });
  });

  it('offers to try again when the group could not be loaded at all (R-38)', async () => {
    loadGroup.mockRejectedValueOnce(new Error('No connection.'));
    await render(<GroupScreen />);
    expect(await screen.findByText('No connection.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(await screen.findByText('Anna')).toBeTruthy();
  });
});

describe('Group page without a connection (Story_006, AC3)', () => {
  const owner = { id: 'u1', email: '', name: 'Anna' };
  const films = [night.films[0], { ...night.films[0], id: 's2', tmdbId: 2, title: 'Alien' }];
  const unvoted: MovieNight = { ...night, films };

  beforeEach(() => {
    jest.mocked(router.push).mockClear();
    useAuthStore.setState({ user: owner });
    loadGroup.mockReset().mockResolvedValue(group);
  });
  afterEach(() => {
    useAuthStore.setState({ user: null });
    useConnectivityStore.setState({ isOnline: true });
  });

  it.each<[string, MovieNight]>([
    ['suggest-film-button', unvoted],
    ['remove-film-1', unvoted],
    ['start-voting-button', unvoted],
    ['vote-button', { ...unvoted, phase: 'VOTING' }],
    ['end-voting-button', { ...unvoted, phase: 'VOTING' }],
    ['new-night-button', { ...unvoted, phase: 'FINISHED', winnerId: 's1' }],
    ['member-u2', unvoted],
  ])('%s says that it needs a connection', async (button, current) => {
    loadNight.mockReset().mockResolvedValue(current);
    await render(<GroupScreen />);
    await act(async () => useConnectivityStore.setState({ isOnline: false }));
    await fireEvent.press(screen.getByTestId(button));

    expect(within(screen.getByTestId('toast')).getByText("You're offline. Connect to the internet and try again.")).toBeTruthy();
    expect(screen.queryByTestId('dialog')).toBeNull();
    expect(screen.queryByTestId('bottom-sheet')).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
  });

  it.each(['menu-rename', 'menu-leave', 'menu-delete'])('%s says that it needs a connection', async (item) => {
    loadNight.mockReset().mockResolvedValue(night);
    await render(<GroupScreen />);
    await act(async () => useConnectivityStore.setState({ isOnline: false }));
    await fireEvent.press(screen.getByTestId('group-menu-button'));
    await fireEvent.press(screen.getByTestId(item));

    expect(screen.getByTestId('toast')).toBeTruthy();
    expect(screen.queryByTestId('dialog')).toBeNull();
    expect(screen.queryByTestId('bottom-sheet')).toBeNull();
  });
});

describe('Sharing the invite (Story_005)', () => {
  const share = jest.spyOn(Share, 'share');
  const message = 'Join "Roommates" on Movie Night with code ABC234';

  beforeEach(async () => {
    share.mockReset().mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    loadGroup.mockReset().mockResolvedValue(group);
    loadNight.mockReset().mockResolvedValue(night);
    useAuthStore.setState({ user: { id: 'u1', name: 'Anna', email: 'anna@example.test' } });
    await render(<GroupScreen />);
    await fireEvent.press(await screen.findByTestId('group-menu-button'));
    await fireEvent.press(screen.getByTestId('menu-invite'));
  });
  afterEach(() => useAuthStore.setState({ user: null }));

  it('shares only a text and keeps the sheet open (AC1, AC2)', async () => {
    await fireEvent.press(screen.getByTestId('share-button'));

    expect(share.mock.calls).toEqual([[{ message }]]);
    expect(screen.getByTestId('invite-code')).toHaveTextContent('ABC234');
  });

  it.each([
    ['the member cancels in a browser (AC2)', 'AbortError'],
    ['the browser is already sharing (R-86)', 'InvalidStateError'],
  ])('changes nothing when %s', async (_situation, name) => {
    share.mockRejectedValue(Object.assign(new Error('Not shared'), { name }));
    await fireEvent.press(screen.getByTestId('share-button'));

    expect(screen.getByTestId('invite-code')).toHaveTextContent('ABC234');
    expect(screen.queryByText('Invite code: ABC234')).toBeNull();
  });

  it('shows the code when sharing fails (AC3, AC5)', async () => {
    share.mockRejectedValue(new Error('Share is not supported in this browser'));
    await fireEvent.press(screen.getByTestId('share-button'));

    expect(await screen.findByText('Invite code: ABC234')).toBeOnTheScreen();
    expect(screen.queryByTestId('invite-code')).toBeNull();
  });

  it('shares the new code after making one (AC4)', async () => {
    jest.mocked(newInviteCode).mockResolvedValue('XYZ789');
    await fireEvent.press(screen.getByTestId('new-code-button'));
    await screen.findByText('XYZ789');
    await fireEvent.press(screen.getByTestId('share-button'));

    expect(share).toHaveBeenCalledWith({ message: message.replace('ABC234', 'XYZ789') });
  });

  it("doesn't share the old code while a new one is being made (R-85)", async () => {
    let finish = (_code: string) => {};
    jest.mocked(newInviteCode).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await fireEvent.press(screen.getByTestId('new-code-button'));
    await fireEvent.press(screen.getByTestId('share-button'));
    expect(share).not.toHaveBeenCalled();

    await act(async () => finish('XYZ789'));
    await fireEvent.press(screen.getByTestId('share-button'));
    expect(share).toHaveBeenCalledTimes(1);
  });
});

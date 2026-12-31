import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import VoteScreen from '../../app/(app)/group/[id]/vote';
import { router } from 'expo-router';
import { castVote, getMovieNight } from '../../src/services/movieNightService';
import { SwipeCard } from '../../src/components/SwipeCard';
import type { MovieNight, Suggestion } from '../../src/types/MovieNight';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/services/movieNightService', () => ({ castVote: jest.fn(), getMovieNight: jest.fn() }));
jest.mock('../../src/components/SwipeCard', () => ({
  // The gesture itself is tested with SwipeCard
  SwipeCard: jest.fn(({ children }) => children),
}));
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn() },
  useLocalSearchParams: () => ({ id: 'g1' }),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const cast = jest.mocked(castVote);
const load = jest.mocked(getMovieNight);

const film = (tmdbId: number, title: string, myVote: boolean | null = null): Suggestion => ({
  id: `s${tmdbId}`, tmdbId, title, year: 1995, posterPath: null, synopsis: `About ${title}`, suggestedBy: null, myVote, yesVotes: null,
});
const night = (films: Suggestion[], membersDone = 0): MovieNight => ({
  id: 'n1', phase: 'VOTING', winnerId: null, films, memberCount: 3, membersDone,
});
// Taps right after a new film appears are ignored, so the clock moves on before every normal tap
let now = 10_000;
const tap = (choice: 'yes' | 'no') => fireEvent.press(screen.getByTestId(`vote-${choice}-button`));
const yes = () => { now += 500; return tap('yes'); };
const no = () => { now += 500; return tap('no'); };

describe('Voting screen (Story_018)', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    jest.mocked(router.dismissTo).mockClear();
    cast.mockReset().mockResolvedValue();
    load.mockReset().mockResolvedValue(night([film(1, 'Heat'), film(2, 'Alien')]));
  });

  afterEach(() => { jest.restoreAllMocks(); });

  it('shows one film at a time and goes on after each vote, until you are done (AC1, AC3)', async () => {
    await render(<VoteScreen />);
    expect(await screen.findByText('Heat')).toBeTruthy();
    expect(screen.getByText('Film 1 of 2')).toBeTruthy();
    expect(screen.getByText('1995')).toBeTruthy();
    expect(screen.getByText('About Heat')).toBeTruthy();
    expect(screen.queryByText('Alien')).toBeNull();

    await yes();
    expect(cast).toHaveBeenLastCalledWith('s1', true);
    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.getByText('Film 2 of 2')).toBeTruthy();
    expect(screen.queryByText('Heat')).toBeNull();

    load.mockResolvedValue(night([film(1, 'Heat', true), film(2, 'Alien', false)], 2));
    await no();
    expect(cast).toHaveBeenLastCalledWith('s2', false);
    expect(screen.getByText("You're done.")).toBeTruthy();
    expect(screen.getByText('Done voting: 2 of 3 members')).toBeTruthy();
    expect(screen.queryByTestId('vote-yes-button')).toBeNull();

    await fireEvent.press(screen.getByTestId('back-to-group-button'));
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/group/[id]', params: { id: 'g1' } });
  });

  it('continues with the films that are left (AC2)', async () => {
    load.mockResolvedValue(night([film(1, 'Heat', false), film(2, 'Alien'), film(3, 'Jaws', true)]));
    await render(<VoteScreen />);

    expect(await screen.findByText('Alien')).toBeTruthy();
    expect(screen.getByText('Film 3 of 3')).toBeTruthy();
  });

  it('keeps the film and says why when a vote is not saved, and then works again (AC4)', async () => {
    cast.mockRejectedValueOnce(new Error('No connection.'));
    await render(<VoteScreen />);
    await screen.findByText('Heat');

    await yes();
    expect(screen.getByText('No connection.')).toBeTruthy();
    expect(screen.getByText('Heat')).toBeTruthy();

    // An ignored tap doesn't take the message away, a saved vote does (D-14)
    await tap('yes');
    expect(screen.getByText('No connection.')).toBeTruthy();
    await yes();
    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('keeps film 2 when its vote is not saved, also after the same vote on film 1', async () => {
    await render(<VoteScreen />);
    await screen.findByText('Heat');
    await yes();
    load.mockResolvedValue(night([film(1, 'Heat', true), film(2, 'Alien')]));
    cast.mockRejectedValueOnce(new Error('No connection.'));

    await yes();

    expect(screen.getByText('No connection.')).toBeTruthy();
    expect(screen.getByText('Alien')).toBeTruthy();
  });

  it('goes on without an error when only the answer got lost (R-47)', async () => {
    cast.mockRejectedValue(new Error('No connection.'));
    await render(<VoteScreen />);
    await screen.findByText('Heat');
    load.mockResolvedValue(night([film(1, 'Heat', true), film(2, 'Alien')]));

    await yes();

    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('says so when a different vote was saved earlier, for example on another device', async () => {
    cast.mockRejectedValue(new Error('You already voted on this film.'));
    await render(<VoteScreen />);
    await screen.findByText('Heat');
    load.mockResolvedValue(night([film(1, 'Heat', false), film(2, 'Alien')]));

    await yes();

    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.getByText('You already voted on this film.')).toBeTruthy();

    await tap('yes');
    expect(cast).toHaveBeenCalledTimes(1);
  });

  it('ignores the second tap of a double tap when saving was faster (R-48)', async () => {
    await render(<VoteScreen />);
    await screen.findByText('Heat');

    await yes();
    expect(screen.getByText('Alien')).toBeTruthy();
    now += 499;
    await tap('yes');
    expect(cast).toHaveBeenCalledTimes(1);

    now += 1;
    await tap('yes');
    expect(cast).toHaveBeenLastCalledWith('s2', true);
  });

  it("starts fresh for every film: a poster that can't be loaded doesn't hide the next one (R-51)", async () => {
    load.mockResolvedValue(night([
      { ...film(1, 'Heat'), posterPath: '/heat.jpg' },
      { ...film(2, 'Alien'), posterPath: '/alien.jpg' },
    ]));
    await render(<VoteScreen />);
    await screen.findByText('Heat');
    await fireEvent(screen.getByTestId('poster', { includeHiddenElements: true }), 'error');
    expect(screen.getByTestId('poster-placeholder')).toBeTruthy();

    await yes();

    expect(screen.getByTestId('poster', { includeHiddenElements: true }).props.source.uri).toContain('/alien.jpg');
  });

  it('saves one vote at a time, also with quick taps', async () => {
    let finish = () => {};
    cast.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    await render(<VoteScreen />);
    await screen.findByText('Heat');

    // The block body doesn't return the promise, so the test doesn't wait for the slow answer
    await act(async () => { screen.getByTestId('vote-yes-button').props.onClick(); });
    await no();
    expect(cast).toHaveBeenCalledTimes(1);

    await act(async () => { finish(); });
    expect(screen.getByText('Alien')).toBeTruthy();
    expect(cast).toHaveBeenCalledTimes(1);
  });

  it('stays done when loading the progress fails, with a way to try again', async () => {
    load.mockResolvedValueOnce(night([film(1, 'Heat')]));
    await render(<VoteScreen />);
    await screen.findByText('Heat');
    load.mockRejectedValueOnce(new Error('No connection.')).mockResolvedValue(night([film(1, 'Heat', true)], 1));

    await yes();
    expect(screen.getByText("You're done.")).toBeTruthy();
    expect(screen.queryByText(/^Done voting/)).toBeNull();

    await fireEvent.press(screen.getByTestId('retry-button'));
    expect(screen.getByText('Done voting: 1 of 3 members')).toBeTruthy();
  });

  it('lets a screen reader read the film as one item, and the next one by itself (AC6)', async () => {
    await render(<VoteScreen />);
    await screen.findByText('Heat');

    const { accessible, accessibilityLiveRegion } = screen.getByTestId('voting-film').props;
    expect({ accessible, accessibilityLiveRegion }).toEqual({ accessible: true, accessibilityLiveRegion: 'polite' });
    expect(screen.getByRole('button', { name: 'Yes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'No' })).toBeTruthy();
  });

  it('lets a screen reader read by itself that you are done (R-49)', async () => {
    load.mockResolvedValue(night([film(1, 'Heat')]));
    await render(<VoteScreen />);
    await screen.findByText('Heat');

    await yes();

    const done = screen.getByTestId('voting-done');
    expect(done.props.accessibilityLiveRegion).toBe('polite');
    expect(within(done).getByText("You're done.")).toBeTruthy();
  });

  it('shows a film without a year or description', async () => {
    load.mockResolvedValue(night([{ ...film(1, 'Heat'), year: null, synopsis: null }]));
    await render(<VoteScreen />);

    expect(await screen.findByText('No description available.')).toBeTruthy();
    expect(screen.queryByText('null')).toBeNull();
  });

  it('offers no voting before it has started', async () => {
    load.mockResolvedValue({ ...night([film(1, 'Heat')]), phase: 'SUGGESTING' });
    await render(<VoteScreen />);

    expect(await screen.findByText('There is no voting right now.')).toBeTruthy();
    expect(screen.queryByTestId('vote-yes-button')).toBeNull();
  });

  // The clock stands still here: a quick swipe on a new film counts, unlike a quick tap (R-61)
  describe('swiping (Story_022)', () => {
    const swipeCard = () => jest.mocked(SwipeCard).mock.lastCall![0];
    const swipe = async (isRight: boolean) => {
      let hasEffect: boolean | undefined;
      await act(async () => { hasEffect = await swipeCard().onSwipe(isRight); });
      return hasEffect;
    };

    it('saves yes and no in the same way as the buttons (AC1)', async () => {
      await render(<VoteScreen />);
      await screen.findByText('Heat');
      expect(swipeCard().cardId).toBe('s1');

      expect(await swipe(true)).toBe(true);
      expect(cast).toHaveBeenLastCalledWith('s1', true);
      expect(swipeCard().cardId).toBe('s2');

      await swipe(false);
      expect(cast).toHaveBeenLastCalledWith('s2', false);
      expect(screen.getByText("You're done.")).toBeTruthy();
    });

    it('says why a vote is not saved, and lets the card come back (AC5)', async () => {
      cast.mockRejectedValue(new Error('No connection.'));
      await render(<VoteScreen />);
      await screen.findByText('Heat');

      expect(await swipe(true)).toBe(false);

      expect(screen.getByText('No connection.')).toBeTruthy();
      expect(screen.getByText('Heat')).toBeTruthy();
    });

    it('is off while a vote is being saved', async () => {
      let finish = () => {};
      cast.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
      await render(<VoteScreen />);
      await screen.findByText('Heat');
      expect(swipeCard().isDisabled).toBe(false);

      // The block body doesn't return the promise, so the test doesn't wait for the slow answer
      await act(async () => { screen.getByTestId('vote-no-button').props.onClick(); });
      expect(swipeCard().isDisabled).toBe(true);

      await act(async () => { finish(); });
      expect(swipeCard().isDisabled).toBe(false);
    });
  });

  describe('when everyone has voted (Story_019)', () => {
    const finished: MovieNight = {
      ...night([{ ...film(2, 'Alien', true), yesVotes: 2 }, { ...film(1, 'Heat', false), yesVotes: 1 }], 3),
      phase: 'FINISHED',
      winnerId: 's2',
    };

    it('shows the winner right after the last missing vote (AC1)', async () => {
      load.mockResolvedValueOnce(night([film(1, 'Heat', false), film(2, 'Alien')]));
      await render(<VoteScreen />);
      await screen.findByText('Alien');
      load.mockResolvedValue(finished);

      await yes();

      expect(within(screen.getByTestId('winner')).getByText('Alien')).toBeTruthy();
      expect(screen.queryByText("You're done.")).toBeNull();
      expect(screen.queryByTestId('vote-yes-button')).toBeNull();
      await fireEvent.press(screen.getByTestId('back-to-group-button'));
      expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/group/[id]', params: { id: 'g1' } });
    });

    it('says that a vote came too late, and shows the winner (AC5)', async () => {
      await render(<VoteScreen />);
      await screen.findByText('Heat');
      cast.mockRejectedValue(new Error('The voting has ended.'));
      load.mockResolvedValue({ ...finished, films: finished.films.map((item) => ({ ...item, myVote: null })) });

      await yes();

      expect(screen.getByText('The voting has ended.')).toBeTruthy();
      expect(screen.getByTestId('winner')).toBeTruthy();
      expect(screen.queryByTestId('vote-yes-button')).toBeNull();
    });
  });

  it('shows loading first, and an error with a way to try again', async () => {
    load.mockRejectedValueOnce(new Error('You are not a member of this group.'));
    await render(<VoteScreen />);
    expect(await screen.findByText('You are not a member of this group.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(await screen.findByText('Heat')).toBeTruthy();
  });
});

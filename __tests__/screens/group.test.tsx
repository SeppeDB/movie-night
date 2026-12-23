import { act, fireEvent, render, screen } from '@testing-library/react-native';
import GroupScreen from '../../app/(app)/group/[id]';
import { getGroup } from '../../src/services/groupService';
import { getMovieNight } from '../../src/services/movieNightService';
import type { GroupDetails } from '../../src/types/Group';
import type { MovieNight } from '../../src/types/MovieNight';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/services/groupService', () => ({ getGroup: jest.fn() }));
jest.mock('../../src/services/movieNightService', () => ({ getMovieNight: jest.fn() }));
jest.mock('expo-router', () => ({
  router: {},
  useLocalSearchParams: () => ({ id: 'g1' }),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const loadGroup = jest.mocked(getGroup);
const loadNight = jest.mocked(getMovieNight);

const group: GroupDetails = {
  id: 'g1',
  name: 'Roommates',
  inviteCode: 'ABC234',
  ownerId: 'u1',
  memberCount: 1,
  members: [{ id: 'u1', name: 'Anna', joinedAt: '2026-01-01' }],
};
const night: MovieNight = {
  id: 'n1',
  phase: 'SUGGESTING',
  films: [{ id: 's1', tmdbId: 1, title: 'Heat', year: 1995, posterPath: null, synopsis: null, suggestedBy: null }],
};
const pullDown = () =>
  act(async () => { await screen.getByTestId('screen-scroll').props.refreshControl.props.onRefresh(); });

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

  it('offers to try again when the group could not be loaded at all (R-38)', async () => {
    loadGroup.mockRejectedValueOnce(new Error('No connection.'));
    await render(<GroupScreen />);
    expect(await screen.findByText('No connection.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(await screen.findByText('Anna')).toBeTruthy();
  });
});

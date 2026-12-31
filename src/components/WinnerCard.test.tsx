import { render, screen } from '@testing-library/react-native';
import { WinnerCard } from './WinnerCard';
import type { MovieNight, Suggestion } from '../types/MovieNight';

jest.mock('../services/api', () => ({ supabase: {} }));

const film = (tmdbId: number, title: string, yesVotes: number, year: number | null = 1995): Suggestion => ({
  id: `s${tmdbId}`, tmdbId, title, year, posterPath: null, synopsis: null, suggestedBy: null, myVote: true, yesVotes,
});
const finished = (winnerId: string | null, films: Suggestion[]): MovieNight => ({
  id: 'n1', phase: 'FINISHED', winnerId, films, memberCount: 3, membersDone: 3,
});
const TIE = 'It was a tie, so one film was picked at random.';

describe('WinnerCard (Story_019)', () => {
  it('shows the winning film with its yes votes (AC1, AC2)', async () => {
    await render(<WinnerCard night={finished('s2', [film(2, 'Alien', 3), film(1, 'Heat', 1), film(3, 'Jaws', 1)])} />);

    expect(screen.getByText('Winner')).toBeTruthy();
    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.getByText('1995 · 3 yes votes')).toBeTruthy();
    expect(screen.queryByText('Heat')).toBeNull();
    expect(screen.queryByText(TIE)).toBeNull();
  });

  it('says that a tie was decided at random (AC3)', async () => {
    await render(<WinnerCard night={finished('s2', [film(2, 'Alien', 2), film(1, 'Heat', 2), film(3, 'Jaws', 0)])} />);

    expect(screen.getByText('Alien')).toBeTruthy();
    expect(screen.getByText(TIE)).toBeTruthy();
  });

  it('says that there is no winner when nobody said yes, which is not a tie (AC4)', async () => {
    await render(<WinnerCard night={finished(null, [film(1, 'Heat', 0), film(2, 'Alien', 0)])} />);

    expect(screen.getByText('No winner.')).toBeTruthy();
    expect(screen.getByText('Nobody said yes to any of the films.')).toBeTruthy();
    expect(screen.queryByText(TIE)).toBeNull();
    expect(screen.queryByText('Winner')).toBeNull();
  });

  it("shows the winner's own poster in the large size (R-54)", async () => {
    const heat = { ...film(1, 'Heat', 1), posterPath: '/heat.jpg' };
    const alien = { ...film(2, 'Alien', 3), posterPath: '/alien.jpg' };
    await render(<WinnerCard night={finished('s2', [alien, heat])} />);

    expect(screen.getByTestId('poster', { includeHiddenElements: true }).props.source.uri).toContain('/w500/alien.jpg');
  });

  it('shows a winner without a year', async () => {
    await render(<WinnerCard night={finished('s1', [film(1, 'Heat', 1, null)])} />);

    expect(screen.getByText('1 yes vote')).toBeTruthy();
  });

  it.each(['s1', null])('is read out by itself as one item (winner: %s)', async (winnerId) => {
    await render(<WinnerCard night={finished(winnerId, [film(1, 'Heat', 1)])} />);

    const { accessible, accessibilityLiveRegion } = screen.getByTestId('winner').props;
    expect({ accessible, accessibilityLiveRegion }).toEqual({ accessible: true, accessibilityLiveRegion: 'polite' });
  });
});

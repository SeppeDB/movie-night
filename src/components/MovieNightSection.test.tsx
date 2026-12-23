import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MovieNightSection } from './MovieNightSection';
import type { MovieNight, Suggestion } from '../types/MovieNight';

jest.mock('../services/api', () => ({ supabase: {} }));

const film = (tmdbId: number, title: string, suggestedBy: Suggestion['suggestedBy']): Suggestion => ({
  id: `s${tmdbId}`, tmdbId, title, year: 1995, posterPath: null, synopsis: null, suggestedBy,
});
const open: MovieNight = { id: 'n1', phase: 'SUGGESTING', films: [] };

const show = (props: Partial<ComponentProps<typeof MovieNightSection>>) =>
  render(
    <MovieNightSection night={open} error="" currentUserId="me" onRetry={jest.fn()} onSuggest={jest.fn()} {...props} />
  );

describe('MovieNightSection (Story_016)', () => {
  it('invites to suggest a film when there are none yet (AC1)', async () => {
    const onSuggest = jest.fn();
    await show({ onSuggest });
    expect(screen.getByText('No films yet.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('suggest-film-button'));

    expect(onSuggest).toHaveBeenCalled();
  });

  it('lists the films with who suggested them (AC2)', async () => {
    await show({
      night: {
        ...open,
        films: [
          film(1, 'Heat', { id: 'me', name: 'Seppe' }),
          film(2, 'Alien', { id: 'u2', name: 'Anna' }),
          film(3, 'Jaws', null),
        ],
      },
    });

    expect(screen.getByText('3 films')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by you')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by Anna')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by a former member')).toBeTruthy();
  });

  it('offers no suggesting once the night is closed for films', async () => {
    await show({ night: { ...open, phase: 'VOTING', films: [film(1, 'Heat', null)] } });

    expect(screen.queryByTestId('suggest-film-button')).toBeNull();
  });

  it('keeps showing the films when a later refresh fails (R-38)', async () => {
    await show({ night: { ...open, films: [film(1, 'Heat', null)] }, error: 'No connection.' });

    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.queryByTestId('retry-button')).toBeNull();
  });

  it('shows loading first, and an error with a way to try again', async () => {
    const { rerender } = await show({ night: null });
    expect(screen.getByTestId('loading-state')).toBeTruthy();

    const onRetry = jest.fn();
    await rerender(<MovieNightSection night={null} error="No connection." onRetry={onRetry} onSuggest={jest.fn()} />);
    expect(screen.getByText('No connection.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(onRetry).toHaveBeenCalled();
  });
});

import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FilmSourceNotice } from './FilmSourceNotice';

describe('FilmSourceNotice (Story_015, AC6)', () => {
  it('shows the logo and the notice of TMDB, and opens its website', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<FilmSourceNotice />);

    expect(screen.getByTestId('tmdb-logo')).toBeTruthy();
    expect(screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('film-source-notice'));
    expect(openURL).toHaveBeenCalledWith('https://www.themoviedb.org');
  });
});

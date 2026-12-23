import { render, screen } from '@testing-library/react-native';
import ProfileScreen from '../../app/(app)/(tabs)/profile';

jest.mock('../../src/services/api', () => ({ supabase: {} }));

describe('Profile tab', () => {
  it('names TMDB as the source of the film data (Story_015, AC6)', async () => {
    await render(<ProfileScreen />);

    expect(screen.getByTestId('tmdb-logo')).toBeTruthy();
    expect(screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.')).toBeTruthy();
  });
});

import { render, screen } from '@testing-library/react-native';
import SettingsScreen from '../../app/(app)/(tabs)/settings';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

jest.mock('../../src/components/NotificationSetting', () => {
  const { Text } = jest.requireActual('react-native');
  return { NotificationSetting: () => <Text>Switch for notifications</Text> };
});

describe('Settings tab', () => {
  it('shows the profile, the switch for notifications and logging out (Story_030, AC1)', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByTestId('name-input')).toBeTruthy();
    expect(screen.getByText('Switch for notifications')).toBeTruthy();
    expect(screen.getByTestId('logout-button')).toBeTruthy();
  });

  it('names TMDB as the source of the film data (Story_015, AC6)', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByTestId('tmdb-logo')).toBeTruthy();
    expect(screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.')).toBeTruthy();
  });
});

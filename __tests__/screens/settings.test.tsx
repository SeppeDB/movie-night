import { act, fireEvent, render, screen } from '@testing-library/react-native';
import SettingsScreen from '../../app/(app)/(tabs)/settings';
import { useAuthStore } from '../../src/state/useAuthStore';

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

  it('does not log out while the name is being saved (R-79)', async () => {
    let finishSaving: () => void = () => {};
    const logout = jest.fn().mockResolvedValue(undefined);
    const updateName = () => new Promise<void>((resolve) => { finishSaving = resolve; });
    useAuthStore.setState({ user: { id: 'u1', email: '', name: 'Anna' }, logout, updateName });
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByTestId('name-input'), 'Bob');
    // Not returned: pressing would wait until the name is saved
    await act(async () => { screen.getByTestId('save-name-button').props.onClick(); });
    await fireEvent.press(screen.getByTestId('logout-button'));
    expect(logout).not.toHaveBeenCalled();

    await act(async () => finishSaving());
    await fireEvent.press(screen.getByTestId('logout-button'));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});

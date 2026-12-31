import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '../../app/login';
import { supabase } from '../../src/services/api';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useConnectivityStore } from '../../src/state/useConnectivityStore';

jest.mock('../../src/services/api', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    },
  },
}));

describe('Login screen (Story_001)', () => {
  it('renders the login form natively', async () => {
    await render(<LoginScreen />);

    expect(screen.getByText('Movie')).toBeTruthy();
    expect(screen.getByTestId('email-input')).toBeTruthy();
    expect(screen.getByTestId('password-input')).toBeTruthy();
    expect(screen.getByTestId('login-button')).toBeTruthy();
  });

  afterEach(async () => {
    // Closes the page first; otherwise it still reacts to these changes
    await cleanup();
    useConnectivityStore.setState({ isOnline: true });
    useAuthStore.setState({ isLoading: false });
  });

  it('says that the phone is offline (Story_006, AC1, AC3)', async () => {
    useConnectivityStore.setState({ isOnline: false });
    await render(<LoginScreen />);
    expect(screen.getByTestId('offline-banner')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('email-input'), 'demo@movienight.app');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'secret');
    await fireEvent.press(screen.getByTestId('login-button'));
    expect(screen.getByText("You're offline. Connect to the internet and try again.")).toBeTruthy();
  });

  it('switches to sign-up and back', async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByTestId('toggle-mode'));
    expect(screen.getByTestId('name-input')).toBeTruthy();
    expect(screen.getByText('Create account')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('toggle-mode'));
    expect(screen.queryByTestId('name-input')).toBeNull();
  });

  it('asks to fill in all fields before logging in', async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByTestId('login-button'));
    expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
  });

  it('logs in when Enter is pressed in the password field (D-3)', async () => {
    const signIn = jest.mocked(supabase.auth.signInWithPassword);
    signIn.mockRejectedValue(new Error('Invalid login credentials'));
    await render(<LoginScreen />);

    await fireEvent.changeText(screen.getByTestId('email-input'), 'tester@example.test');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'made-up');
    await fireEvent(screen.getByTestId('password-input'), 'submitEditing');

    expect(signIn).toHaveBeenCalledWith({ email: 'tester@example.test', password: 'made-up' });
    expect(screen.getByText('Invalid login credentials')).toBeTruthy();
  });

  it('ignores Enter while a login is still running (D-3)', async () => {
    const signIn = jest.mocked(supabase.auth.signInWithPassword);
    signIn.mockClear();
    useAuthStore.setState({ isLoading: true });
    await render(<LoginScreen />);

    await fireEvent.changeText(screen.getByTestId('email-input'), 'tester@example.test');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'made-up');
    await fireEvent(screen.getByTestId('password-input'), 'submitEditing');

    expect(signIn).not.toHaveBeenCalled();
  });
});

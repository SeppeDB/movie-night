import { fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '../../app/login';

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
});

import { render } from '@testing-library/react-native';
import AppLayout from '../../app/(app)/_layout';
import { usePushRegistration } from '../../src/hooks/usePushRegistration';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/hooks/usePushRegistration', () => ({ usePushRegistration: jest.fn() }));
jest.mock('expo-router', () => ({ Redirect: () => null, Stack: () => null }));

describe('Layout for logged-in users', () => {
  it('registers the phone for notifications (Story_023)', async () => {
    await render(<AppLayout />);

    expect(usePushRegistration).toHaveBeenCalled();
  });
});

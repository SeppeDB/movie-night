import { render } from '@testing-library/react-native';
import RootLayout from '../../app/_layout';
import { usePushRegistration } from '../../src/hooks/usePushRegistration';
import { useAuthStore } from '../../src/state/useAuthStore';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/hooks/usePushRegistration', () => ({ usePushRegistration: jest.fn() }));
jest.mock('../../src/components/GrainOverlay', () => ({ GrainOverlay: () => null }));
jest.mock('expo-router', () => ({ Slot: () => null }));
jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

describe('Root layout', () => {
  it('keeps the phone registered, also on the login screen (Story_023, Story_025)', async () => {
    useAuthStore.setState({ init: () => () => {} });
    await render(<RootLayout />);

    expect(usePushRegistration).toHaveBeenCalled();
  });
});

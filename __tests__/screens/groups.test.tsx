import type { ComponentProps } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import GroupsScreen from '../../app/(app)/(tabs)/index';
import type { BottomSheet } from '../../src/components/BottomSheet';
import { createGroup, getMyGroups } from '../../src/services/groupService';
import { ConnectionError } from '../../src/services/errors';
import { useConnectivityStore } from '../../src/state/useConnectivityStore';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/services/groupService', () => ({
  getMyGroups: jest.fn().mockResolvedValue([]),
  createGroup: jest.fn(),
  joinGroup: jest.fn(),
}));

// What the screen does when it loses focus
let mockLeavePage: () => void = () => {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => () => void) =>
    jest.requireActual('react').useEffect(() => {
      const leave = effect();
      const leaveOthers = mockLeavePage;
      mockLeavePage = () => { leave(); leaveOthers(); };
      return leave;
    }, [effect]),
}));

// Keeps the sheet's content on screen after closing, as during the real closing animation
jest.mock('../../src/components/BottomSheet', () => {
  const { Pressable, Text, View } = jest.requireActual('react-native');
  return {
    BottomSheet: ({ visible, onClose, title, children }: ComponentProps<typeof BottomSheet>) => (
      <View testID={visible ? 'sheet-open' : 'sheet-closing'}>
        <Pressable testID="close-sheet" onPress={onClose} />
        <Text>{title}</Text>
        {children}
      </View>
    ),
  };
});

describe('Groups screen: "+" sheet', () => {
  it('keeps showing the choices while the sheet closes (D-4)', async () => {
    await render(<GroupsScreen />);
    await fireEvent.press(screen.getByTestId('fab'));
    expect(screen.getByTestId('sheet-open')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('close-sheet'));

    expect(screen.getByTestId('sheet-closing')).toBeTruthy();
    expect(screen.getByTestId('start-group-option')).toBeTruthy();
    expect(screen.queryByTestId('group-input')).toBeNull();
  });

  it('keeps the "Start a group" form while closing after creating a group (D-4)', async () => {
    jest.mocked(createGroup).mockResolvedValue({ id: 'g1', name: 'Roommates', inviteCode: 'ABC234', memberCount: 1 });
    await render(<GroupsScreen />);
    await fireEvent.press(screen.getByTestId('fab'));
    await fireEvent.press(screen.getByTestId('start-group-option'));
    await fireEvent.changeText(screen.getByTestId('group-input'), 'Roommates');
    await fireEvent.press(screen.getByTestId('group-submit-button'));

    expect(screen.getByTestId('sheet-closing')).toBeTruthy();
    expect(screen.getByText('Start a group')).toBeTruthy();
    expect(screen.queryByText('Join with a code')).toBeNull();
  });

  it('closes when another page opens, as after tapping a notification (R-68)', async () => {
    await render(<GroupsScreen />);
    await fireEvent.press(screen.getByTestId('fab'));
    expect(screen.getByTestId('sheet-open')).toBeTruthy();

    await act(async () => mockLeavePage());

    expect(screen.getByTestId('sheet-closing')).toBeTruthy();
  });

  it('starts with an empty form when opened again', async () => {
    await render(<GroupsScreen />);
    await fireEvent.press(screen.getByTestId('fab'));
    await fireEvent.press(screen.getByTestId('join-group-option'));
    await fireEvent.changeText(screen.getByTestId('group-input'), 'ABC');
    await fireEvent.press(screen.getByTestId('close-sheet'));

    await fireEvent.press(screen.getByTestId('fab'));
    expect(screen.getByTestId('start-group-option')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('join-group-option'));
    expect(screen.getByTestId('group-input').props.value).toBe('');
  });
});

describe('Groups screen without a connection', () => {
  afterEach(async () => {
    // Closes the page first; otherwise it still reacts to these changes
    await cleanup();
    useConnectivityStore.setState({ isOnline: true });
  });

  it('says that "+" needs a connection, and opens no sheet (Story_006, AC3)', async () => {
    useConnectivityStore.setState({ isOnline: false });
    await render(<GroupsScreen />);
    await fireEvent.press(screen.getByTestId('fab'));

    expect(screen.getByText("You're offline. Connect to the internet and try again.")).toBeTruthy();
    expect(screen.queryByTestId('sheet-open')).toBeNull();
  });

  it('keeps the groups when loading again fails, and loads them with "Try again" (Story_007)', async () => {
    const group = { id: 'g1', name: 'Roommates', inviteCode: 'ABC234', memberCount: 2 };
    jest.mocked(getMyGroups).mockRejectedValueOnce(new ConnectionError('Check your connection')).mockResolvedValueOnce([group]);
    await render(<GroupsScreen />);
    expect(screen.getByText('Check your connection')).toBeTruthy();
    expect(screen.queryByText('No groups yet.')).toBeNull();

    await fireEvent.press(screen.getByTestId('retry-button'));
    expect(screen.getByText('Roommates')).toBeTruthy();
    expect(screen.queryByText('Check your connection')).toBeNull();
  });
});

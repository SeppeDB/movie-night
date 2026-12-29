import type { ComponentProps } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import GroupsScreen from '../../app/(app)/(tabs)/index';
import type { BottomSheet } from '../../src/components/BottomSheet';
import { createGroup } from '../../src/services/groupService';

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
      mockLeavePage = effect();
      return mockLeavePage;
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

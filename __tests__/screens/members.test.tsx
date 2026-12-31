import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react-native';
import MembersScreen from '../../app/(app)/group/[id]/members';
import { getGroup, removeMember, transferOwnership } from '../../src/services/groupService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useConnectivityStore } from '../../src/state/useConnectivityStore';
import type { GroupDetails } from '../../src/types/Group';

jest.mock('../../src/services/api', () => ({ supabase: {} }));
jest.mock('../../src/services/groupService', () => ({
  getGroup: jest.fn(),
  transferOwnership: jest.fn(),
  removeMember: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'g1' }),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));

const loadGroup = jest.mocked(getGroup);
const group: GroupDetails = {
  id: 'g1',
  name: 'Roommates',
  inviteCode: 'ABC234',
  ownerId: 'u1',
  memberCount: 3,
  members: [
    { id: 'u1', name: 'Anna', joinedAt: '2026-01-01' },
    { id: 'u2', name: 'Ben', joinedAt: '2026-01-02' },
    { id: 'u3', name: 'Cleo', joinedAt: '2026-01-03' },
  ],
};
const logInAs = (id: string) => useAuthStore.setState({ user: { id, name: '', email: '' } });

describe('Members page (REF-002)', () => {
  beforeEach(() => {
    loadGroup.mockReset().mockResolvedValue(group);
    jest.mocked(transferOwnership).mockReset().mockResolvedValue();
    jest.mocked(removeMember).mockReset().mockResolvedValue();
    logInAs('u1');
  });
  afterEach(async () => {
    // Closes the page first; otherwise it still reacts to these changes
    await cleanup();
    useAuthStore.setState({ user: null });
    useConnectivityStore.setState({ isOnline: true });
  });

  it('shows who the owner is and which member you are', async () => {
    await render(<MembersScreen />);

    const owner = within(await screen.findByTestId('member-u1'));
    expect(owner.getByLabelText('Owner')).toBeTruthy();
    expect(owner.getByText('you')).toBeTruthy();
    expect(within(screen.getByTestId('member-u2')).queryByLabelText('Owner')).toBeNull();
  });

  it('lets only the owner manage, and only other members', async () => {
    const view = await render(<MembersScreen />);
    expect(await screen.findByRole('button', { name: /Ben/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Anna/ })).toBeNull();
    await view.unmount();

    logInAs('u2');
    await render(<MembersScreen />);
    expect(await screen.findByText('Cleo')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Anna|Ben|Cleo/ })).toBeNull();
  });

  it.each([
    ['make-owner-option', 'Make Ben the owner?', transferOwnership, 'Ben is now the owner'],
    ['remove-member-option', 'Remove Ben?', removeMember, 'Ben was removed'],
  ])('confirms %s, and stays usable while the group reloads (D-10)', async (option, title, action, message) => {
    await render(<MembersScreen />);
    await fireEvent.press(await screen.findByTestId('member-u2'));
    await fireEvent.press(screen.getByTestId(option));
    expect(screen.getByText(title)).toBeTruthy();
    expect(action).not.toHaveBeenCalled();
    loadGroup.mockReturnValue(new Promise(() => {}));

    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    expect(action).toHaveBeenCalledWith('g1', 'u2');
    expect(screen.getByText(message)).toBeTruthy();
    expect(loadGroup).toHaveBeenCalledTimes(2);

    await fireEvent.press(screen.getByTestId('member-u3'));
    await fireEvent.press(screen.getByTestId('remove-member-option'));
    await fireEvent.press(screen.getByTestId('dialog-cancel'));
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('keeps the dialog open while busy, also after Cancel (R-42, R-91)', async () => {
    let finish = () => {};
    jest.mocked(removeMember).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await render(<MembersScreen />);
    await fireEvent.press(await screen.findByTestId('member-u2'));
    await fireEvent.press(screen.getByTestId('remove-member-option'));
    await act(async () => { screen.getByTestId('dialog-confirm').props.onClick(); });

    await fireEvent.press(screen.getByTestId('dialog-cancel'));
    expect(screen.getByTestId('dialog')).toBeTruthy();

    await act(async () => finish());
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('closes the dialog, shows the reason and loads the members again when it fails (R-92)', async () => {
    jest.mocked(removeMember).mockRejectedValue(new Error('Only the owner can do this.'));
    await render(<MembersScreen />);
    await fireEvent.press(await screen.findByTestId('member-u2'));
    loadGroup.mockResolvedValue({ ...group, memberCount: 2, members: [group.members[0], group.members[2]] });
    await fireEvent.press(screen.getByTestId('remove-member-option'));
    await fireEvent.press(screen.getByTestId('dialog-confirm'));

    expect(screen.getByText('Only the owner can do this.')).toBeTruthy();
    expect(screen.queryByTestId('member-u2')).toBeNull();
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('says that managing needs a connection (Story_006, AC3)', async () => {
    await render(<MembersScreen />);
    await screen.findByTestId('member-u2');
    await act(async () => useConnectivityStore.setState({ isOnline: false }));
    await fireEvent.press(screen.getByTestId('member-u2'));

    expect(screen.getByTestId('toast')).toBeTruthy();
    expect(screen.queryByTestId('bottom-sheet')).toBeNull();
  });

  it('offers to try again when the members could not be loaded', async () => {
    loadGroup.mockRejectedValueOnce(new Error('Something went wrong.'));
    await render(<MembersScreen />);
    await fireEvent.press(await screen.findByTestId('retry-button'));

    expect(await screen.findByText('Ben')).toBeTruthy();
  });
});

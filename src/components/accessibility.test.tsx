import { render, screen } from '@testing-library/react-native';
import { BottomSheet } from './BottomSheet';
import { Dialog } from './Dialog';
import { ErrorState } from './ErrorState';
import { FilmPoster } from './FilmPoster';
import { LoadingState } from './LoadingState';
import { PosterTitle } from './PosterTitle';
import { SheetOption } from './SheetOption';
import { StyledButton } from './StyledButton';
import { TabButton } from './TabButton';
import { Avatar } from './primitives/Avatar';
import { Icon } from './primitives/Icon';
import { InputField } from './primitives/InputField';
import { Menu } from './primitives/Menu';
import { Text } from './primitives/Text';

jest.mock('../services/api', () => ({ supabase: {} }));

const doNothing = () => {};

describe('Labels, roles and states for screen readers (Story_029)', () => {
  it('keeps the name of a button while it is busy', async () => {
    await render(<StyledButton label="Save" onPress={doNothing} isLoading />);

    expect(screen.getByRole('button', { name: 'Save', busy: true, disabled: true })).toBeTruthy();
  });

  it.each([true, false])('says whether a tab is selected (%s)', async (isFocused) => {
    await render(<TabButton icon="people-outline" activeIcon="people" label="Groups" isFocused={isFocused} />);

    expect(screen.getByRole('tab', { name: /Groups/, selected: isFocused })).toBeTruthy();
  });

  it('skips a poster, because the title is next to it (D-21)', async () => {
    await render(<FilmPoster posterPath="/heat.jpg" />);

    expect(screen.getByTestId('poster', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('poster')).toBeNull();
  });

  it('reads the lines of a title as one heading', async () => {
    await render(<PosterTitle lines={['Your', 'groups']} />);

    expect(screen.getByRole('header', { name: 'Your groups' })).toBeTruthy();
  });

  it('gives a sheet, a dialog and a menu a named way to close', async () => {
    await render(
      <>
        <BottomSheet visible onClose={doNothing} title="Invite friends"><></></BottomSheet>
        <Dialog visible title="Leave?" confirmLabel="Leave" onConfirm={doNothing} onCancel={doNothing} />
        <Menu visible items={[{ label: 'Rename group', onPress: doNothing }]} onClose={doNothing} />
      </>
    );

    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Rename group' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Invite friends' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Leave?' })).toBeTruthy();
  });

  it('names the spinner of a loading screen', async () => {
    await render(<LoadingState />);

    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeTruthy();
  });

  it('reads errors by itself', async () => {
    await render(
      <>
        <InputField label="Name" value="" onChangeText={doNothing} error="Your name cannot be empty." />
        <ErrorState message="Could not load your groups." />
      </>
    );

    ['Your name cannot be empty.', 'Could not load your groups.'].forEach((error) => {
      expect(screen.getByText(error).parent?.props).toMatchObject({
        accessibilityRole: 'alert',
        accessibilityLiveRegion: 'polite',
      });
    });
  });

  it('skips icons and initials', async () => {
    await render(
      <>
        <Icon name="add" />
        <Avatar name="Anna" />
        <SheetOption icon={<Text>crown</Text>} title="Make owner" onPress={doNothing} />
      </>
    );

    expect(screen.queryByText('A')).toBeNull();
    expect(screen.getAllByText(/./).map((text) => text.props.children)).toEqual(['Make owner']);
  });
});

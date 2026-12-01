import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { List } from './List';
import { ListRow } from './ListRow';

describe('List and ListRow (REF-001)', () => {
  it('shows title, subtitle, leading, accessory and trailing content', async () => {
    await render(
      <List>
        <ListRow
          title="Roommates"
          subtitle="2 members"
          leading={<Text>avatar</Text>}
          titleAccessory={<Text>crown</Text>}
          trailing={<Text>chevron</Text>}
        />
      </List>
    );

    for (const text of ['Roommates', '2 members', 'avatar', 'crown', 'chevron']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it('is a tappable button when it has an action', async () => {
    const onPress = jest.fn();
    await render(<ListRow title="Roommates" onPress={onPress} testID="row" />);

    expect(screen.getByRole('button')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('row'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is plain content without an action', async () => {
    await render(<ListRow title="Alex" testID="row" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('row')).toBeDisabled();
  });
});

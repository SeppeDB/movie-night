import { StyleSheet, Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { PageContent } from './PageContent';
import { layout, spacing } from '../theme';

/** Flattened style of the content column that wraps the page's blocks. */
function columnStyle() {
  return StyleSheet.flatten(screen.getByText('block').parent?.props.style);
}

describe('PageContent (REF-001, code review R-15)', () => {
  it('lays out the page in a centred column with the standard width and spacing', async () => {
    await render(
      <PageContent>
        <Text>block</Text>
      </PageContent>
    );

    expect(columnStyle()).toMatchObject({
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      gap: spacing.xl + 8,
      paddingBottom: spacing.xl,
    });
  });

  it('reloads when it is pulled down, with a spinner until that is done (Story_016)', async () => {
    let finish: () => void = () => {};
    const onRefresh = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    await render(
      <PageContent onRefresh={onRefresh}>
        <Text>block</Text>
      </PageContent>
    );
    const control = () => screen.getByTestId('screen-scroll').props.refreshControl.props;

    await act(async () => { control().onRefresh(); });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(control().refreshing).toBe(true);

    await act(async () => finish());
    expect(control().refreshing).toBe(false);
  });

  it('leaves extra room at the bottom when asked', async () => {
    await render(
      <PageContent bottomSpace={96}>
        <Text>block</Text>
      </PageContent>
    );

    expect(columnStyle().paddingBottom).toBe(96);
  });
});

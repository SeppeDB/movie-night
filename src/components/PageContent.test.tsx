import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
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

  it('leaves extra room at the bottom when asked', async () => {
    await render(
      <PageContent bottomSpace={96}>
        <Text>block</Text>
      </PageContent>
    );

    expect(columnStyle().paddingBottom).toBe(96);
  });
});

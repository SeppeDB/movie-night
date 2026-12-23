import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from './primitives/Screen';
import { layout, spacing } from '../theme';

interface PageContentProps {
  children: ReactNode;
  bottomSpace?: number;
  onRefresh?: () => Promise<void>;
}

/**
 * Scrollable page body used below the app bar on every main screen: centred column with the
 * standard width limit and spacing between blocks (REF-001, code review R-15).
 *
 * @param bottomSpace Empty space below the last block, e.g. extra room for the floating "+"
 *   button or the navigation-bar inset on screens without a tab bar. Defaults to the standard
 *   page spacing.
 * @param onRefresh Reloads the page's data when it is pulled down (Story_016).
 */
export function PageContent({ children, bottomSpace = spacing.xl, onRefresh }: PageContentProps) {
  return (
    <Screen padding="lg" onRefresh={onRefresh}>
      <View style={[styles.content, { paddingBottom: bottomSpace }]}>{children}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xl + 8,
  },
});

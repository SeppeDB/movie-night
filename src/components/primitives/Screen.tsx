import { useState } from 'react';
import { RefreshControl, ScrollView, View, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme';

interface ScreenProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  scrollable?: boolean;
  onRefresh?: () => Promise<void>;
}

/**
 * Page background with padding, scrollable by default.
 *
 * With the keyboard open, a tap on a button works right away instead of only closing the
 * keyboard (Story_015, code review R-32).
 *
 * @param onRefresh When given, pulling the page down calls it and shows a spinner until it is
 *   done (Story_016). Phone only; in the browser, reload the page instead.
 */
export function Screen({ children, padding = 'md', scrollable = true, onRefresh }: ScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!scrollable) {
    return (
      <View style={[styles.container, styles[padding]]}>
        {children}
      </View>
    );
  }

  const refresh = async () => {
    setIsRefreshing(true);
    await onRefresh?.();
    setIsRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, styles[padding]]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh !== undefined ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surfaceAlt}
          />
        ) : undefined
      }
      testID="screen-scroll"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1 },
  none: {},
  sm: { padding: spacing.sm },
  md: { padding: spacing.md },
  lg: { padding: spacing.lg },
});

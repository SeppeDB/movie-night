import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from './IconButton';
import { OfflineBanner } from './OfflineBanner';
import { Text } from './primitives/Text';
import { colors, layout, spacing } from '../theme';

interface AppBarProps {
  title?: string;
  showBack?: boolean;
  actions?: ReactNode;
}

/**
 * Top app bar shown on every screen: optional back arrow, title and action icons.
 *
 * On Android the app draws edge-to-edge, so the bar extends under the status bar
 * and pads its content down by the top safe-area inset (Story_001, AC5). While offline, it says so
 * (Story_006).
 */
export function AppBar({ title, showBack = false, actions }: AppBarProps) {
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View style={[styles.bar, { paddingTop: insets.top }]} testID="app-bar">
      <View style={styles.inner}>
        {showBack && (
          <IconButton icon="arrow-back" onPress={goBack} accessibilityLabel="Back" testID="back-button" />
        )}
        <View style={[styles.titleWrap, !showBack && styles.titleInset]}>
          {title !== undefined && (
            <Text font="display" style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
          )}
        </View>
        {actions !== undefined && <View style={styles.actions}>{actions}</View>}
      </View>
      <OfflineBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.appBarHeight,
    width: '100%',
    maxWidth: layout.maxBarWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
  },
  titleWrap: { flex: 1 },
  titleInset: { paddingLeft: spacing.md },
  title: { fontSize: 22, lineHeight: 28 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});

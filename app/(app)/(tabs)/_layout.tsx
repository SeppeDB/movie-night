import { StyleSheet } from 'react-native';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabButton } from '../../../src/components/TabButton';
import { colors } from '../../../src/theme';

/**
 * Bottom tab navigation (Groups, Settings).
 *
 * The tab bar adds the bottom safe-area inset so it stays above Android's
 * navigation bar in edge-to-edge mode (Story_001, AC5).
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList style={[styles.tabBar, { paddingBottom: insets.bottom }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon="people-outline" activeIcon="people" label="Groups" testID="tab-groups" />
        </TabTrigger>
        <TabTrigger name="settings" href="/settings" asChild>
          <TabButton icon="settings-outline" activeIcon="settings" label="Settings" testID="tab-settings" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabs: { flex: 1 },
  slot: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});

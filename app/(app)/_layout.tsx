import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useNotificationTaps } from '../../src/hooks/useNotificationTaps';
import { useAuthStore } from '../../src/state/useAuthStore';
import { colors } from '../../src/theme';

/** The screens for logged-in users. Also opens the group of a tapped notification (Story_024). */
export default function AppLayout() {
  const { isAuthenticated, isInitialized } = useAuthStore();
  useNotificationTaps();

  if (!isInitialized) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} accessible accessibilityLabel="Loading" />
      </View>
    );
  }
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: styles.screen,
      }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  screen: { backgroundColor: colors.background },
});

import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { usePushRegistration } from '../../src/hooks/usePushRegistration';
import { useAuthStore } from '../../src/state/useAuthStore';
import { colors } from '../../src/theme';

/** The screens for logged-in users. Also registers the phone for notifications (Story_023). */
export default function AppLayout() {
  const { isAuthenticated, isInitialized } = useAuthStore();
  usePushRegistration();

  if (!isInitialized) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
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

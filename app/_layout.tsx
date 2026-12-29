import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect } from "react";
import { useFonts } from "expo-font";
import { Fraunces_400Regular_Italic, Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { GrainOverlay } from "../src/components/GrainOverlay";
import { usePushRegistration } from "../src/hooks/usePushRegistration";
import { useAuthStore } from "../src/state/useAuthStore";
import { useConnectivityStore } from "../src/state/useConnectivityStore";
import { colors } from "../src/theme";

/**
 * Root of the app: follows the connection (Story_006), restores the login (auth store), loads the fonts, applies the dark
 * background and renders the film-grain overlay above every screen
 * (Story_002; Story_004, ADR005). Also keeps this phone on or off the list for notifications, which is
 * needed after logging out too (Story_023, Story_025).
 */
export default function RootLayout() {
  const watchConnection = useConnectivityStore((state) => state.init);
  useEffect(() => watchConnection(), [watchConnection]);
  const init = useAuthStore((state) => state.init);
  useEffect(() => init(), [init]);
  usePushRegistration();

  useFonts({
    Fraunces_400Regular_Italic,
    Fraunces_600SemiBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>
        <Slot />
        <GrainOverlay />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});

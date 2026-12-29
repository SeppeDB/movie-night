import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/state/useAuthStore';
import { InputField } from '../src/components/primitives/InputField';
import { StyledButton } from '../src/components/StyledButton';
import { Stack } from '../src/components/primitives/Stack';
import { AnnouncedText } from '../src/components/primitives/AnnouncedText';
import { Text } from '../src/components/primitives/Text';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { PosterTitle } from '../src/components/PosterTitle';
import { colors, fonts, spacing } from '../src/theme';

type Mode = 'login' | 'signup';

/**
 * Login and sign-up screen; switches between both modes and validates that all fields
 * are filled in before calling the auth store. Pressing Enter in the password field submits
 * the form, but not while a request is still running (test defect D-3).
 *
 * Pads its content by the top and bottom safe-area insets so nothing sits under Android's
 * status or navigation bar (Story_001, AC5).
 */
export default function LoginScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const { login, signUp, isLoading, isAuthenticated } = useAuthStore();
  const insets = useSafeAreaInsets();

  if (isAuthenticated) return <Redirect href="/" />;

  const handleSubmit = async () => {
    if (isLoading) return;
    setError('');
    setInfo('');
    if (email.trim() === '' || password === '' || (mode === 'signup' && name.trim() === '')) {
      setError('Please fill in all fields.');
      return;
    }
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        router.replace('/');
      } else {
        const loggedIn = await signUp(name.trim(), email.trim(), password);
        if (loggedIn) router.replace('/');
        else setInfo('Check your email to confirm your account, then log in.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    setError('');
    setInfo('');
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: spacing.xl + insets.top, paddingBottom: spacing.xl + insets.bottom },
      ]}
    >
      <View style={[styles.offline, { top: insets.top }]}>
        <OfflineBanner />
      </View>
      <View style={styles.content}>
        <PosterTitle lines={['Movie', 'Night']} style={styles.title} />

        <Stack gap="lg">
          {mode === 'signup' && (
            <InputField label="Name" value={name} onChangeText={setName} testID="name-input" />
          )}
          <InputField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            testID="email-input"
          />
          <InputField
            label="Password"
            value={password}
            onChangeText={setPassword}
            onSubmit={handleSubmit}
            secureTextEntry
            testID="password-input"
            error={error !== '' ? error : undefined}
          />
          {info !== '' && <AnnouncedText color={colors.success}>{info}</AnnouncedText>}
        </Stack>

        <Stack gap="md">
          <StyledButton
            label={mode === 'login' ? 'Log in' : 'Create account'}
            onPress={handleSubmit}
            isLoading={isLoading}
            testID="login-button"
          />
          <Pressable onPress={toggleMode} accessibilityRole="button" testID="toggle-mode" style={styles.toggle}>
            <Text color={colors.textMuted}>
              {mode === 'login' ? 'New here? ' : 'Already a member? '}
              <Text weight="medium" color={colors.text} style={styles.underline}>
                {mode === 'login' ? 'Create an account' : 'Log in'}
              </Text>
            </Text>
          </Pressable>
        </Stack>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
  },
  offline: { position: 'absolute', left: 0, right: 0 },
  content: { width: '100%', maxWidth: 420, gap: spacing.xl + 8 },
  title: { paddingBottom: spacing.md },
  italic: { fontFamily: fonts.displayItalic, fontSize: 20 },
  underline: { textDecorationLine: 'underline' },
  toggle: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
});

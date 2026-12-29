import { useState } from 'react';
import { TextInput, View, StyleSheet } from 'react-native';
import { AnnouncedText } from './AnnouncedText';
import { Text } from './Text';
import { colors, fonts } from '../../theme';

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  maxLength?: number;
  secureTextEntry?: boolean;
  error?: string;
  testID?: string;
}

/**
 * Labelled text field with an underline, focus colour and optional error message.
 *
 * The field is at least 48 dp high, so it is easy to tap (Story_001 AC5, test defect D-1).
 * Screen readers read the label when the field gets focus (Story_015, AC7), and the error by
 * themselves when it appears (Story_029).
 *
 * @param onSubmit Called when the user presses Enter, or the confirm key of the phone's
 *   keyboard (test defect D-3).
 */
export function InputField({
  label,
  value,
  onChangeText,
  onSubmit,
  placeholder,
  maxLength,
  secureTextEntry = false,
  error,
  testID,
}: InputFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text size="sm" weight="medium" color={focused ? colors.primary : colors.textMuted}>
        {label.toLowerCase()}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        maxLength={maxLength}
        placeholderTextColor={colors.placeholder}
        secureTextEntry={secureTextEntry}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.inputFocused, error !== undefined && styles.inputError]}
        accessibilityLabel={label}
        testID={testID}
        autoCapitalize="none"
      />
      {error !== undefined && <AnnouncedText size="sm" color={colors.danger}>{error}</AnnouncedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  input: {
    backgroundColor: 'transparent',
    color: colors.text,
    fontFamily: fonts.body,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 48,
    paddingVertical: 10,
    fontSize: 18,
  },
  inputFocused: { borderBottomColor: colors.primary },
  inputError: { borderBottomColor: colors.danger },
});

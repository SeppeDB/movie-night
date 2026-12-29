import { Text as RNText, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { colors, fonts } from '../../theme';

interface TextProps {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'display';
  weight?: 'normal' | 'medium' | 'bold';
  font?: 'body' | 'display';
  color?: string;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  testID?: string;
  accessibilityRole?: 'header';
  accessibilityLabel?: string;
}

export function Text({
  children,
  size = 'md',
  weight = 'normal',
  font = 'body',
  color,
  align = 'left',
  numberOfLines,
  style,
  testID,
  accessibilityRole,
  accessibilityLabel,
}: TextProps) {
  return (
    <RNText
      style={[
        styles.base,
        sizes[size],
        font === 'display' ? styles.serif : weights[weight],
        alignments[align],
        color !== undefined && { color },
        style,
      ]}
      numberOfLines={numberOfLines}
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  base: { color: colors.text },
  serif: { fontFamily: fonts.display, letterSpacing: -0.5 },
});

const sizes = StyleSheet.create({
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 15, lineHeight: 22 },
  lg: { fontSize: 18, lineHeight: 26 },
  xl: { fontSize: 32, lineHeight: 40 },
  display: { fontSize: 72, lineHeight: 88 },
});

const weights = StyleSheet.create({
  normal: { fontFamily: fonts.body },
  medium: { fontFamily: fonts.bodyMedium },
  bold: { fontFamily: fonts.bodyBold },
});

const alignments = StyleSheet.create({
  left: { textAlign: 'left' },
  center: { textAlign: 'center' },
  right: { textAlign: 'right' },
});

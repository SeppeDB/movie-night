import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './primitives/Text';
import { colors, spacing } from '../theme';

const WORD_JOINER = '⁠';

interface PosterTitleProps {
  lines: string[];
  size?: 'display' | 'title';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Serif poster headline ending in the yellow full stop, with the short yellow rule below it
 * (REF-001, reusable component convention).
 *
 * Each entry of `lines` is rendered on its own line. A word joiner glues the full stop to the
 * last word so it can never wrap onto a line of its own.
 *
 * Screen readers read all lines as one heading (Story_029).
 *
 * @param size `display` for the large two-line headings (login, groups), `title` for a
 *   single heading such as a group name.
 */
export function PosterTitle({ lines, size = 'display', style, testID }: PosterTitleProps) {
  const lastIndex = lines.length - 1;
  const textStyle = size === 'title' ? styles.title : undefined;
  const textSize = size === 'display' ? 'display' : undefined;

  return (
    <View style={style} accessible accessibilityRole="header" accessibilityLabel={lines.join(' ')} testID={testID}>
      {lines.map((line, index) => (
        <Text key={`${index}-${line}`} size={textSize} font="display" style={textStyle}>
          {line}
          {index === lastIndex && (
            <>
              {WORD_JOINER}
              <Text size={textSize} font="display" style={textStyle} color={colors.primary}>.</Text>
            </>
          )}
        </Text>
      ))}
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 44, lineHeight: 54 },
  rule: { width: 48, height: 3, backgroundColor: colors.primary, marginTop: spacing.lg },
});

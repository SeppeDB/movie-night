import { StyleSheet, View } from 'react-native';
import { StyledButton } from './StyledButton';
import { colors, layout, spacing } from '../theme';

interface VoteButtonsProps {
  choice: boolean | null;
  onVote: (wantsToWatch: boolean) => void;
  bottomInset: number;
}

/**
 * No and yes, side by side at the bottom of the voting screen, always within thumb reach
 * (Story_018, AC1, AC6).
 *
 * @param choice The vote being saved: that button shows a spinner. `null` when idle.
 * @param bottomInset Keeps the buttons above Android's navigation bar.
 */
export function VoteButtons({ choice, onVote, bottomInset }: VoteButtonsProps) {
  return (
    <View style={[styles.bar, { paddingBottom: spacing.md + bottomInset }]}>
      <View style={styles.row}>
        <View style={styles.button}>
          <StyledButton
            label="No"
            variant="secondary"
            arrow={false}
            onPress={() => onVote(false)}
            isLoading={choice === false}
            testID="vote-no-button"
          />
        </View>
        <View style={styles.button}>
          <StyledButton
            label="Yes"
            arrow={false}
            onPress={() => onVote(true)}
            isLoading={choice === true}
            testID="vote-yes-button"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: spacing.md, paddingHorizontal: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  row: { flexDirection: 'row', gap: spacing.md, width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  button: { flex: 1 },
});

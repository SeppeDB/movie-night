import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

interface ListProps {
  children: ReactNode;
}

/**
 * Container for rows separated by thin lines; draws the line above the first row
 * (REF-001, reusable component convention). Rows draw their own bottom line.
 */
export function List({ children }: ListProps) {
  return <View style={styles.list}>{children}</View>;
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1, borderTopColor: colors.border },
});

import { ActivityIndicator, StyleSheet } from 'react-native';

interface SpinnerProps {
  size?: 'small' | 'large';
  color?: string;
  testID?: string;
}

export function Spinner({ size = 'small', color, testID }: SpinnerProps) {
  return <ActivityIndicator size={size} color={color} style={styles.base} testID={testID} />;
}

const styles = StyleSheet.create({
  base: {},
});

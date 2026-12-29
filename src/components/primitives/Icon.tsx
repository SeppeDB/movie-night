import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface IconProps {
  name: IoniconsName;
  size?: number;
  color?: string;
}

/**
 * Icon from the Ionicons set. Screen readers skip it, so the button or text around it needs the label
 * (Story_029).
 */
export function Icon({ name, size = 24, color }: IconProps) {
  return <Ionicons name={name} size={size} color={color} style={styles.base} aria-hidden />;
}

const styles = StyleSheet.create({
  base: {},
});

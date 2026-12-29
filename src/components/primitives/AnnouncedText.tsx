import { View } from 'react-native';
import type { ComponentProps } from 'react';
import { Text } from './Text';

/** Text that screen readers read by themselves when it appears, such as an error (Story_029). */
export function AnnouncedText(props: ComponentProps<typeof Text>) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text {...props} />
    </View>
  );
}

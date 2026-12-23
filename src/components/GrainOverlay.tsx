import { Image, StyleSheet, View } from 'react-native';

const grainTexture = require('../../assets/grain.png');

/**
 * Subtle film-grain texture over the whole app, recreating the website's CSS grain natively
 * (Story_004, ADR005, DEC-008).
 *
 * A small seamless noise texture is tiled across the screen at low opacity. It sits above the
 * screens but never receives touches, so every tap reaches the element underneath. The
 * `pointerEvents: 'none'` must be on the wrapping `View`: Android ignores it on an `Image`,
 * which would then swallow every tap in the app. Bottom sheets, dialogs and menus open in
 * their own window and are not covered, matching how overlays looked on the website.
 */
export function GrainOverlay() {
  return (
    <View
      style={styles.overlay}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID="grain-overlay"
    >
      <Image source={grainTexture} resizeMode="repeat" style={styles.grain} testID="grain-texture" />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'none',
  },
  grain: { width: '100%', height: '100%', opacity: 0.07 },
});

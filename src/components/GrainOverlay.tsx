import { Image, StyleSheet } from 'react-native';

const grainTexture = require('../../assets/grain.png');

/**
 * Subtle film-grain texture over the whole app, recreating the website's CSS grain natively
 * (Story_004, ADR005, DEC-008).
 *
 * A small seamless noise texture is tiled across the screen at low opacity. It sits above the
 * screens but never receives touches (`pointerEvents: 'none'`), so every tap reaches the
 * element underneath. Bottom sheets, dialogs and menus open in their own window and are not
 * covered, matching how overlays looked on the website.
 */
export function GrainOverlay() {
  return (
    <Image
      source={grainTexture}
      resizeMode="repeat"
      style={styles.grain}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID="grain-overlay"
    />
  );
}

const styles = StyleSheet.create({
  grain: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.07,
    pointerEvents: 'none',
  },
});

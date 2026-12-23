import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { GrainOverlay } from './GrainOverlay';

/** The overlay is hidden from accessibility, so queries must include hidden elements. */
function getHidden(testID: string) {
  return screen.getByTestId(testID, { includeHiddenElements: true });
}

describe('GrainOverlay (Story_004, ADR005)', () => {
  it('covers the whole screen with a tiled texture', async () => {
    await render(<GrainOverlay />);

    expect(StyleSheet.flatten(getHidden('grain-overlay').props.style)).toMatchObject({
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
    const texture = getHidden('grain-texture');
    expect(texture.props.resizeMode).toBe('repeat');
    expect(StyleSheet.flatten(texture.props.style)).toMatchObject({ width: '100%', height: '100%' });
  });

  it('lets taps through via a View, because Android ignores pointerEvents on an Image', async () => {
    await render(<GrainOverlay />);

    const overlay = getHidden('grain-overlay');
    expect(overlay.type).toBe('View');
    expect(StyleSheet.flatten(overlay.props.style).pointerEvents).toBe('none');
  });

  it('stays subtle so text remains readable', async () => {
    await render(<GrainOverlay />);

    const { opacity } = StyleSheet.flatten(getHidden('grain-texture').props.style);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThanOrEqual(0.08);
  });

  it('is hidden from screen readers', async () => {
    await render(<GrainOverlay />);

    expect(screen.queryByTestId('grain-overlay')).toBeNull();
    const overlay = getHidden('grain-overlay');
    expect(overlay.props.accessible).toBe(false);
    expect(overlay.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});

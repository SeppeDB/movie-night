import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { GrainOverlay } from './GrainOverlay';

/** Flattened style of the rendered overlay. */
function overlayStyle() {
  return StyleSheet.flatten(screen.getByTestId('grain-overlay', { includeHiddenElements: true }).props.style);
}

describe('GrainOverlay (Story_004, ADR005)', () => {
  it('covers the whole screen with a tiled texture', async () => {
    await render(<GrainOverlay />);

    const overlay = screen.getByTestId('grain-overlay', { includeHiddenElements: true });
    expect(overlay.props.resizeMode).toBe('repeat');
    expect(overlayStyle()).toMatchObject({ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 });
  });

  it('never takes touches, so taps reach the element underneath', async () => {
    await render(<GrainOverlay />);

    expect(overlayStyle().pointerEvents).toBe('none');
  });

  it('stays subtle so text remains readable', async () => {
    await render(<GrainOverlay />);

    expect(overlayStyle().opacity).toBeGreaterThan(0);
    expect(overlayStyle().opacity).toBeLessThanOrEqual(0.08);
  });

  it('is hidden from screen readers', async () => {
    await render(<GrainOverlay />);

    expect(screen.queryByTestId('grain-overlay')).toBeNull();

    const overlay = screen.getByTestId('grain-overlay', { includeHiddenElements: true });
    expect(overlay.props.accessible).toBe(false);
    expect(overlay.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});

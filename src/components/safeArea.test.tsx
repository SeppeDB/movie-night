import type { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppBar } from './AppBar';
import { BottomSheet } from './BottomSheet';
import { Toast } from './primitives/Toast';
import { spacing } from '../theme';

const phoneMetrics = {
  frame: { x: 0, y: 0, width: 384, height: 832 },
  insets: { top: 40, bottom: 24, left: 0, right: 0 },
};

function renderOnPhone(ui: ReactElement) {
  return render(<SafeAreaProvider initialMetrics={phoneMetrics}>{ui}</SafeAreaProvider>);
}

function styleOf(testId: string) {
  return StyleSheet.flatten(screen.getByTestId(testId).props.style);
}

describe('Edge-to-edge safe areas (Story_001, AC5)', () => {
  it('pads the app bar below the status bar', async () => {
    await renderOnPhone(<AppBar title="Movie Night" />);

    expect(styleOf('app-bar').paddingTop).toBe(40);
  });

  it('keeps the bottom sheet content above the navigation bar', async () => {
    await renderOnPhone(
      <BottomSheet visible onClose={() => {}} title="New group">
        <Text>content</Text>
      </BottomSheet>
    );

    expect(styleOf('bottom-sheet').paddingBottom).toBe(spacing.xl + 24);
  });

  it('lifts a toast above the navigation bar when given the inset', async () => {
    await renderOnPhone(<Toast visible message="Group renamed" bottomInset={24} />);

    expect(styleOf('toast').bottom).toBe(spacing.lg + 24);
  });

  it('keeps a toast at its normal position without an inset', async () => {
    await renderOnPhone(<Toast visible message="Name saved" />);

    expect(styleOf('toast').bottom).toBe(spacing.lg);
  });
});

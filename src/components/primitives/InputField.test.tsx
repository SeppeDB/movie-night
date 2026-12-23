import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { InputField } from './InputField';

describe('InputField', () => {
  it('is at least 48 dp high (Story_001 AC5, D-1)', async () => {
    await render(<InputField label="Email" value="" onChangeText={() => {}} testID="field" />);

    expect(StyleSheet.flatten(screen.getByTestId('field').props.style).minHeight).toBeGreaterThanOrEqual(48);
  });

  it('has its label for screen readers (Story_015, AC7)', async () => {
    await render(<InputField label="Email" value="" onChangeText={() => {}} testID="field" />);

    expect(screen.getByLabelText('Email')).toBe(screen.getByTestId('field'));
  });

  it('reports Enter through onSubmit (D-3)', async () => {
    const onSubmit = jest.fn();
    await render(<InputField label="Email" value="" onChangeText={() => {}} onSubmit={onSubmit} testID="field" />);

    await fireEvent(screen.getByTestId('field'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

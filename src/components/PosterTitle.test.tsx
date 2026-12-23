import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { PosterTitle } from './PosterTitle';
import { colors } from '../theme';

describe('PosterTitle (REF-001)', () => {
  it('puts every line on its own line and ends the last one with the yellow full stop', async () => {
    await render(<PosterTitle lines={['Your', 'groups']} testID="title" />);

    expect(screen.getByText('Your')).toBeTruthy();
    expect(screen.getByText('Your')).not.toHaveTextContent('.', { exact: false });
    expect(screen.getByTestId('title')).toHaveTextContent('Yourgroups⁠.');
    const dot = screen.getByText('.');
    expect(StyleSheet.flatten(dot.props.style).color).toBe(colors.primary);
  });

  it('glues the full stop to the last word with a word joiner', async () => {
    await render(<PosterTitle lines={['Roommates']} size="title" testID="title" />);

    expect(screen.getByTestId('title')).toHaveTextContent('Roommates⁠.');
  });

  it('uses the smaller title size for single headings', async () => {
    await render(<PosterTitle lines={['Roommates']} size="title" />);

    const dot = screen.getByText('.');
    expect(StyleSheet.flatten(dot.props.style).fontSize).toBe(44);
  });
});

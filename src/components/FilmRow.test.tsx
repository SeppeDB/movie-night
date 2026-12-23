import { fireEvent, render, screen } from '@testing-library/react-native';
import { FilmRow } from './FilmRow';

jest.mock('../services/api', () => ({ supabase: {} }));

const heat = { tmdbId: 1, title: 'Heat', year: 1995, posterPath: '/heat.jpg', synopsis: null };

describe('FilmRow (Story_015)', () => {
  it('shows the poster, title and year', async () => {
    await render(<FilmRow film={heat} />);

    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.getByText('1995')).toBeTruthy();
    expect(screen.getByTestId('poster').props.source.uri).toContain('/heat.jpg');
  });

  it('shows a placeholder and the title without a poster and year', async () => {
    await render(<FilmRow film={{ ...heat, year: null, posterPath: null }} />);

    expect(screen.getByTestId('poster-placeholder')).toBeTruthy();
    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.queryByText('null')).toBeNull();
  });

  it('shows the placeholder when the poster cannot be loaded', async () => {
    await render(<FilmRow film={heat} />);

    await fireEvent(screen.getByTestId('poster'), 'error');

    expect(screen.getByTestId('poster-placeholder')).toBeTruthy();
  });
});

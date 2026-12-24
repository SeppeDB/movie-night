import { fireEvent, render, screen } from '@testing-library/react-native';
import { FilmRow } from './FilmRow';

jest.mock('../services/api', () => ({ supabase: {} }));

const heat = { tmdbId: 1, title: 'Heat', year: 1995, posterPath: '/heat.jpg', synopsis: null };

describe('FilmRow (Story_015)', () => {
  it('shows the poster, title and year', async () => {
    await render(<FilmRow film={heat} />);

    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.getByText('1995')).toBeTruthy();
    expect(screen.getByTestId('poster', { includeHiddenElements: true }).props.source.uri).toContain('/heat.jpg');
  });

  it('shows a placeholder and the title without a poster and year', async () => {
    await render(<FilmRow film={{ ...heat, year: null, posterPath: null }} />);

    expect(screen.getByTestId('poster-placeholder', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.queryByText('null')).toBeNull();
  });

  it('shows who suggested the film, with or without a year (Story_016)', async () => {
    const { rerender } = await render(<FilmRow film={heat} suggestedBy="Anna" />);
    expect(screen.getByText('1995 · suggested by Anna')).toBeTruthy();

    await rerender(<FilmRow film={{ ...heat, year: null }} suggestedBy="Anna" />);
    expect(screen.getByText('suggested by Anna')).toBeTruthy();
  });

  it('shows the placeholder when the poster cannot be loaded', async () => {
    await render(<FilmRow film={heat} />);

    await fireEvent(screen.getByTestId('poster', { includeHiddenElements: true }), 'error');

    expect(screen.getByTestId('poster-placeholder', { includeHiddenElements: true })).toBeTruthy();
  });
});

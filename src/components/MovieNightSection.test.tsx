import type { ComponentProps } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { MovieNightSection } from './MovieNightSection';
import type { MovieNight, Suggestion } from '../types/MovieNight';

jest.mock('../services/api', () => ({ supabase: {} }));

const film = (tmdbId: number, title: string, suggestedBy: Suggestion['suggestedBy']): Suggestion => ({
  id: `s${tmdbId}`, tmdbId, title, year: 1995, posterPath: null, synopsis: null, suggestedBy, myVote: null, yesVotes: null,
});
const open: MovieNight = { id: 'n1', phase: 'SUGGESTING', winnerId: null, films: [], memberCount: 3, membersDone: 0 };

const show = (props: Partial<ComponentProps<typeof MovieNightSection>>) =>
  render(
    <MovieNightSection
      night={open}
      error=""
      currentUserId="me"
      isOwner={false}
      onRetry={jest.fn()}
      onSuggest={jest.fn()}
      onRemove={jest.fn()}
      onStartVoting={jest.fn()}
      onVote={jest.fn()}
      onEndVoting={jest.fn()}
      onNewNight={jest.fn()}
      {...props}
    />
  );

describe('MovieNightSection (Story_016)', () => {
  it('invites to suggest a film when there are none yet (AC1)', async () => {
    const onSuggest = jest.fn();
    await show({ onSuggest });
    expect(screen.getByText('No films yet.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('suggest-film-button'));

    expect(onSuggest).toHaveBeenCalled();
  });

  it('lists the films with who suggested them (AC2)', async () => {
    await show({
      night: {
        ...open,
        films: [
          film(1, 'Heat', { id: 'me', name: 'Seppe' }),
          film(2, 'Alien', { id: 'u2', name: 'Anna' }),
          film(3, 'Jaws', null),
        ],
      },
    });

    expect(screen.getByText('3 films')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by you')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by Anna')).toBeTruthy();
    expect(screen.getByText('1995 · suggested by a former member')).toBeTruthy();
  });

  it.each<[MovieNight['phase'], string]>([
    ['SUGGESTING', 'start-voting-button'],
    ['VOTING', 'end-voting-button'],
    ['FINISHED', 'new-night-button'],
  ])('keeps the buttons above the films while %s (REF-002)', async (phase, button) => {
    await show({ isOwner: true, night: { ...open, phase, films: [film(1, 'Heat', null), film(2, 'Alien', null)] } });

    const page = JSON.stringify(screen.toJSON());
    expect(page.indexOf(button)).toBeGreaterThan(-1);
    expect(page.indexOf(button)).toBeLessThan(page.indexOf('film-1'));
  });

  it('offers no suggesting once the night is closed for films', async () => {
    await show({ night: { ...open, phase: 'VOTING', films: [film(1, 'Heat', null)] } });

    expect(screen.queryByTestId('suggest-film-button')).toBeNull();
  });

  describe('removing a film (Story_026)', () => {
    const mine = film(1, 'Heat', { id: 'me', name: 'Seppe' });
    const films = [mine, film(2, 'Alien', { id: 'u2', name: 'Anna' }), film(3, 'Jaws', null)];

    it('is offered to members for their own films only (AC1, AC2)', async () => {
      const onRemove = jest.fn();
      await show({ night: { ...open, films }, onRemove });

      expect(screen.getAllByLabelText(/^Remove /)).toHaveLength(1);
      await fireEvent.press(screen.getByLabelText('Remove Heat'));

      expect(onRemove).toHaveBeenCalledWith(mine);
    });

    it('is offered to the owner for every film (AC3)', async () => {
      await show({ night: { ...open, films }, isOwner: true });

      expect(screen.getAllByLabelText(/^Remove /)).toHaveLength(3);
    });

    it('is not offered before the account is known', async () => {
      await show({ night: { ...open, films }, currentUserId: undefined });

      expect(screen.queryByLabelText(/^Remove /)).toBeNull();
    });

    it.each(['VOTING', 'FINISHED'] as const)('is not offered when the night is %s (AC4)', async (phase) => {
      await show({ night: { ...open, phase, films }, isOwner: true });

      expect(screen.queryByLabelText(/^Remove /)).toBeNull();
    });
  });

  describe('starting the voting (Story_017)', () => {
    const films = [film(1, 'Heat', null), film(2, 'Alien', null)];
    const hint = 'You need at least 2 films to start voting.';

    it('is offered to the owner from 2 films (AC1)', async () => {
      const onStartVoting = jest.fn();
      await show({ night: { ...open, films }, isOwner: true, onStartVoting });
      expect(screen.queryByText(hint)).toBeNull();

      await fireEvent.press(screen.getByTestId('start-voting-button'));

      expect(onStartVoting).toHaveBeenCalled();
    });

    it.each([0, 1])('tells the owner how many films are needed when there are %i (AC2)', async (count) => {
      await show({ night: { ...open, films: films.slice(0, count) }, isOwner: true });

      expect(screen.getByText(hint)).toBeTruthy();
      expect(screen.queryByTestId('start-voting-button')).toBeNull();
    });

    it.each([0, 1, 2])('is not mentioned to other members, with %i films (AC3)', async (count) => {
      await show({ night: { ...open, films: films.slice(0, count) } });

      expect(screen.queryByText(hint)).toBeNull();
      expect(screen.queryByTestId('start-voting-button')).toBeNull();
    });

    it.each([true, false])('shows that the voting has started, with the films (owner: %s) (AC1, AC4)', async (isOwner) => {
      await show({ night: { ...open, phase: 'VOTING', films }, isOwner });

      expect(screen.getByText('Voting has started.')).toBeTruthy();
      expect(screen.getByText('Heat')).toBeTruthy();
      expect(screen.queryByTestId('start-voting-button')).toBeNull();
      expect(screen.queryByTestId('suggest-film-button')).toBeNull();
    });

    it('says nothing about voting while films can still be suggested', async () => {
      await show({ night: { ...open, films }, isOwner: true });

      expect(screen.queryByTestId('voting-status')).toBeNull();
    });
  });

  describe('during the voting (Story_018)', () => {
    const heat = film(1, 'Heat', null);
    const alien = film(2, 'Alien', null);
    const voting: MovieNight = { ...open, phase: 'VOTING', films: [heat, alien], membersDone: 1 };

    it.each([
      ['2 films', [heat, alien]],
      ['1 film', [{ ...heat, myVote: false }, alien]],
    ])('says there are %s left to vote on, and opens the voting', async (left, films) => {
      const onVote = jest.fn();
      await show({ night: { ...voting, films }, onVote });
      expect(screen.getByText(`You still have to vote on ${left}.`)).toBeTruthy();
      expect(screen.getByText('Done voting: 1 of 3 members')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('vote-button'));

      expect(onVote).toHaveBeenCalled();
    });

    it('says you are done after voting on every film (AC3)', async () => {
      await show({ night: { ...voting, films: [{ ...heat, myVote: false }, { ...alien, myVote: true }] } });

      expect(screen.getByText("You're done.")).toBeTruthy();
      expect(screen.getByText('Done voting: 1 of 3 members')).toBeTruthy();
      expect(screen.queryByTestId('vote-button')).toBeNull();
    });

    it.each([
      ['before voting', [heat, alien]],
      ['after voting', [{ ...heat, myVote: false }, { ...alien, myVote: true }]],
    ])('lets the owner end it early, %s (Story_020)', async (_when, films) => {
      const onEndVoting = jest.fn();
      await show({ night: { ...voting, films }, isOwner: true, onEndVoting });

      await fireEvent.press(screen.getByTestId('end-voting-button'));

      expect(onEndVoting).toHaveBeenCalled();
    });

    it('does not offer other members to end it (Story_020, AC3)', async () => {
      await show({ night: voting });

      expect(screen.queryByTestId('end-voting-button')).toBeNull();
    });

    it('says nothing about votes while films can still be suggested', async () => {
      await show({ night: { ...open, films: [heat, alien] }, isOwner: true });

      expect(screen.queryByTestId('vote-button')).toBeNull();
      expect(screen.queryByTestId('end-voting-button')).toBeNull();
      expect(screen.queryByTestId('voting-progress')).toBeNull();
    });
  });

  describe('after the voting (Story_019)', () => {
    const alien = { ...film(2, 'Alien', { id: 'u2', name: 'Anna' }), yesVotes: 3 };
    const heat = { ...film(1, 'Heat', { id: 'me', name: 'Seppe' }), yesVotes: 1 };
    // Not in alphabetical order, so sorting by title would be noticed
    const avatar = { ...film(3, 'Avatar', null), yesVotes: 0 };
    const finished: MovieNight = { ...open, phase: 'FINISHED', winnerId: 's2', films: [alien, heat, avatar], membersDone: 3 };

    it('shows the winner, and the other films in order with their yes votes (AC2)', async () => {
      await show({ night: finished, isOwner: true });

      expect(within(screen.getByTestId('winner')).getByText('Alien')).toBeTruthy();
      expect(screen.getAllByText('Alien')).toHaveLength(1);
      expect(screen.getByText('Other films')).toBeTruthy();
      expect(screen.getAllByText(/ · suggested by /).map((row) => row.props.children)).toEqual([
        '1 yes vote · 1995 · suggested by you',
        '0 yes votes · 1995 · suggested by a former member',
      ]);
    });

    it('says when there is no winner, and lists every film (AC4)', async () => {
      const films = [alien, heat, avatar].map((item) => ({ ...item, yesVotes: 0 }));
      await show({ night: { ...finished, winnerId: null, films } });

      expect(screen.getByText('No winner.')).toBeTruthy();
      expect(screen.getByText('3 films')).toBeTruthy();
      expect(screen.getByText('Alien')).toBeTruthy();
    });

    it('is over: no voting, suggesting or starting', async () => {
      await show({ night: finished, isOwner: true });

      for (const id of ['voting-status', 'vote-button', 'end-voting-button', 'suggest-film-button', 'start-voting-button']) {
        expect(screen.queryByTestId(id)).toBeNull();
      }
    });

    it.each(['s2', null])('lets the owner start a new night, with winner %s (Story_021, AC1)', async (winnerId) => {
      const onNewNight = jest.fn();
      await show({ night: { ...finished, winnerId }, isOwner: true, onNewNight });

      await fireEvent.press(screen.getByTestId('new-night-button'));

      expect(onNewNight).toHaveBeenCalled();
    });

    it('does not offer other members a new night (Story_021, AC3)', async () => {
      await show({ night: finished });

      expect(screen.queryByTestId('new-night-button')).toBeNull();
    });

    it.each(['SUGGESTING', 'VOTING'] as const)('shows no result while the night is %s', async (phase) => {
      await show({ night: { ...open, phase, films: [film(1, 'Heat', null)] }, isOwner: true });

      expect(screen.queryByTestId('winner')).toBeNull();
      expect(screen.queryByText(/yes vote/)).toBeNull();
      expect(screen.queryByTestId('new-night-button')).toBeNull();
    });
  });

  it('keeps showing the films when a later refresh fails (R-38)', async () => {
    await show({ night: { ...open, films: [film(1, 'Heat', null)] }, error: 'No connection.' });

    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.queryByTestId('retry-button')).toBeNull();
  });

  it('shows loading first, and an error with a way to try again', async () => {
    const { rerender } = await show({ night: null });
    expect(screen.getByTestId('loading-state')).toBeTruthy();

    const onRetry = jest.fn();
    await rerender(
      <MovieNightSection
        night={null}
        error="No connection."
        isOwner={false}
        onRetry={onRetry}
        onSuggest={jest.fn()}
        onRemove={jest.fn()}
        onStartVoting={jest.fn()}
        onVote={jest.fn()}
        onEndVoting={jest.fn()}
        onNewNight={jest.fn()}
      />
    );
    expect(screen.getByText('No connection.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(onRetry).toHaveBeenCalled();
  });
});

import { joinAsMember, openGroup, pickFilm } from '../support/groupPage';
import { TEST_GROUP_PREFIX } from '../support/testData';

const GROUP = `${TEST_GROUP_PREFIX}Voting`;
const FILMS_NEEDED = 'You need at least 2 films to start voting.';

/**
 * Asks the database directly to start or end the voting, to start a new night, or to vote on the
 * first film, without the app, and checks why it is refused. Uses the login and the night of the first `@night` request in
 * the test.
 */
function expectRefused(action: 'start_voting' | 'end_voting' | 'start_new_night' | 'cast_vote', message: string) {
  cy.wait('@night').then(({ request, response }) => {
    const { apikey, authorization } = request.headers;
    const { id, films } = response?.body;
    cy.request({
      method: 'POST',
      url: request.url.replace('get_movie_night', action),
      headers: { apikey, authorization },
      body: action === 'cast_vote' ? { target_suggestion: films[0].id, wants_to_watch: true } : { target_night: id },
      failOnStatusCode: false,
    })
      .its('body.message')
      .should('equal', message);
  });
}

/** Votes on the film that is on screen, after checking that it is the expected one. */
function vote(title: string, choice: 'yes' | 'no') {
  cy.getByTestId('voting-film').should('contain.text', title);
  // Taps right after a new film appears are ignored (R-48)
  cy.wait(600);
  cy.getByTestId(`vote-${choice}-button`).click();
}

/** Drags the film on screen sideways with the mouse and lets go: right is yes, left is no (Story_022). */
function swipe(title: string, distance: number) {
  cy.getByTestId('voting-film').should('contain.text', title);
  const mouse = { button: 0, buttons: 1, eventConstructor: 'MouseEvent', force: true };
  const y = 300;
  cy.getByTestId('swipe-card')
    .trigger('mousedown', { ...mouse, clientX: 200, clientY: y })
    .trigger('mousemove', { ...mouse, clientX: 200 + Math.sign(distance) * 15, clientY: y })
    .trigger('mousemove', { ...mouse, clientX: 200 + Math.sign(distance) * 15 + distance, clientY: y })
    .trigger('mouseup', { ...mouse, buttons: 0, clientX: 200 + Math.sign(distance) * 15 + distance, clientY: y });
}

/** Starts a group with only the owner and two films, starts the voting and votes the same on both. */
function voteAlone(name: string, choice: 'yes' | 'no') {
  cy.login('owner');
  cy.startGroup(name);
  pickFilm('Heat', 1995);
  pickFilm('Alien', 1979);
  cy.getByTestId('start-voting-button').click();
  cy.getByTestId('dialog-confirm').click();
  cy.getByTestId('vote-button').click();
  vote('Heat', choice);
  vote('Alien', choice);
}

/** Starting the voting, voting and the winner, with the rules of the database (Story_017 to Story_022, NFR-TEST-003). */
describe('Voting', () => {
  beforeEach(() => {
    cy.intercept('POST', '**/rpc/get_movie_night').as('night');
  });

  it('needs at least 2 films', () => {
    cy.login('owner');
    cy.startGroup(GROUP);
    cy.contains(FILMS_NEEDED).should('be.visible');

    pickFilm('Heat', 1995);
    cy.contains('1 film').should('be.visible');
    cy.contains(FILMS_NEEDED).should('be.visible');
    cy.getByTestId('start-voting-button').should('not.exist');
    expectRefused('start_voting', FILMS_NEEDED);
    expectRefused('start_new_night', "The voting hasn't ended yet.");

    pickFilm('Alien', 1979);
    cy.getByTestId('start-voting-button').should('be.visible');
    cy.contains(FILMS_NEEDED).should('not.exist');
    joinAsMember();
  });

  it('is only for the owner', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.contains('2 films').should('be.visible');
    cy.getByTestId('start-voting-button').should('not.exist');
    expectRefused('start_voting', 'Only the owner of this group can do that.');
  });

  it('refuses votes before the voting has started (Story_018)', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.contains('2 films').should('be.visible');
    expectRefused('cast_vote', "The voting hasn't started yet.");
  });

  it('asks the owner first, then starts only once', () => {
    cy.login('owner');
    openGroup(GROUP);
    cy.getByTestId('start-voting-button').click();
    cy.getByTestId('dialog-cancel').click();
    cy.getByTestId('dialog').should('not.exist');
    cy.getByTestId('voting-status').should('not.exist');

    cy.getByTestId('start-voting-button').click();
    cy.getByTestId('dialog-confirm').click();
    cy.getByTestId('toast').should('have.text', 'Voting has started');
    cy.getByTestId('voting-status').should('be.visible');
    cy.getByTestId('start-voting-button').should('not.exist');
    cy.getByTestId('suggest-film-button').should('not.exist');
    cy.get('[aria-label^="Remove "]').should('not.exist');
    expectRefused('start_voting', 'The voting has already started.');
    expectRefused('start_new_night', "The voting hasn't ended yet.");
  });

  it('shows other members that it started', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.getByTestId('voting-status').should('be.visible');
    cy.contains('2 films').should('be.visible');
    cy.getByTestId('suggest-film-button').should('not.exist');
  });

  it('lets only the owner end the voting (Story_020, AC3)', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.getByTestId('voting-status').should('be.visible');
    cy.getByTestId('end-voting-button').should('not.exist');
    expectRefused('end_voting', 'Only the owner of this group can do that.');
  });

  it('refuses a film from someone with an outdated page, and then shows the voting (AC4)', () => {
    // Only the first answer: this member opened the group just before the voting started
    cy.intercept({ method: 'POST', url: '**/rpc/get_movie_night', times: 1 }, (request) => {
      request.continue((response) => { response.body.phase = 'SUGGESTING'; });
    });
    cy.login('member');
    openGroup(GROUP);

    pickFilm('Rocky', 1976);
    cy.getByTestId('toast').should('have.text', 'This night is no longer open for new films.');
    cy.getByTestId('back-button').filter(':visible').click();

    cy.getByTestId('voting-status').should('be.visible');
    cy.getByTestId('suggest-film-button').should('not.exist');
    cy.contains('2 films').should('be.visible');
  });

  it('saves votes one by one and continues later with the films that are left (Story_018)', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.getByTestId('my-voting').should('have.text', 'You still have to vote on 2 films.');
    cy.getByTestId('voting-progress').should('have.text', 'Done voting: 0 of 2 members');
    cy.getByTestId('vote-button').click();
    vote('Heat', 'no');
    cy.getByTestId('voting-film').should('contain.text', 'Film 2 of 2').and('contain.text', 'Alien');

    cy.getByTestId('back-button').filter(':visible').click();
    cy.getByTestId('my-voting').should('have.text', 'You still have to vote on 1 film.');

    cy.reload();
    cy.getByTestId('vote-button').click();
    vote('Alien', 'yes');
    cy.contains("You're done.").should('be.visible');
    cy.getByTestId('back-to-group-button').click();
    cy.getByTestId('my-voting').should('have.text', "You're done.");
    cy.getByTestId('voting-progress').should('have.text', 'Done voting: 1 of 2 members');
    cy.getByTestId('vote-button').should('not.exist');
  });

  it("keeps a film when a vote can't be saved, and the last vote shows the winner (Story_018, Story_019)", () => {
    cy.login('owner');
    openGroup(GROUP);
    // The member has voted already, but nobody sees yes votes before the end (BR-VOTE-004)
    cy.wait('@night')
      .its('response.body.films')
      .should((films) => {
        expect(films.map((film: { yesVotes: number | null }) => film.yesVotes)).to.deep.equal([null, null]);
      });
    cy.getByTestId('vote-button').click();
    // Not `forceNetworkError`: the browser itself sends a request again after a broken connection
    cy.intercept({ method: 'POST', url: '**/rpc/cast_vote', times: 1 }, { statusCode: 500, body: {} });

    vote('Heat', 'yes');
    cy.getByTestId('toast').should('have.text', 'Something went wrong. Check your connection and try again.');
    cy.getByTestId('voting-film').should('contain.text', 'Film 1 of 2');

    vote('Heat', 'yes');
    cy.getByTestId('voting-film').should('contain.text', 'Film 2 of 2');

    // The last missing vote. It is saved, but its answer gets lost (R-47)
    cy.intercept({ method: 'POST', url: '**/rpc/cast_vote', times: 1 }, (request) => {
      request.continue((response) => { response.send({ statusCode: 500, body: {} }); });
    }).as('lostAnswer');
    vote('Alien', 'yes');
    cy.wait('@lostAnswer').its('response.statusCode').should('equal', 500);
    cy.getByTestId('winner').should('contain.text', 'Alien').and('contain.text', '2 yes votes');
    cy.getByTestId('vote-yes-button').should('not.exist');
  });

  it('shows everyone the same winner, and refuses votes after the end (Story_019)', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.getByTestId('winner').should('contain.text', 'Alien').and('contain.text', '2 yes votes');
    cy.contains('[data-testid^="film-"]', 'Heat').should('contain.text', '1 yes vote');
    cy.getByTestId('voting-status').should('not.exist');
    cy.getByTestId('vote-button').should('not.exist');
    cy.getByTestId('suggest-film-button').should('not.exist');
    expectRefused('cast_vote', 'The voting has ended.');
  });

  it('keeps votes secret, and refuses someone who left the group (Story_018)', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.wait('@night').then(({ request, response }) => {
      const { apikey, authorization } = request.headers;
      // The owner voted yes on Heat; the member's answer has their own no, and only the number of yes votes
      const heat = response?.body.films.find((film: { title: string }) => film.title === 'Heat');
      expect(heat.myVote).to.equal(false);
      expect(heat.yesVotes).to.equal(1);
      expect(response?.body.films[0].id).to.equal(response?.body.winnerId);

      cy.request({
        url: request.url.replace('rpc/get_movie_night', 'movie_votes'),
        headers: { apikey, authorization },
        failOnStatusCode: false,
      })
        .its('status')
        .should('equal', 403);

      cy.getByTestId('group-menu-button').click();
      cy.getByTestId('menu-leave').click();
      cy.getByTestId('dialog-confirm').click();
      cy.location('pathname').should('not.include', '/group/');
      cy.request({
        method: 'POST',
        url: request.url.replace('get_movie_night', 'cast_vote'),
        headers: { apikey, authorization },
        body: { target_suggestion: heat.id, wants_to_watch: true },
        failOnStatusCode: false,
      })
        .its('body.message')
        .should('equal', 'You are not a member of this group.');
    });
  });

  it('picks one winner after a tie, which stays the same (Story_019, AC3)', () => {
    voteAlone(`${GROUP} tie`, 'yes');
    cy.getByTestId('winner')
      .should('contain.text', '1 yes vote')
      .and('contain.text', 'It was a tie, so one film was picked at random.')
      .invoke('text')
      .then((text) => {
        // Only the title: the icon that replaces a missing poster counts as text too
        const title = text.includes('Heat') ? 'Heat' : 'Alien';
        cy.reload();
        cy.getByTestId('winner').should('contain.text', title);
        cy.getByTestId('back-to-group-button').click();
        cy.getByTestId('winner').filter(':visible').should('contain.text', title);
      });
  });

  it('has no winner when nobody said yes (Story_019, AC4)', () => {
    voteAlone(`${GROUP} nobody`, 'no');
    cy.getByTestId('winner').should('contain.text', 'No winner.');
    cy.getByTestId('back-to-group-button').click();
    cy.getByTestId('winner').filter(':visible').should('contain.text', 'No winner.');
    cy.contains('2 films').should('be.visible');
  });

  it('counts the votes given so far when the owner ends the voting early (Story_020, AC1)', () => {
    const name = `${GROUP} early`;
    cy.login('owner');
    cy.startGroup(name);
    pickFilm('Heat', 1995);
    pickFilm('Alien', 1979);
    joinAsMember();
    cy.login('owner');
    openGroup(name);
    cy.getByTestId('start-voting-button').click();
    cy.getByTestId('dialog-confirm').click();
    cy.getByTestId('vote-button').click();
    vote('Heat', 'yes');
    cy.getByTestId('voting-film').should('contain.text', 'Alien');
    cy.getByTestId('back-button').filter(':visible').click();

    cy.getByTestId('end-voting-button').click();
    cy.getByTestId('dialog').should('contain.text', "2 members haven't finished voting.");
    cy.getByTestId('dialog-confirm').click();

    cy.getByTestId('toast').should('have.text', 'Voting has ended');
    cy.getByTestId('winner').should('contain.text', 'Heat').and('contain.text', '1 yes vote');
    cy.getByTestId('end-voting-button').should('not.exist');
    // Ending it twice could pick another winner after a tie
    expectRefused('end_voting', 'The voting has already ended.');
  });

  it('lets only the owner start a new night (Story_021, AC3)', () => {
    cy.login('member');
    openGroup(`${GROUP} early`);
    cy.getByTestId('winner').should('be.visible');
    cy.getByTestId('new-night-button').should('not.exist');
    expectRefused('start_new_night', 'Only the owner of this group can do that.');
  });

  it('starts an empty night after the result, only once (Story_021, AC1, AC2, AC4)', () => {
    cy.login('owner');
    openGroup(`${GROUP} early`);
    cy.getByTestId('new-night-button').click();
    cy.getByTestId('dialog-confirm').click();
    cy.getByTestId('toast').should('have.text', 'New night started');
    cy.contains('No films yet.').should('be.visible');
    cy.getByTestId('winner').should('not.exist');

    // The same film as in the last night
    pickFilm('Heat', 1995);
    cy.contains('1 film').should('be.visible');
    expectRefused('start_new_night', 'A new night has already started.');

    cy.login('member');
    openGroup(`${GROUP} early`);
    cy.contains('1 film').should('be.visible');
    cy.contains('Heat').should('be.visible');
    cy.getByTestId('winner').should('not.exist');
    cy.getByTestId('suggest-film-button').should('be.visible');

    // Other groups keep their result
    cy.login('owner');
    openGroup(`${GROUP} nobody`);
    cy.getByTestId('winner').should('contain.text', 'No winner.');
  });

  it('votes by swiping, but not with a short swipe (Story_022, AC1, AC2)', () => {
    const name = `${GROUP} swipe`;
    cy.login('owner');
    cy.startGroup(name);
    pickFilm('Heat', 1995);
    pickFilm('Alien', 1979);
    cy.getByTestId('start-voting-button').click();
    cy.getByTestId('dialog-confirm').click();
    cy.getByTestId('vote-button').click();

    cy.intercept('POST', '**/rpc/cast_vote').as('vote');
    swipe('Heat', 60);
    cy.getByTestId('voting-film').should('contain.text', 'Heat');
    cy.get('@vote.all').should('have.length', 0);
    swipe('Heat', -150);
    swipe('Alien', 150);

    cy.getByTestId('winner').should('contain.text', 'Alien').and('contain.text', '1 yes vote');
    cy.get('@vote.all').should('have.length', 2);
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test group for both accounts', () => {
    cy.removeTestGroups('owner');
    cy.removeTestGroups('member');
  });
});

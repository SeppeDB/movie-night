import { joinAsMember, openGroup, pickFilm } from '../support/groupPage';
import { TEST_GROUP_PREFIX } from '../support/testData';

const GROUP = `${TEST_GROUP_PREFIX}Voting`;
const FILMS_NEEDED = 'You need at least 2 films to start voting.';

/**
 * Asks the database directly to start the voting, without the app, and checks why it is refused.
 * Uses the login and the night of the first `@night` request in the test.
 */
function expectStartRefused(message: string) {
  cy.wait('@night').then(({ request, response }) => {
    const { apikey, authorization } = request.headers;
    cy.request({
      method: 'POST',
      url: request.url.replace('get_movie_night', 'start_voting'),
      headers: { apikey, authorization },
      body: { target_night: response?.body.id },
      failOnStatusCode: false,
    })
      .its('body.message')
      .should('equal', message);
  });
}

/** Starting the voting for a group's night, with the rules of the database (Story_017, NFR-TEST-003). */
describe('Starting the voting', () => {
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
    expectStartRefused(FILMS_NEEDED);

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
    expectStartRefused('Only the owner of this group can do that.');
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
    expectStartRefused('The voting has already started.');
  });

  it('shows other members that it started', () => {
    cy.login('member');
    openGroup(GROUP);
    cy.getByTestId('voting-status').should('be.visible');
    cy.contains('2 films').should('be.visible');
    cy.getByTestId('suggest-film-button').should('not.exist');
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

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test group for both accounts', () => {
    cy.removeTestGroups('owner');
    cy.removeTestGroups('member');
  });
});

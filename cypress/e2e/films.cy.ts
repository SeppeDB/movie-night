import { TEST_GROUP_PREFIX } from '../support/testData';

/** Searching for films from a group page (Story_015, NFR-TEST-003). */
describe('Finding a film', () => {
  it('finds a well-known film, only for logged-in users', () => {
    cy.intercept('POST', '**/functions/v1/search-films').as('search');
    cy.login('owner');
    cy.startGroup(`${TEST_GROUP_PREFIX}Film`);
    cy.getByTestId('suggest-film-button').click();

    cy.getByTestId('film-input').type('The Godfather');

    cy.contains('[data-testid^="film-"]', '1972').should('contain.text', 'The Godfather');

    // The key is public, so someone without a login has it too; it must not be enough (R-33)
    cy.wait('@search').then(({ request }) => {
      const key = String(request.headers.apikey);
      cy.request({
        method: 'POST',
        url: request.url,
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        body: { query: 'The Godfather' },
        failOnStatusCode: false,
      })
        .its('status')
        .should('equal', 401);
    });
  });

  it('says so when no films were found', () => {
    cy.login('owner');
    cy.contains('[data-testid^="group-"]', `${TEST_GROUP_PREFIX}Film`).click();
    cy.getByTestId('suggest-film-button').click();

    cy.getByTestId('film-input').type('qzxwvkjqzxwvkj');

    cy.contains('No films found.').should('be.visible');
  });

  it('names TMDB on the Settings tab, with a link that opens in a new tab (D-7)', () => {
    cy.login('owner');
    cy.getByTestId('tab-settings').click();

    cy.getByTestId('film-source-notice')
      .should('have.prop', 'tagName', 'A')
      .and('have.attr', 'target', '_blank');
    cy.getByTestId('film-source-notice').should('have.attr', 'href', 'https://www.themoviedb.org');
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test group', () => {
    cy.removeTestGroups('owner');
  });
});

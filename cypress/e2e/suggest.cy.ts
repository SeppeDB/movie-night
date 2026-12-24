import { TEST_GROUP_PREFIX } from '../support/testData';

const GROUP = `${TEST_GROUP_PREFIX}Suggest`;

/** Searches for a film from the open group page and picks the one from that year. */
function pickFilm(title: string, year: number) {
  cy.getByTestId('suggest-film-button').filter(':visible').click();
  cy.getByTestId('film-input').type(title);
  cy.contains('[data-testid^="film-"]:visible', `${title}${year}`).click();
}

/** Removes a film from the open group page and waits until the dialog is gone. */
function removeFilm(title: string) {
  cy.get(`[aria-label="Remove ${title}"]`).filter(':visible').click();
  cy.getByTestId('dialog-confirm').click();
  cy.getByTestId('toast').should('have.text', `${title} was removed`);
  cy.get(`[aria-label="Remove ${title}"]`).should('not.exist');
  cy.getByTestId('dialog').should('not.exist');
}

function openGroup() {
  cy.contains('[data-testid^="group-"]', GROUP).click();
}

/** Suggesting films for a group's night, with the rules of the database (Story_016, NFR-TEST-003). */
describe('Suggesting films', () => {
  it('starts with an empty night and adds up to 3 films, each only once', () => {
    cy.login('owner');
    cy.startGroup(GROUP);
    cy.contains('No films yet.').should('be.visible');

    pickFilm('Heat', 1995);
    cy.contains('1 film').should('be.visible');
    cy.contains('1995 · suggested by you').should('be.visible');

    pickFilm('Heat', 1995);
    cy.getByTestId('toast').should('have.text', 'This film is already in the list.');
    cy.getByTestId('back-button').filter(':visible').click();

    pickFilm('Alien', 1979);
    cy.contains('2 films').should('be.visible');
    pickFilm('Jaws', 1975);
    cy.contains('3 films').should('be.visible');

    pickFilm('Rocky', 1976);
    cy.getByTestId('toast').should('have.text', "You already suggested 3 films. That's the maximum.");
  });

  it('refuses someone who is not in the group', () => {
    cy.login('owner');
    openGroup();
    cy.location('pathname')
      .should('include', '/group/')
      .then((pathname) => {
        const groupPath = pathname.slice(pathname.indexOf('/group/'));
        cy.login('member');
        cy.intercept('POST', '**/rpc/get_movie_night').as('night');

        cy.visit(groupPath);
        cy.wait('@night').then(({ request, response }) => {
          expect(response?.body.message).to.equal('You are not a member of this group.');

          // The tables themselves are closed too, also for someone who is logged in (R-40)
          const { apikey, authorization } = request.headers;
          ['movie_nights', 'movie_suggestions'].forEach((table) => {
            cy.request({
              url: request.url.replace('rpc/get_movie_night', table),
              headers: { apikey, authorization },
              failOnStatusCode: false,
            })
              .its('status')
              .should('equal', 403);
          });
        });
        cy.getByTestId('suggest-film-button').should('not.exist');

        cy.visit(`${groupPath}/suggest`);
        cy.getByTestId('film-input').type('Rocky');
        cy.contains('[data-testid^="film-"]', 'Rocky1976').click();
        cy.getByTestId('toast').should('have.text', 'You are not a member of this group.');
      });
  });

  it('shows the films to other members, who can add their own', () => {
    cy.login('owner');
    openGroup();
    cy.getByTestId('group-menu-button').click();
    cy.getByTestId('menu-invite').click();
    cy.getByTestId('invite-code')
      .invoke('text')
      .then((code) => {
        cy.login('member');
        cy.submitInviteCode(code);
      });
    cy.waitForSheetToClose();
    cy.contains('3 films').should('be.visible');
    cy.contains('1979 · suggested by').should('be.visible').and('not.have.text', '1979 · suggested by you');

    pickFilm('Rocky', 1976);

    cy.contains('4 films').should('be.visible');
    cy.contains('1976 · suggested by you').should('be.visible');
  });

  it('stays where the member went when adding a film is slow (R-37)', () => {
    cy.login('member');
    openGroup();
    cy.intercept('POST', '**/rpc/suggest_film', (request) => {
      request.on('response', (response) => { response.setDelay(2000); });
    }).as('suggest');
    pickFilm('Aliens', 1986);
    cy.getByTestId('back-button').filter(':visible').click();
    cy.getByTestId('suggest-film-button').should('be.visible');
    cy.getByTestId('back-button').filter(':visible').click();
    cy.getByTestId('fab').should('be.visible');

    cy.wait('@suggest').its('response.statusCode').should('be.lessThan', 300);

    // There is nothing on screen to wait for: the page must not change
    cy.wait(500);
    cy.location('pathname').should('not.include', '/group/');
  });

  it('lets members remove only their own films (Story_026)', () => {
    cy.intercept('POST', '**/rpc/get_movie_night').as('night');
    cy.login('member');
    openGroup();
    cy.contains('5 films').should('be.visible');
    cy.get('[aria-label^="Remove "]').should('have.length', 2);

    // A direct request for a film of the owner is refused too
    cy.wait('@night').then(({ request, response }) => {
      const { apikey, authorization } = request.headers;
      const heat = response?.body.films.find((film: { title: string }) => film.title === 'Heat');
      cy.request({
        method: 'POST',
        url: request.url.replace('get_movie_night', 'remove_suggestion'),
        headers: { apikey, authorization },
        body: { target_suggestion: heat.id },
        failOnStatusCode: false,
      })
        .its('body.message')
        .should('equal', 'You can only remove your own films.');
    });

    removeFilm('Rocky');
    cy.contains('4 films').should('be.visible');
  });

  it('lets the owner remove any film, and makes room for another one (Story_026)', () => {
    cy.login('owner');
    openGroup();
    removeFilm('Aliens');
    cy.contains('3 films').should('be.visible');

    // The owner had 3 films, the maximum
    removeFilm('Jaws');
    pickFilm('Rocky', 1976);
    cy.contains('1976 · suggested by you').should('be.visible');
    cy.contains('3 films').should('be.visible');
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test group for both accounts', () => {
    cy.removeTestGroups('owner');
    cy.removeTestGroups('member');
  });
});

import { openGroup, openMembers } from '../support/groupPage';
import { TEST_GROUP_PREFIX } from '../support/testData';

/** Reading groups and logging out without a connection (Story_006 to Story_008, NFR-TEST-001). */
describe('Offline', () => {
  const GROUP_NAME = `${TEST_GROUP_PREFIX}Offline`;

  /** Makes the browser say that it is offline or online. */
  const setOnline = (page: Window, isOnline: boolean) => {
    Object.defineProperty(page.navigator, 'onLine', { value: isOnline, configurable: true });
    page.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
  };
  const visitOffline = (path: string) => cy.visit(path, { onBeforeLoad: (page) => setOnline(page, false) });

  before(() => {
    cy.removeTestGroups('owner');
    cy.login('owner');
    cy.startGroup(GROUP_NAME);
  });

  it('shows the groups that were loaded before, says why nothing can be changed, and comes back online', () => {
    cy.login('owner');
    openGroup(GROUP_NAME);
    cy.getByTestId('suggest-film-button').should('be.visible');

    visitOffline('/');
    cy.getByTestId('offline-banner').should('be.visible');
    cy.getByTestId('fab').click();
    cy.getByTestId('toast').should('contain.text', "You're offline");
    openGroup(GROUP_NAME);
    cy.getByTestId('group-title').should('contain.text', GROUP_NAME);
    openMembers();
    cy.get('[data-testid^="member-"]').should('have.length', 1);
    cy.getByTestId('back-button').filter(':visible').click();
    cy.getByTestId('suggest-film-button').click();
    cy.getByTestId('toast').should('contain.text', "You're offline");

    cy.window().then((page) => setOnline(page, true));
    cy.getByTestId('offline-banner').should('not.exist');
    cy.getByTestId('suggest-film-button').click();
    cy.getByTestId('film-input').should('be.visible');
  });

  it('logs out offline and leaves nothing behind in the browser', () => {
    cy.login('owner');
    cy.contains('[data-testid^="group-"]', GROUP_NAME).should('be.visible');

    visitOffline('/settings');
    cy.getByTestId('logout-button').click();
    cy.getByTestId('login-button').should('be.visible');
    cy.window().should((page) => {
      const leftovers = Object.keys(page.localStorage).filter((key) => /^(cache:|sb-)/.test(key));
      expect(leftovers).to.deep.equal([]);
    });

    cy.visit('/');
    cy.getByTestId('login-button').should('be.visible');
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test group', () => {
    cy.removeTestGroups('owner');
  });
});

import { getAccount, TEST_GROUP_PREFIX, type Account } from './testData';

declare global {
  namespace Cypress {
    interface Chainable {
      /** Selects elements by the `testID` they have in the app. */
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>;
      /** Fills in the login form and submits it. The password is kept out of the log. */
      submitLogin(email: string, password: string): Chainable<void>;
      /** Logs in with a test account and opens the Groups tab. Reuses the login between tests. */
      login(account: Account): Chainable<void>;
      /** Starts a group through the "+" sheet and ends on its page. */
      startGroup(name: string): Chainable<void>;
      /** Waits until a bottom sheet has slid away. Until then it takes the focus from other fields. */
      waitForSheetToClose(): Chainable<void>;
      /** Submits an invite code through the "+" sheet. An empty code is submitted as is. */
      submitInviteCode(code: string): Chainable<void>;
      /** Deletes (or leaves) every group of the account whose name starts with `E2E `. */
      removeTestGroups(account: Account): Chainable<void>;
    }
  }
}

// A query instead of a normal command, so that Cypress looks the element up again while it waits
Cypress.Commands.addQuery('getByTestId', (testId) => {
  // `cy.now` has no precise type; for 'get' it returns the function that looks up the element
  const find = cy.now('get', `[data-testid="${testId}"]`) as (subject: unknown) => JQuery<HTMLElement>;
  return (subject) => find(subject);
});

/**
 * Waits until React handles an element. The page first shows the login form as plain HTML;
 * text typed before the app has taken over is lost.
 */
function waitUntilInteractive(testId: string) {
  cy.getByTestId(testId).should(($element) => {
    const isInteractive = Object.keys($element[0]).some((key) => key.startsWith('__reactProps$'));
    expect(isInteractive, `${testId} is interactive`).to.equal(true);
  });
}

Cypress.Commands.add('submitLogin', (email, password) => {
  waitUntilInteractive('email-input');
  cy.getByTestId('email-input').type(email);
  cy.getByTestId('password-input').type(password, { log: false, parseSpecialCharSequences: false });
  cy.getByTestId('login-button').click();
});

Cypress.Commands.add('login', (account) => {
  const { email, password } = getAccount(account);
  cy.session(account, () => {
    cy.visit('/login');
    cy.submitLogin(email, password);
    cy.getByTestId('fab').should('be.visible');
  });
  cy.visit('/');
  cy.getByTestId('fab').should('be.visible');
});

Cypress.Commands.add('waitForSheetToClose', () => {
  cy.getByTestId('bottom-sheet').should('not.exist');
});

Cypress.Commands.add('startGroup', (name) => {
  cy.getByTestId('fab').click();
  cy.getByTestId('start-group-option').click();
  cy.getByTestId('group-input').type(name);
  cy.getByTestId('group-submit-button').click();
  cy.getByTestId('group-title').should('contain.text', name);
  cy.waitForSheetToClose();
});

Cypress.Commands.add('submitInviteCode', (code) => {
  cy.getByTestId('fab').click();
  cy.getByTestId('join-group-option').click();
  if (code !== '') cy.getByTestId('group-input').type(code);
  cy.getByTestId('group-submit-button').click();
});

/**
 * Removes the first test group on the Groups tab and repeats until none is left.
 * An owner deletes the group; a member can only leave it.
 */
function removeNextTestGroup() {
  cy.getByTestId('fab').should('be.visible');
  cy.getByTestId('loading-state').should('not.exist');
  cy.getByTestId('error-message').should('not.exist');
  cy.get('body').then(($body) => {
    const testGroups = $body
      .find('[data-testid^="group-"]')
      .filter((_index, row) => (row.textContent ?? '').startsWith(TEST_GROUP_PREFIX));
    if (testGroups.length === 0) return;

    cy.wrap(testGroups.first()).click();
    cy.getByTestId('group-menu-button').click();
    cy.getByTestId('menu-leave').should('be.visible');
    cy.get('[data-testid="menu-delete"], [data-testid="menu-leave"]').last().click();
    cy.getByTestId('dialog-confirm').click();
    cy.location('pathname').should('not.include', '/group/');
    cy.visit('/');
    removeNextTestGroup();
  });
}

Cypress.Commands.add('removeTestGroups', (account) => {
  cy.login(account);
  removeNextTestGroup();
});

import { getAccount } from '../support/testData';

/** Logging in and out in the browser (Story_011, Story_012, NFR-TEST-001). */
describe('Logging in and out', () => {
  beforeEach(() => {
    cy.visit('/login');
  });

  it('logs in, stays logged in after a refresh, and logs out', () => {
    const { email, password } = getAccount('owner');

    cy.submitLogin(email, password);
    cy.getByTestId('fab').should('be.visible');

    cy.reload();
    cy.getByTestId('fab').should('be.visible');

    cy.getByTestId('tab-settings').click();
    cy.getByTestId('logout-button').click();
    cy.getByTestId('login-button').should('be.visible');

    cy.visit('/');
    cy.getByTestId('login-button').should('be.visible');
  });

  it('shows an error for a wrong password', () => {
    cy.submitLogin(getAccount('owner').email, 'wrong-password');

    cy.contains('Invalid login credentials').should('be.visible');
    cy.location('pathname').should('include', '/login');
  });
});

import { TEST_GROUP_PREFIX } from '../support/testData';

/** Starting and joining a group on the Groups tab (Story_012, NFR-TEST-001). */
describe('Groups', () => {
  const removeAllTestGroups = () => {
    cy.removeTestGroups('owner');
    cy.removeTestGroups('member');
  };

  // Leftovers of a run that was stopped halfway
  before(removeAllTestGroups);

  it('starts a group and shows it on the Groups tab', () => {
    const name = `${TEST_GROUP_PREFIX}Start`;
    cy.login('owner');

    cy.startGroup(name);
    cy.get('[data-testid^="member-"]').should('have.length', 1);
    cy.getByTestId('owner-crown').should('be.visible');

    cy.getByTestId('back-button').click();
    cy.getByTestId('group-title').should('not.exist');
    cy.contains('[data-testid^="group-"]', name).should('be.visible');
  });

  it('joins a group with its invite code', () => {
    const name = `${TEST_GROUP_PREFIX}Join`;
    cy.login('owner');
    cy.startGroup(name);
    cy.getByTestId('group-menu-button').click();
    cy.getByTestId('menu-invite').click();

    cy.getByTestId('invite-code')
      .invoke('text')
      .should('match', /^[A-Z2-9]{6}$/)
      .then((code) => {
        cy.login('member');
        cy.submitInviteCode(code);
      });

    cy.getByTestId('group-title').should('contain.text', name);
    cy.get('[data-testid^="member-"]').should('have.length', 2);
  });

  it('asks for a name when starting a group without one', () => {
    cy.login('owner');
    cy.getByTestId('fab').click();
    cy.getByTestId('start-group-option').click();
    cy.getByTestId('group-submit-button').click();

    cy.contains('Give your group a name.').should('be.visible');
  });

  it('asks for an invite code when it is empty', () => {
    cy.login('member');
    cy.submitInviteCode('');

    cy.contains('Enter an invite code.').should('be.visible');
  });

  it('shows an error for an unknown invite code', () => {
    cy.login('member');
    // Invite codes never contain a 0, so this one can't exist
    cy.submitInviteCode('000000');

    cy.contains('No group found with code 000000.').should('be.visible');
  });

  // A test instead of an `after` hook: Cypress doesn't wait for pages in a hook after a failed test (D-5)
  it('cleans up: removes the test groups', removeAllTestGroups);
});

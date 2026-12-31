import { joinAsMember, openGroup, openMembers, pickFilm } from '../support/groupPage';
import { TEST_GROUP_PREFIX } from '../support/testData';

/** Every control needs a name that a screen reader can read (Story_029, AC1). */
describe('Screen reader labels', () => {
  // Without the two invisible elements that keep the focus inside an open sheet
  const controls = 'button, a, input, [role="button"], [role="tab"], [role="menuitem"], [role="link"], [tabindex="0"]:not([role="presentation"])';

  /** The label, or else the text without the characters that draw an icon. */
  const nameOf = (element: Element) =>
    element.getAttribute('aria-label') ?? (element.textContent ?? '').replace(/[\uD800-\uF8FF\s]/g, '');

  const checkNames = () => {
    cy.get(controls).should(($controls) => {
      const nameless = $controls.toArray().filter((element) => nameOf(element) === '');
      expect(nameless.map((element) => element.outerHTML).join('\n'), 'controls without a name').to.equal('');
    });
  };

  /** Taps beside the sheet. */
  const closeSheet = () => {
    cy.get('[role="button"][aria-label="Close"]').click('top');
    cy.waitForSheetToClose();
  };

  const removeTestGroups = () => {
    cy.removeTestGroups('owner');
    cy.removeTestGroups('member');
  };
  before(removeTestGroups);

  it('has a name for every control on every screen', () => {
    cy.visit('/login');
    cy.getByTestId('login-button').should('be.visible');
    checkNames();

    cy.login('owner');
    cy.getByTestId('tab-groups').should('have.attr', 'aria-selected', 'true');
    checkNames();
    cy.getByTestId('tab-settings').should('have.attr', 'aria-selected', 'false').click();
    cy.getByTestId('logout-button').should('be.visible');
    cy.getByTestId('tab-settings').should('have.attr', 'aria-selected', 'true');
    checkNames();
    cy.getByTestId('tab-groups').click();
    cy.getByTestId('fab').click();
    cy.getByTestId('start-group-option').should('be.visible');
    checkNames();
    cy.getByTestId('start-group-option').click();
    cy.getByTestId('group-submit-button').should('be.visible');
    checkNames();
  });

  it('has a name for every control of a group', () => {
    cy.login('owner');
    cy.startGroup(`${TEST_GROUP_PREFIX}Labels`);
    checkNames();
    cy.getByTestId('group-menu-button').click();
    cy.getByTestId('menu-invite').should('be.visible');
    cy.get('[role="dialog"][aria-label="Menu"]').should('exist');
    checkNames();
    cy.getByTestId('menu-invite').click();
    cy.getByTestId('share-button').should('be.visible');
    cy.get('[role="dialog"][aria-label="Invite friends"]').should('exist');
    checkNames();
    closeSheet();
    cy.getByTestId('suggest-film-button').click();
    cy.getByTestId('film-input').should('be.visible');
    checkNames();
  });

  it('has a name for every control of a movie night (R-88)', () => {
    const group = `${TEST_GROUP_PREFIX}Night`;
    cy.login('owner');
    cy.startGroup(group);
    joinAsMember();
    cy.login('owner');
    openGroup(group);

    openMembers();
    cy.get('[role="button"][data-testid^="member-"], button[data-testid^="member-"]').click();
    cy.getByTestId('make-owner-option').should('be.visible');
    checkNames();
    closeSheet();
    cy.getByTestId('back-button').filter(':visible').click();

    pickFilm('Alien', 1979);
    cy.getByTestId('suggest-film-button').filter(':visible').click();
    cy.getByTestId('film-input').type('Heat');
    cy.get('[data-testid^="film-"]:visible').contains('Heat').should('be.visible');
    checkNames();
    cy.contains('[data-testid^="film-"]:visible', 'Heat1995').click();

    cy.getByTestId('start-voting-button').click();
    cy.getByTestId('dialog-confirm').should('be.visible');
    checkNames();
    cy.getByTestId('dialog-confirm').click();
    cy.getByTestId('vote-button').click();
    cy.getByTestId('vote-yes-button').should('be.visible');
    checkNames();
  });

  it('cleans up: removes the test groups', removeTestGroups);
});

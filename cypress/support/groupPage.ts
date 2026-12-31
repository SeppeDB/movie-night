/** Steps on the group page, shared by the tests of a movie night (Story_016, Story_017). */

/** Opens a group from the Groups tab. */
export function openGroup(name: string) {
  cy.contains('[data-testid^="group-"]', name).click();
}

/** Opens the member list from the group page (REF-002). */
export function openMembers() {
  cy.getByTestId('members-button').filter(':visible').click();
}

/** Searches for a film from the open group page and picks the one from that year. */
export function pickFilm(title: string, year: number) {
  cy.getByTestId('suggest-film-button').filter(':visible').click();
  cy.getByTestId('film-input').type(title);
  cy.contains('[data-testid^="film-"]:visible', `${title}${year}`).click();
}

/** Lets the member join the group that is open for the owner. The member is then logged in, on the group page. */
export function joinAsMember() {
  cy.getByTestId('group-menu-button').click();
  cy.getByTestId('menu-invite').click();
  cy.getByTestId('invite-code')
    .invoke('text')
    .then((code) => {
      cy.login('member');
      cy.submitInviteCode(code);
    });
  cy.waitForSheetToClose();
}

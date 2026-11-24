describe('Portfolio management', () => {
  it('guides a new user from the empty state to the first portfolio', () => {
    cy.mockApi({ portfolios: [] });
    cy.login();
    cy.visit('/');
    cy.wait('@getPortfolios');

    cy.findByText("You don't have any portfolios yet").should('be.visible');
    cy.findByRole('button', { name: 'Create portfolio' }).click();

    cy.findByRole('dialog', { name: 'New portfolio' }).within(() => {
      cy.findByRole('button', { name: 'Create' }).should('be.disabled');
      // Enter submits – no mouse needed
      cy.findByRole('textbox', { name: 'Portfolio name' }).should('be.focused').type('Retirement{enter}');
    });

    cy.wait('@createPortfolio').its('request.body').should('deep.equal', { name: 'Retirement' });
    cy.findByRole('alert').should('contain.text', 'Portfolio created');
    cy.findByRole('dialog').should('not.exist');
    cy.findByRole('heading', { level: 3, name: 'Retirement' }).should('be.visible');
  });

  it('trims the name and ignores blank submissions', () => {
    cy.mockApi({ portfolios: [] });
    cy.login();
    cy.visit('/');

    cy.findByRole('button', { name: 'New Portfolio' }).click();
    cy.findByRole('textbox', { name: 'Portfolio name' }).type('   {enter}');
    cy.findByRole('dialog', { name: 'New portfolio' }).should('be.visible');

    cy.findByRole('textbox', { name: 'Portfolio name' }).clear().type('  Kids  ');
    cy.findByRole('button', { name: 'Create' }).click();
    cy.wait('@createPortfolio').its('request.body.name').should('eq', 'Kids');
  });

  it('asks for confirmation before deleting and can be cancelled', () => {
    cy.mockApi();
    cy.login();
    cy.visit('/');
    cy.wait('@getPortfolios');

    cy.findByRole('button', { name: 'Delete portfolio: Emergency fund' }).click();
    cy.findByRole('alertdialog', { name: 'Delete portfolio?' }).within(() => {
      cy.findByRole('button', { name: 'Cancel' }).should('be.focused').click();
    });
    cy.findByRole('alertdialog').should('not.exist');
    cy.findByRole('heading', { level: 3, name: 'Emergency fund' }).should('be.visible');

    cy.findByRole('button', { name: 'Delete portfolio: Emergency fund' }).click();
    cy.findByRole('alertdialog').within(() => cy.findByRole('button', { name: 'Confirm' }).click());

    cy.wait('@deletePortfolio').its('request.url').should('match', /\/portfolios\/p-cash$/);
    cy.findByRole('alert').should('contain.text', 'Portfolio deleted');
    cy.findByRole('heading', { level: 3, name: 'Emergency fund' }).should('not.exist');
  });

  it('rolls the optimistic delete back when the API fails', () => {
    cy.mockApi();
    cy.intercept('DELETE', `${Cypress.env('apiUrl')}/portfolios/*`, { statusCode: 500, body: {} }).as('deleteFails');
    cy.login();
    cy.visit('/');
    cy.wait('@getPortfolios');

    cy.findByRole('button', { name: 'Delete portfolio: Emergency fund' }).click();
    cy.findByRole('alertdialog').within(() => cy.findByRole('button', { name: 'Confirm' }).click());

    cy.wait('@deleteFails');
    cy.findByRole('alert').should('contain.text', 'Something went wrong');
    cy.findByRole('heading', { level: 3, name: 'Emergency fund' }).should('be.visible');
  });

  it('shows an error when the API is unreachable', () => {
    cy.intercept('GET', `${Cypress.env('apiUrl')}/portfolios`, { forceNetworkError: true }).as('down');
    cy.login();
    cy.visit('/');
    cy.findByText('API connection error').should('be.visible');
  });
});

describe('Settings', () => {
  beforeEach(() => {
    cy.mockApi();
    cy.login();
    cy.visit('/');
    cy.wait('@getPortfolios');
  });

  const openSettings = () => {
    cy.findByRole('button', { name: 'Open settings' }).should('have.attr', 'aria-expanded', 'false').click();
    return cy.findByRole('dialog', { name: 'Settings' });
  };

  it('converts values to the selected currency', () => {
    openSettings().within(() => {
      cy.findByRole('combobox', { name: /Currency/ }).click();
    });
    cy.findByRole('option', { name: /EUR/ }).click();

    cy.wait('@getExchangeRate').its('request.url').should('include', 'to=EUR');
    cy.get('body').type('{esc}');

    // 0.1 BTC * 50 000 USD * 0.9 = 4 500 EUR
    cy.findByRole('table', { name: 'All assets' }).should('contain.text', '4500.00 €');
  });

  it('switches language and remembers it after reload', () => {
    openSettings();
    // Accessible names change with the language, so query outside of `within` (queries re-run on retry)
    cy.findByRole('button', { name: /Polski/ }).click();
    cy.findByRole('dialog', { name: 'Ustawienia' }).should('be.visible');
    cy.get('html').should('have.attr', 'lang', 'pl');

    cy.reload();
    cy.findByRole('button', { name: 'Otwórz ustawienia' }).should('be.visible');
    cy.findByRole('table', { name: 'Wszystkie aktywa' }).should('be.visible');
  });

  it('reorders dashboard panels', () => {
    openSettings().within(() => {
      cy.findByRole('button', { name: 'Move up: Portfolios' }).click();
      cy.findByRole('button', { name: 'Move up: Portfolios' }).click();
      cy.findByRole('button', { name: 'Move up: Portfolios' }).should('be.disabled');
    });
    cy.get('body').type('{esc}');

    // Portfolios section is now rendered before the chart
    cy.findByRole('region', { name: 'My Portfolios' }).then(($portfolios) => {
      cy.findByRole('region', { name: 'Asset Allocation' }).then(($chart) => {
        const order = $portfolios[0].compareDocumentPosition($chart[0]);
        expect(order & Node.DOCUMENT_POSITION_FOLLOWING).to.be.greaterThan(0);
      });
    });
  });

  it('logs the user out', () => {
    openSettings().within(() => cy.findByRole('button', { name: 'Log out' }).click());
    cy.location('pathname').should('eq', '/login');
  });

  it('has no WCAG A/AA violations in the settings drawer', () => {
    openSettings().should('be.visible');
    cy.checkPageA11y('[role="dialog"]');
  });
});

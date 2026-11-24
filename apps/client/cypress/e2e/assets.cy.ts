describe('Asset management', () => {
  beforeEach(() => {
    cy.mockApi();
    cy.login();
    cy.visit('/');
    cy.wait('@getPortfolios');
    cy.findByRole('region', { name: 'My Portfolios' }).within(() => {
      cy.findAllByRole('button', { name: 'Manage' }).first().click();
    });
  });

  const dialog = () => cy.findByRole('dialog', { name: /Long-term growth/ });

  it('adds a new asset using symbol search', () => {
    dialog().within(() => {
      cy.findByRole('button', { name: 'Add' }).should('be.disabled');

      cy.findByRole('combobox', { name: 'Type' }).click();
    });
    cy.findByRole('option', { name: 'Crypto' }).click();

    dialog().within(() => {
      cy.findByRole('combobox', { name: /^Asset/ }).type('eth');
    });
    cy.wait('@searchSymbols').its('request.url').should('include', 'type=CRYPTO');
    cy.findByRole('option', { name: 'ETH – Ethereum' }).click();

    dialog().within(() => {
      cy.findByRole('spinbutton', { name: /^Amount/ }).type('2.5');
      cy.findByRole('textbox', { name: /^Description/ }).type('Staking');
      cy.findByRole('button', { name: 'Add' }).should('be.enabled').click();
    });

    cy.wait('@addAsset').its('request.body').should('deep.include', {
      type: 'CRYPTO',
      symbol: 'ETH',
      amount: 2.5,
      description: 'Staking',
    });
    cy.findByRole('alert').should('contain.text', 'Asset added');

    dialog().within(() => {
      cy.findByRole('table', { name: 'Assets in portfolio' }).within(() => {
        cy.findByRole('cell', { name: 'ETH' }).should('be.visible');
        cy.findByRole('cell', { name: 'Staking' }).should('be.visible');
      });
      // form is reset after a successful submit
      cy.findByRole('spinbutton', { name: /^Amount/ }).should('have.value', '');
    });
  });

  it('edits an existing asset', () => {
    dialog().within(() => {
      cy.findByRole('button', { name: 'Edit: AAPL' }).click();
      cy.findByText('Edit asset').should('exist');
      cy.findByRole('spinbutton', { name: /^Amount/ }).should('have.value', '10').clear().type('12');
      cy.findByRole('button', { name: 'Change' }).click();
    });

    cy.wait('@updateAsset').then(({ request }) => {
      expect(request.url).to.match(/\/portfolios\/p-growth\/assets\/a-aapl$/);
      expect(request.body).to.include({ symbol: 'AAPL', amount: 12 });
    });
    cy.findByRole('alert').should('contain.text', 'Asset updated');
    dialog().within(() => cy.findByText('Add asset').should('exist'));
  });

  it('deletes an asset after confirmation', () => {
    dialog().within(() => cy.findByRole('button', { name: 'Delete: BTC' }).click());
    cy.findByRole('alertdialog', { name: 'Delete asset?' }).within(() =>
      cy.findByRole('button', { name: 'Confirm' }).click(),
    );

    cy.wait('@deleteAsset');
    cy.findByRole('alert').should('contain.text', 'Asset deleted');
    dialog().within(() => cy.findByRole('button', { name: 'Delete: BTC' }).should('not.exist'));
  });

  it('closes with Escape and returns to the dashboard', () => {
    dialog().should('be.visible');
    cy.get('body').type('{esc}');
    cy.findByRole('dialog').should('not.exist');
  });

  it('has no WCAG A/AA violations in the manage dialog', () => {
    dialog().should('be.visible');
    cy.checkPageA11y('[role="dialog"]');
  });
});

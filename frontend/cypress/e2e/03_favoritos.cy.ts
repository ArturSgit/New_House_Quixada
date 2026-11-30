/**
 * cypress/e2e/03_favoritos.cy.ts
 * -----------------------------------------
 * Testa o sistema de favoritos do estudante (RF013):
 *   - Favoritar um imóvel a partir do catálogo
 *   - Visualizar a lista de favoritos
 *   - Remover um imóvel dos favoritos
 *   - Rota de favoritos bloqueada para não autenticados
 */

describe('Favoritos (RF013)', () => {
  const CARD = 'div.card.p-0.overflow-hidden';
  beforeEach(() => {
    cy.loginAs('student');
    cy.visit('/catalogo');
  });

  it('CT-FAV-01 | favoritar um imóvel adiciona à lista de favoritos', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.intercept('POST', '**/api/favorites/**').as('addFav');
    cy.wait('@getRooms');

    cy.get('button[aria-label="Favoritar"]').first().then(($btn) => {
      if ($btn.text().trim() === '♡') {
        cy.wrap($btn).click();
        cy.wait('@addFav').its('response.statusCode').should('eq', 201);
      }
    });

    cy.visit('/favoritos');
    cy.get(CARD).should('have.length.greaterThan', 0);
  });

  it('CT-FAV-02 | ícone de favorito fica destacado após favoritar', () => {
    cy.intercept('GET', '**/api/rooms**').as('getRooms');
    cy.wait('@getRooms');

    cy.get('button[aria-label="Favoritar"]').first().as('btnFav');
    cy.get('@btnFav').then(($btn) => {
      if ($btn.text().trim() === '♡') cy.wrap($btn).click();
    });
    cy.get('@btnFav').should('contain.text', '♥');
  });

  it('CT-FAV-03 | remover imóvel dos favoritos o tira da lista', () => {
    cy.intercept('DELETE', '**/api/favorites/**').as('removeFav');
    cy.visit('/favoritos');
    cy.get('button[aria-label="Favoritar"]').first().click();
    cy.wait('@removeFav').its('response.statusCode').should('eq', 200);
    cy.get('body').should(($body) => {
      const noCards = $body.find(CARD).length === 0;
      const emptyState = /nenhum favorito/i.test($body.text());
      expect(noCards || emptyState).to.be.true;
    });
  });

  it('CT-FAV-04 | página de favoritos sem login redireciona para /login', () => {
    cy.window().then((win) => win.sessionStorage.clear());
    cy.visit('/favoritos');
    cy.url().should('include', '/login');
  });

  it('CT-FAV-05 | favoritos exibem foto, título e valor do imóvel', () => {
    cy.visit('/favoritos');
    cy.get('body').then(($body) => {
      if ($body.find(CARD).length > 0) {
        cy.get(CARD).first().within(() => {
          cy.get('img').should('exist');
          cy.get('a').should('not.be.empty');
          cy.get('.text-lg.font-bold').should('contain.text', 'R$');
        });
      }
    });
  });
});

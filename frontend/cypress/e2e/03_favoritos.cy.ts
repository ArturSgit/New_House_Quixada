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

  const MOCK_ROOM = {
    id: '11111111-1111-1111-1111-111111111111',
    titulo: 'Kitnet Centro',
    nome: 'Quarto 1',
    tipoImovel: 'Kitnet',
    tipoVaga: 'INDIVIDUAL',
    valorMensal: 550,
    status: 'ATIVO',
    bairro: 'Centro',
    contasInclusas: ['Água'],
    tags: ['Casa Silenciosa'],
    foto: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    verificado: true,
    avaliacaoMedia: null,
    totalAvaliacoes: 0,
  };

  beforeEach(() => {
    cy.loginAs('student');
    cy.intercept('GET', '**/api/rooms*', { body: [MOCK_ROOM] }).as('getRooms');
    cy.intercept('GET', '**/api/favorites/ids', { body: [] }).as('getFavIds');
  });

  it('CT-FAV-01 | favoritar um imóvel adiciona à lista de favoritos', () => {
    cy.intercept('POST', '**/api/favorites/*', { statusCode: 201, body: { ok: true } }).as('addFav');
    cy.intercept('GET', '**/api/favorites', { body: [MOCK_ROOM] }).as('getFavs');

    cy.visit('/catalogo');
    cy.wait('@getRooms');
    cy.get('button[aria-label="Favoritar"]').first().click();
    cy.wait('@addFav').its('response.statusCode').should('eq', 201);

    cy.visit('/favoritos');
    cy.wait('@getFavs');
    cy.get(CARD).should('have.length.greaterThan', 0);
  });

  it('CT-FAV-02 | ícone de favorito fica destacado após favoritar', () => {
    cy.intercept('POST', '**/api/favorites/*', { statusCode: 201, body: { ok: true } }).as('addFav');

    cy.visit('/catalogo');
    cy.wait('@getRooms');
    cy.get('button[aria-label="Favoritar"]').first().as('btnFav');
    cy.get('@btnFav').click();
    cy.wait('@addFav');
    cy.get('@btnFav').should('contain.text', '♥');
  });

  it('CT-FAV-03 | remover imóvel dos favoritos o tira da lista', () => {
    let favList = [MOCK_ROOM];
    cy.intercept('GET', '**/api/favorites', (req) => req.reply({ body: favList })).as('getFavs');
    cy.intercept('DELETE', '**/api/favorites/*', (req) => {
      favList = [];
      req.reply({ statusCode: 200, body: { ok: true } });
    }).as('removeFav');

    cy.visit('/favoritos');
    cy.wait('@getFavs');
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
    cy.intercept('GET', '**/api/favorites', { body: [MOCK_ROOM] }).as('getFavs');
    cy.visit('/favoritos');
    cy.wait('@getFavs');
    cy.get(CARD).first().within(() => {
      cy.get('img').should('exist');
      cy.get('a').should('not.be.empty');
      cy.get('.text-lg.font-bold').should('contain.text', 'R$');
    });
  });
});

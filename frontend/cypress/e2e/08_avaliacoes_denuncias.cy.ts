/**
 * cypress/e2e/08_avaliacoes_denuncias.cy.ts
 * -----------------------------------------
 * Testa avaliações bidirecionais e denúncias (RF019 / RF020 / RF021):
 *   - Estudante denuncia um anúncio suspeito
 *   - Estudante visualiza e envia avaliação de imóvel após moradia encerrada
 *   - Proprietário registra moradia (Stay) e avalia inquilino após encerrar
 */

describe('Avaliações e Denúncias (RF019 / RF020 / RF021)', () => {
  it('CT-REV-01 | usuário pode denunciar um anúncio pelo detalhe do imóvel (RF021)', () => {
    cy.loginAs('student');
    cy.intercept('GET', '**/api/rooms').as('getRooms');
    cy.intercept('POST', '**/api/reports', { statusCode: 201, body: { ok: true } }).as('sendReport');

    cy.visit('/catalogo');
    cy.wait('@getRooms');
    cy.get('[data-testid="property-card"]').first().click();

    cy.get('button').contains(/reportar|denunciar/i).click();
    cy.get('select[name="motivo"], input[name="motivo"]').first().then(($el) => {
      if ($el.is('select')) {
        cy.wrap($el).select(1);
      } else {
        cy.wrap($el).type('Fotos falsas');
      }
    });
    cy.get('button[type="submit"]').contains(/enviar|confirmar|denunciar/i).click();
    cy.wait('@sendReport').its('response.statusCode').should('eq', 201);
  });

  it('CT-REV-02 | estudante vê suas moradias encerradas e pode avaliar imóvel (RF019)', () => {
    cy.loginAs('student');
    cy.intercept('GET', '**/api/stays/mine', {
      body: [
        {
          id: 'stay-encerrada-1',
          imovel: 'República UFC - Quarto 2',
          estudante: 'Estudante Teste',
          status: 'ENCERRADA',
          inicio: '2026-01-10T00:00:00.000Z',
          fim: '2026-06-10T00:00:00.000Z',
          avaliouImovel: false,
          avaliouInquilino: false,
        },
      ],
    }).as('getStays');
    cy.intercept('GET', '**/api/reviews/mine', { body: [] }).as('getReviews');
    cy.intercept('POST', '**/api/reviews/imovel', { statusCode: 201, body: { id: 'rev-1' } }).as('sendReview');

    cy.visit('/avaliacoes');
    cy.wait('@getStays');
    cy.contains('República UFC - Quarto 2').should('exist');
    cy.get('button').contains(/avaliar/i).first().click();
    cy.get('textarea').first().type('Ótima localização e proprietário atencioso.');
    cy.get('button[type="submit"]').contains(/enviar|salvar/i).click();
    cy.wait('@sendReview').its('response.statusCode').should('eq', 201);
  });

  it('CT-REV-03 | proprietário vê moradias encerradas e pode avaliar inquilino (RF020)', () => {
    cy.loginAs('owner');
    cy.intercept('GET', '**/api/stays/mine', {
      body: [
        {
          id: 'stay-encerrada-2',
          imovel: 'Kitnet Centro - Quarto 1',
          estudante: 'Aluno Inquilino',
          status: 'ENCERRADA',
          inicio: '2026-01-10T00:00:00.000Z',
          fim: '2026-06-10T00:00:00.000Z',
          avaliouImovel: false,
          avaliouInquilino: false,
        },
      ],
    }).as('getStays');
    cy.intercept('GET', '**/api/reviews/mine', { body: [] }).as('getReviews');
    cy.intercept('POST', '**/api/reviews/inquilino', { statusCode: 201, body: { id: 'rev-2' } }).as('sendTenantReview');

    cy.visit('/avaliacoes');
    cy.wait('@getStays');
    cy.contains('Aluno Inquilino').should('exist');
    cy.get('button').contains(/avaliar/i).first().click();
    cy.get('textarea').first().type('Inquilino pontual e cuidadoso com o imóvel.');
    cy.get('button[type="submit"]').contains(/enviar|salvar/i).click();
    cy.wait('@sendTenantReview').its('response.statusCode').should('eq', 201);
  });
});

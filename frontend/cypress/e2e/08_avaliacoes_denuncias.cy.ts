/**
 * cypress/e2e/08_avaliacoes_denuncias.cy.ts
 * -----------------------------------------
 * Testa avaliações bidirecionais e denúncias (RF019 / RF020 / RF021):
 *   - Estudante denuncia um anúncio suspeito pelo detalhe do imóvel
 *   - Estudante visualiza e envia avaliação de imóvel após moradia encerrada
 *   - Proprietário avalia inquilino após moradia encerrada em /proprietario
 */

describe('Avaliações e Denúncias (RF019 / RF020 / RF021)', () => {
  const ROOM_ID = '11111111-1111-1111-1111-111111111111';

  const MOCK_DETAIL = {
    id: ROOM_ID,
    titulo: 'Kitnet Centro',
    nome: 'Quarto 1',
    tipoImovel: 'Kitnet',
    tipoVaga: 'INDIVIDUAL',
    valorMensal: 550,
    status: 'ATIVO',
    bairro: 'Centro',
    endereco: 'Rua das Flores',
    numero: '10',
    cep: '63900-000',
    latitude: -4.9701,
    longitude: -39.0154,
    contasInclusas: ['Água'],
    tags: [],
    regras: [],
    especificacoes: {},
    fotos: {},
    owner: { id: 'owner-1', nome: 'Proprietário Teste', verificado: true },
    avaliacaoMedia: null,
    avaliacoes: [],
  };

  it('CT-REV-01 | usuário pode denunciar um anúncio pelo detalhe do imóvel (RF021)', () => {
    cy.loginAs('student');
    cy.intercept('GET', `**/api/rooms/${ROOM_ID}`, { body: MOCK_DETAIL }).as('getRoom');
    cy.intercept('GET', '**/api/rooms*', { body: [] });
    cy.intercept('POST', '**/api/reports', { statusCode: 201, body: { ok: true } }).as('sendReport');

    cy.visit(`/imoveis/${ROOM_ID}`);
    cy.wait('@authMe');
    cy.wait('@getRoom');

    cy.contains('button', 'Reportar Anúncio').click();
    cy.get('textarea').first().type('As fotos não correspondem ao imóvel real.');
    cy.contains('button', 'Enviar Denúncia').click();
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
    cy.contains('button', 'Avaliar imóvel').click();
    cy.get('textarea').first().type('Ótima localização e proprietário atencioso.');
    cy.contains('button', 'Enviar avaliação').click();
    cy.wait('@sendReview').its('response.statusCode').should('eq', 201);
  });

  it('CT-REV-03 | proprietário vê moradias encerradas e pode avaliar inquilino (RF020)', () => {
    cy.loginAs('owner');
    cy.intercept('GET', '**/api/properties/mine', { body: [] });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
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
    cy.intercept('POST', '**/api/reviews/inquilino', { statusCode: 201, body: { id: 'rev-2' } }).as('sendTenantReview');

    cy.visit('/proprietario');
    cy.wait('@getStays');
    cy.contains('Aluno Inquilino').should('exist');
    cy.contains('button', 'Avaliar Inquilino').click();
    cy.get('textarea').first().type('Inquilino pontual e cuidadoso com o imóvel.');
    cy.contains('button', 'Publicar Avaliação').click();
    cy.wait('@sendTenantReview').its('response.statusCode').should('eq', 201);
  });
});

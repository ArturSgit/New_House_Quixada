/**
 * cypress/e2e/06_proprietario.cy.ts
 * -----------------------------------------
 * Testa o painel e fluxos do proprietário:
 *   - Acesso ao dashboard e listagem de anúncios
 *   - Formulário de novo imóvel e aviso de não verificado (RF006 / RF007)
 *   - Alternância Disponível ↔ Alugado (RF009)
 *   - Exclusão de anúncio com confirmação
 */

const MOCK_ROOMS = [
  {
    id: 'room-prop-1',
    titulo: 'Casa Central - Quarto 1',
    tipoVaga: 'INDIVIDUAL',
    valorMensal: 650,
    status: 'ATIVO',
    motivoRejeicao: null,
  },
];

describe('Painel do Proprietário', () => {
  beforeEach(() => cy.loginAs('owner'));

  it('CT-PROP-01 | dashboard do proprietário lista seus quartos', () => {
    cy.intercept('GET', '**/api/properties/mine', { body: MOCK_ROOMS }).as('getMine');
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });

    cy.visit('/proprietario');
    cy.wait('@getMine').its('response.statusCode').should('eq', 200);
    cy.contains('Casa Central - Quarto 1').should('exist');
  });

  it('CT-PROP-02 | cada quarto exibe título, valor e status', () => {
    cy.intercept('GET', '**/api/properties/mine', { body: MOCK_ROOMS });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });

    cy.visit('/proprietario');
    cy.get('tbody tr').first().within(() => {
      cy.contains('Casa Central - Quarto 1').should('exist');
      cy.contains('R$').should('exist');
      cy.contains('Disponível').should('exist');
    });
  });

  it('CT-PROP-03 | formulário de novo imóvel carrega com campos principais', () => {
    cy.visit('/proprietario/novo');
    cy.contains('label', /t[ií]tulo/i).should('exist');
    cy.get('select').first().should('exist');
  });

  it('CT-PROP-04 | submissão sem fotos obrigatórias exibe erro (RF007)', () => {
    cy.intercept('GET', '**/api/auth/me', {
      body: { id: 'owner-1', nome: 'Proprietário Verificado', role: 'PROPRIETARIO', statusVerificacao: 'VERIFICADO' },
    });
    cy.visit('/proprietario/novo');

    cy.contains('button', /publicar|enviar|cadastrar/i).click();
    cy.contains(/obrigat[oó]rio|preencha|foto/i).should('exist');
  });

  it('CT-PROP-05 | proprietário não verificado vê aviso no dashboard', () => {
    cy.intercept('GET', '**/api/auth/me', {
      body: { id: 'owner-1', nome: 'Proprietário Pendente', role: 'PROPRIETARIO', statusVerificacao: 'EM_ANALISE' },
    });
    cy.intercept('GET', '**/api/properties/mine', { body: [] });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });

    cy.visit('/proprietario');
    cy.contains(/seu cadastro ainda n[aã]o foi verificado/i).should('exist');
  });

  it('CT-PROP-06 | proprietário visualiza KPIs de anúncios ativos e visitas pendentes', () => {
    cy.intercept('GET', '**/api/properties/mine', { body: MOCK_ROOMS });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });

    cy.visit('/proprietario');
    cy.contains('Anúncios ativos').should('exist');
    cy.contains('Visitas pendentes').should('exist');
  });

  it('CT-PROP-07 | marcar quarto como "Alugado" envia PATCH com status ALUGADO', () => {
    cy.intercept('GET', '**/api/properties/mine', { body: MOCK_ROOMS });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });
    cy.intercept('PATCH', '**/api/rooms/room-prop-1/status', {
      body: { ...MOCK_ROOMS[0], status: 'ALUGADO' },
    }).as('updateStatus');

    cy.visit('/proprietario');
    cy.contains('button', 'Marcar como Alugado').click();
    cy.wait('@updateStatus').its('request.body.status').should('eq', 'ALUGADO');
  });

  it('CT-PROP-08 | excluir um quarto envia DELETE após confirmação', () => {
    cy.intercept('GET', '**/api/properties/mine', { body: MOCK_ROOMS });
    cy.intercept('GET', '**/api/visits/mine', { body: [] });
    cy.intercept('GET', '**/api/stays/mine', { body: [] });
    cy.intercept('DELETE', '**/api/rooms/room-prop-1', { body: { ok: true } }).as('deleteRoom');

    cy.visit('/proprietario');
    cy.window().then((win) => cy.stub(win, 'confirm').returns(true));
    cy.contains('button', 'Excluir').click();
    cy.wait('@deleteRoom').its('response.statusCode').should('eq', 200);
  });
});

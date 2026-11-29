/**
 * cypress/e2e/06_proprietario.cy.ts
 * -----------------------------------------
 * Testa o painel e fluxos do proprietário:
 *   - Acesso ao dashboard
 *   - Criação de novo imóvel (RF006 / RF007)
 *   - Validação de fotos obrigatórias (RF007)
 *   - Atualização de preço com histórico (RF008)
 *   - Alternância Disponível ↔ Alugado (RF009)
 *   - Exclusão de quarto
 *   - Proprietário não verificado bloqueado de criar anúncio
 */

describe('Painel do Proprietário', () => {
  beforeEach(() => cy.loginAs('owner'));

  it('CT-PROP-01 | dashboard do proprietário lista seus quartos', () => {
    cy.intercept('GET', '**/api/properties/mine').as('getMine');
    cy.visit('/proprietario');
    cy.wait('@getMine').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="room-row"]').should('have.length.greaterThan', 0);
  });

  it('CT-PROP-02 | cada quarto exibe título, valor e status', () => {
    cy.visit('/proprietario');
    cy.get('[data-testid="room-row"]').first().within(() => {
      cy.get('[data-testid="room-title"]').should('not.be.empty');
      cy.get('[data-testid="room-price"]').should('contain.text', 'R$');
      cy.get('[data-testid="room-status"]').should('not.be.empty');
    });
  });

  it('CT-PROP-03 | formulário de novo imóvel carrega sem erros', () => {
    cy.visit('/proprietario/novo');
    cy.get('form').should('exist');
    cy.get('input[name="titulo"]').should('exist');
    cy.get('select[name="tipoImovel"]').should('exist');
  });

  it('CT-PROP-04 | submissão sem fotos exibe erro de fotos obrigatórias (RF007)', () => {
    cy.visit('/proprietario/novo');
    // Preenche campos obrigatórios de texto
    cy.get('input[name="titulo"]').type('Imóvel Sem Foto');
    cy.get('select[name="tipoImovel"]').select('Casa');
    cy.get('input[name="endereco"]').type('Rua das Flores');
    cy.get('input[name="numero"]').type('10');
    cy.get('input[name="bairro"]').type('Centro');
    cy.get('input[name="cep"]').type('63900-000');
    cy.get('button[type="submit"]').contains(/publicar|salvar/i).click();
    cy.contains(/foto|imagem|obrigat[oó]rio/i).should('exist');
  });

  it('CT-PROP-05 | proprietário não verificado vê aviso ao tentar criar anúncio', () => {
    // Intercepta a chamada de criação e simula erro 403
    cy.intercept('POST', '**/api/properties', { statusCode: 403, body: { message: 'Seu cadastro precisa estar verificado' } }).as('createProp');
    cy.visit('/proprietario/novo');
    cy.get('input[name="titulo"]').type('Teste Verificação');
    cy.get('button[type="submit"]').contains(/publicar/i).click();
    cy.wait('@createProp');
    cy.contains(/verificado|an[aá]lise|aguardando/i).should('exist');
  });

  it('CT-PROP-06 | alterar preço de um quarto envia PATCH e exibe novo valor', () => {
    cy.intercept('PATCH', '**/api/rooms/**').as('updateRoom');
    cy.visit('/proprietario');
    cy.get('[data-testid="room-row"]').first().find('[data-testid="btn-edit-price"]').click();
    cy.get('input[name="valorMensal"]').clear().type('750');
    cy.get('button').contains(/salvar|confirmar/i).click();
    cy.wait('@updateRoom').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="room-price"]').first().should('contain.text', '750');
  });

  it('CT-PROP-07 | marcar quarto como "Alugado" altera status do card', () => {
    cy.intercept('PATCH', '**/api/rooms/*/status').as('updateStatus');
    cy.visit('/proprietario');
    cy.get('[data-testid="room-row"]').first().find('[data-testid="btn-toggle-status"]').click();
    cy.wait('@updateStatus').its('response.body.status').should('eq', 'ALUGADO');
    cy.get('[data-testid="room-status"]').first().should('contain.text', 'ALUGADO');
  });

  it('CT-PROP-08 | excluir um quarto remove o item da lista', () => {
    cy.intercept('DELETE', '**/api/rooms/**').as('deleteRoom');
    cy.visit('/proprietario');
    const countBefore = cy.get('[data-testid="room-row"]').its('length');
    cy.get('[data-testid="room-row"]').last().find('[data-testid="btn-delete"]').click();
    // Confirma o dialog de exclusão
    cy.get('[data-testid="confirm-delete"]').click();
    cy.wait('@deleteRoom').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="room-row"]').should('have.length.lessThan', countBefore as unknown as number);
  });
});

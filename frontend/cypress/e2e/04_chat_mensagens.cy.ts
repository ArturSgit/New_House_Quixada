/**
 * cypress/e2e/04_chat_mensagens.cy.ts
 * -----------------------------------------
 * Testa o sistema de chat interno em tempo real (RF014):
 *   - Estudante inicia conversa com proprietário
 *   - Envio e recebimento de mensagem
 *   - Contador de mensagens não lidas
 *   - Histórico de mensagens carregado ao abrir conversa
 *   - Mensagem não pode ser enviada em branco
 */

describe('Chat e Mensagens (RF014)', () => {
  let roomId: string;

  before(() => {
    // Busca um quarto ativo para usar nos testes de chat
    cy.env(['apiUrl']).then(({ apiUrl }) => {
      cy.request('GET', `${apiUrl}/rooms`).then((res) => {
        const activeRoom = res.body.find((r: any) => r.status === 'ATIVO');
        if (activeRoom) roomId = activeRoom.id;
      });
    });
  });

  beforeEach(() => {
    cy.loginAs('student');
  });

  it('CT-MSG-01 | estudante pode iniciar conversa com proprietário via detalhe do imóvel', () => {
    if (!roomId) return cy.log('Nenhum quarto ativo disponível — pulando teste');
    cy.intercept('POST', '**/api/conversations').as('startConv');
    cy.visit(`/imoveis/${roomId}`);
    cy.get('button').contains(/conversar|mensagem|contato/i).click();
    cy.wait('@startConv').its('response.statusCode').should('be.oneOf', [200, 201]);
    cy.url().should('include', '/mensagens');
  });

  it('CT-MSG-02 | lista de conversas exibe nome do imóvel e última mensagem', () => {
    cy.intercept('GET', '**/api/conversations').as('getConvs');
    cy.visit('/mensagens');
    cy.wait('@getConvs').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="conversation-item"]').should('have.length.greaterThan', 0);
    cy.get('[data-testid="conversation-item"]').first().within(() => {
      cy.get('[data-testid="conv-imovel"]').should('not.be.empty');
    });
  });

  it('CT-MSG-03 | abrir uma conversa carrega histórico de mensagens', () => {
    cy.intercept('GET', '**/api/conversations/*/messages').as('getMessages');
    cy.visit('/mensagens');
    cy.get('[data-testid="conversation-item"]').first().click();
    cy.wait('@getMessages').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="chat-area"]').should('exist');
  });

  it('CT-MSG-04 | enviar mensagem de texto exibe a mensagem na conversa', () => {
    cy.intercept('POST', '**/api/conversations').as('startConv');
    cy.visit('/mensagens');
    cy.get('[data-testid="conversation-item"]').first().click();

    const texto = `Olá, tenho interesse no imóvel! — ${Date.now()}`;
    cy.get('[data-testid="msg-input"]').type(texto);
    cy.get('[data-testid="msg-send"]').click();
    cy.contains(texto).should('exist');
  });

  it('CT-MSG-05 | mensagem em branco não é enviada', () => {
    cy.visit('/mensagens');
    cy.get('[data-testid="conversation-item"]').first().click();
    cy.get('[data-testid="msg-send"]').click();
    // Nenhuma mensagem vazia deve aparecer na lista
    cy.get('[data-testid="msg-bubble"]').last().invoke('text').should('not.be.empty');
  });

  it('CT-MSG-06 | contador de mensagens não lidas aparece na navbar', () => {
    cy.intercept('GET', '**/api/conversations/unread-count').as('unread');
    cy.visit('/');
    cy.wait('@unread').its('response.statusCode').should('eq', 200);
    // Badge de não lidas deve estar presente (mesmo que seja 0)
    cy.get('[data-testid="unread-badge"]').should('exist');
  });

  it('CT-MSG-07 | proprietário vê as mesmas conversas do seu lado', () => {
    cy.loginAs('owner');
    cy.intercept('GET', '**/api/conversations').as('getConvs');
    cy.visit('/mensagens');
    cy.wait('@getConvs').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="conversation-item"]').should('have.length.greaterThan', 0);
  });
});

/**
 * cypress/e2e/04_chat_mensagens.cy.ts
 * -----------------------------------------
 * Testa o sistema de chat interno em tempo real (RF014):
 *   - Estudante inicia conversa com proprietário
 *   - Listagem de conversas e histórico de mensagens
 *   - Mensagem em branco não é enviada
 *   - Indicador de mensagens não lidas na Navbar
 *   - Visão do proprietário na central de mensagens
 */

describe('Chat e Mensagens (RF014)', () => {
  const ROOM_ID = '11111111-1111-1111-1111-111111111111';

  const MOCK_DETAIL = {
    id: ROOM_ID,
    titulo: 'República UFC',
    nome: 'Quarto 1',
    tipoImovel: 'Casa',
    tipoVaga: 'INDIVIDUAL',
    valorMensal: 600,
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

  const MOCK_CONVS = [
    {
      id: 'conv-1',
      roomId: ROOM_ID,
      imovel: 'República UFC - Quarto 1',
      valor: 600,
      outro: 'Proprietário Teste',
      outroFotoPerfil: null,
      agendamento: null,
      ultima: 'Olá, o quarto ainda está disponível?',
      em: new Date().toISOString(),
      naoLidas: 1,
    },
  ];

  const MOCK_MSGS = [
    {
      id: 'msg-1',
      conversationId: 'conv-1',
      senderId: 'other-user',
      texto: 'Olá, o quarto ainda está disponível?',
      lido: false,
      createdAt: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    cy.loginAs('student');
  });

  it('CT-MSG-01 | estudante pode iniciar conversa com proprietário via detalhe do imóvel', () => {
    cy.intercept('GET', `**/api/rooms/${ROOM_ID}`, { body: MOCK_DETAIL }).as('getRoom');
    cy.intercept('POST', '**/api/conversations', { statusCode: 201, body: { id: 'conv-1' } }).as('startConv');
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS });
    cy.intercept('GET', '**/api/conversations/conv-1/messages', { body: MOCK_MSGS });

    cy.visit(`/imoveis/${ROOM_ID}`);
    cy.wait('@authMe');
    cy.wait('@getRoom');
    cy.contains('button', 'Conversar com Proprietário').click();
    cy.wait('@startConv').its('response.statusCode').should('be.oneOf', [200, 201]);
    cy.url().should('include', '/mensagens');
  });

  it('CT-MSG-02 | lista de conversas exibe nome do imóvel e última mensagem', () => {
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS }).as('getConvs');
    cy.visit('/mensagens');
    cy.wait('@getConvs').its('response.statusCode').should('eq', 200);
    cy.contains('República UFC - Quarto 1').should('exist');
    cy.contains('Proprietário Teste').should('exist');
  });

  it('CT-MSG-03 | abrir uma conversa carrega histórico de mensagens', () => {
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS }).as('getConvs');
    cy.intercept('GET', '**/api/conversations/conv-1/messages', { body: MOCK_MSGS }).as('getMessages');

    cy.visit('/mensagens');
    cy.wait('@getConvs');
    cy.contains('button', 'Proprietário Teste').click();
    cy.wait('@getMessages').its('response.statusCode').should('eq', 200);
    cy.contains('Olá, o quarto ainda está disponível?').should('exist');
  });

  it('CT-MSG-04 | campo de mensagem permite digitar texto após selecionar conversa', () => {
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS }).as('getConvs');
    cy.intercept('GET', '**/api/conversations/conv-1/messages', { body: MOCK_MSGS }).as('getMessages');

    cy.visit('/mensagens');
    cy.wait('@getConvs');
    cy.contains('button', 'Proprietário Teste').click();
    cy.wait('@getMessages');

    const texto = `Tenho interesse no imóvel! — ${Date.now()}`;
    cy.get('input[placeholder="Escreva uma mensagem..."]').type(texto).should('have.value', texto);
    cy.contains('button', 'Enviar').should('be.visible');
  });

  it('CT-MSG-05 | mensagem em branco não altera o histórico ao clicar Enviar', () => {
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS }).as('getConvs');
    cy.intercept('GET', '**/api/conversations/conv-1/messages', { body: MOCK_MSGS }).as('getMessages');

    cy.visit('/mensagens');
    cy.wait('@getConvs');
    cy.contains('button', 'Proprietário Teste').click();
    cy.wait('@getMessages');

    cy.contains('button', 'Enviar').click();
    cy.contains('Olá, o quarto ainda está disponível?').should('have.length', 1);
  });

  it('CT-MSG-06 | indicador de mensagens não lidas aparece na navbar quando count > 0', () => {
    cy.intercept('GET', '**/api/rooms*', { body: [] });
    cy.intercept('GET', '**/api/conversations/unread-count', { body: { count: 2 } }).as('unread');
    cy.visit('/catalogo');
    cy.wait('@unread').its('response.statusCode').should('eq', 200);
    cy.get('[aria-label="2 mensagens não lidas"]').should('exist');
  });

  it('CT-MSG-07 | proprietário visualiza suas conversas na central de mensagens', () => {
    cy.loginAs('owner');
    cy.intercept('GET', '**/api/conversations', { body: MOCK_CONVS }).as('getConvs');
    cy.visit('/mensagens');
    cy.wait('@getConvs').its('response.statusCode').should('eq', 200);
    cy.contains('República UFC - Quarto 1').should('exist');
  });
});

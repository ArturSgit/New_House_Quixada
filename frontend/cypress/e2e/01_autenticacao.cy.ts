/**
 * cypress/e2e/01_autenticacao.cy.ts
 * -----------------------------------------
 * Testa todos os fluxos de autenticação:
 *   - Cadastro de estudante (RF001 / RF003)
 *   - Cadastro de proprietário (RF002 / RF003)
 *   - Login com credenciais válidas
 *   - Rejeição de credenciais inválidas (mensagem genérica — RF003)
 *   - Redirecionamento de rota protegida sem login
 *   - Logout
 */

describe('Autenticação', () => {
  const timestamp = Date.now();

  // ── Cadastro ──────────────────────────────────────────────────────────────

  it('CT-AUTH-01 | cadastro de estudante com dados válidos cria conta Em Análise', () => {
    cy.visit('/cadastro');
    cy.get('input[name="nome"]').type('Aluno Cypress');
    cy.get('input[name="email"]').type(`aluno.cypress.${timestamp}@ufc.br`);
    cy.get('input[name="senha"]').type('Senha1234');
    cy.get('select[name="role"], input[value="ESTUDANTE"]').first().click({ force: true });
    cy.get('button[type="submit"]').click();
    // Após o cadastro bem-sucedido, o usuário é autenticado e redirecionado
    cy.url().should('not.include', '/cadastro');
    // O status inicial deve ser EM_ANALISE — badge ou texto deve aparecer na conta
    cy.visit('/conta');
    cy.contains(/em.an[aá]lise/i).should('exist');
  });

  it('CT-AUTH-02 | cadastro de proprietário com dados válidos cria conta Em Análise', () => {
    cy.visit('/cadastro');
    cy.get('input[name="nome"]').type('Proprietário Cypress');
    cy.get('input[name="email"]').type(`prop.cypress.${timestamp}@email.com`);
    cy.get('input[name="senha"]').type('Senha1234');
    cy.get('select[name="role"], input[value="PROPRIETARIO"]').last().click({ force: true });
    cy.get('button[type="submit"]').click();
    cy.url().should('not.include', '/cadastro');
  });

  it('CT-AUTH-03 | cadastro com senha fraca exibe mensagem de validação', () => {
    cy.visit('/cadastro');
    cy.get('input[name="nome"]').type('Usuário Teste');
    cy.get('input[name="email"]').type(`fraco.${timestamp}@ufc.br`);
    cy.get('input[name="senha"]').type('1234');
    cy.get('button[type="submit"]').click();
    cy.contains(/m[ií]nimo|8 caracteres|letras e n[uú]meros/i).should('exist');
    cy.url().should('include', '/cadastro');
  });

  it('CT-AUTH-04 | cadastro com e-mail já cadastrado exibe erro de conflito', () => {
    cy.visit('/cadastro');
    cy.get('input[name="nome"]').type('Duplicado Teste');
    // Usa e-mail que provavelmente já existe
    cy.get('input[name="email"]').type(Cypress.env('studentEmail'));
    cy.get('input[name="senha"]').type('Teste1234');
    cy.get('button[type="submit"]').click();
    cy.contains(/j[aá] cadastrado|e-mail j[aá]/i).should('exist');
  });

  // ── Login ─────────────────────────────────────────────────────────────────

  it('CT-AUTH-05 | login com credenciais válidas redireciona para home', () => {
    cy.loginWithCredentials(Cypress.env('studentEmail'), Cypress.env('studentPassword'));
    cy.url().should('not.include', '/login');
    cy.contains(/cat[aá]logo|bem.vindo|imóveis/i).should('exist');
  });

  it('CT-AUTH-06 | login com senha incorreta exibe mensagem genérica (RF003)', () => {
    cy.visit('/login');
    cy.get('input[type="email"]').type(Cypress.env('studentEmail'));
    cy.get('input[type="password"]').type('senhaErrada99');
    cy.get('button[type="submit"]').click();
    // A mensagem NÃO deve revelar qual campo está incorreto
    cy.contains(/e-mail ou senha inv[aá]lidos/i).should('exist');
    cy.url().should('include', '/login');
  });

  it('CT-AUTH-07 | login com e-mail não cadastrado exibe mensagem genérica', () => {
    cy.visit('/login');
    cy.get('input[type="email"]').type('naoexiste@exemplo.com');
    cy.get('input[type="password"]').type('Qualquer1234');
    cy.get('button[type="submit"]').click();
    cy.contains(/e-mail ou senha inv[aá]lidos/i).should('exist');
  });

  it('CT-AUTH-08 | rota protegida sem token redireciona para login', () => {
    cy.visit('/favoritos');
    cy.url().should('include', '/login');
  });

  it('CT-AUTH-09 | rota de admin sem token ADMIN redireciona ou exibe acesso negado', () => {
    cy.loginAs('student');
    cy.visit('/admin');
    // Pode redirecionar ou mostrar mensagem de acesso negado
    cy.url().then((url) => {
      if (url.includes('/admin')) {
        cy.contains(/acesso negado|n[aã]o autorizado|403/i).should('exist');
      } else {
        expect(url).not.to.include('/admin');
      }
    });
  });

  // ── Logout ────────────────────────────────────────────────────────────────

  it('CT-AUTH-10 | logout limpa sessão e redireciona para login', () => {
    cy.loginAs('student');
    cy.visit('/');
    cy.logout();
    cy.url().should('include', '/login');
    // Token deve ter sido removido do sessionStorage
    cy.window().its('sessionStorage').invoke('getItem', 'nh_token').should('be.null');
  });
});

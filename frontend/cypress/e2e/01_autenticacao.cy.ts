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

  function fillSignupStepOne(name: string, email: string, password: string, role: 'ESTUDANTE' | 'PROPRIETARIO' = 'ESTUDANTE') {
    cy.visit('/cadastro');
    if (role === 'PROPRIETARIO') cy.contains('button', 'Sou Proprietário').click();
    else cy.contains('button', 'Sou Estudante').click();
    cy.contains('label', 'Nome Completo').parent().find('input').type(name);
    cy.contains('label', 'E-mail').parent().find('input').type(email);
    cy.contains('label', 'Criar Senha').parent().find('input').type(password);
  }

  function completeStudentSignup() {
    cy.contains('button', 'Avançar para Etapa 2').click();
    cy.contains('button', 'Avançar para Etapa 3').click();
    cy.contains('label', /Concordo com os Termos de Uso/).find('input').check({ force: true });
    cy.contains('button', 'Finalizar Cadastro').click();
  }

  // ── Cadastro ──────────────────────────────────────────────────────────────

  it('CT-AUTH-01 | cadastro de estudante com dados válidos cria conta Em Análise', () => {
    cy.intercept('POST', '**/api/auth/register', {
      statusCode: 201,
      body: { token: 'cypress-token', user: { role: 'ESTUDANTE', statusVerificacao: 'EM_ANALISE' } },
    }).as('register');

    fillSignupStepOne('Aluno Cypress', `aluno.cypress.${timestamp}@ufc.br`, 'Senha1234');
    completeStudentSignup();
    cy.wait('@register').then(({ request, response }) => {
      expect(request.body.role).to.eq('ESTUDANTE');
      expect(response?.body.user.statusVerificacao).to.eq('EM_ANALISE');
    });
    cy.url().should('include', '/catalogo');
  });

  it('CT-AUTH-02 | cadastro de proprietário com dados válidos cria conta Em Análise', () => {
    cy.intercept('POST', '**/api/auth/register', {
      statusCode: 201,
      body: { token: 'cypress-token', user: { role: 'PROPRIETARIO', statusVerificacao: 'EM_ANALISE' } },
    }).as('register');

    fillSignupStepOne('Proprietário Cypress', `prop.cypress.${timestamp}@email.com`, 'Senha1234', 'PROPRIETARIO');
    cy.contains('button', 'Avançar para Etapa 2').click();
    cy.contains('button', 'Finalizar Cadastro').click();
    cy.wait('@register').its('request.body.role').should('eq', 'PROPRIETARIO');
    cy.url().should('include', '/proprietario');
  });

  it('CT-AUTH-03 | cadastro com senha fraca exibe mensagem de validação', () => {
    fillSignupStepOne('Usuário Teste', `fraco.${timestamp}@ufc.br`, '1234');
    cy.contains('button', 'Avançar para Etapa 2').click();
    cy.contains(/m[ií]nimo|8 caracteres|letras e n[uú]meros/i).should('exist');
    cy.url().should('include', '/cadastro');
  });

  it('CT-AUTH-04 | cadastro com e-mail já cadastrado exibe erro de conflito', () => {
    cy.env(['studentEmail']).then(({ studentEmail }) => {
      cy.intercept('POST', '**/api/auth/register', {
        statusCode: 409,
        body: { message: 'E-mail já cadastrado' },
      }).as('register');

      fillSignupStepOne('Duplicado Teste', studentEmail, 'Teste1234');
      completeStudentSignup();
      cy.wait('@register');
      cy.contains(/j[aá] cadastrado|e-mail j[aá]/i).should('exist');
    });
  });

  // ── Login ─────────────────────────────────────────────────────────────────

  it('CT-AUTH-05 | login com credenciais válidas redireciona para home', () => {
    cy.env(['studentEmail', 'studentPassword']).then(({ studentEmail, studentPassword }) => {
      cy.intercept('POST', '**/api/auth/login', {
        body: { token: 'cypress-token', user: { role: 'ESTUDANTE' } },
      }).as('login');
      cy.intercept('GET', '**/api/auth/me', {
        body: { id: 'student-cypress', nome: 'Aluno Cypress', role: 'ESTUDANTE', token: 'cypress-token' },
      });

      cy.loginWithCredentials(studentEmail, studentPassword);
      cy.wait('@login');
      cy.url().should('include', '/catalogo');
      cy.contains(/cat[aá]logo|bem.vindo|imóveis/i).should('exist');
    });
  });

  it('CT-AUTH-06 | login com senha incorreta exibe mensagem genérica (RF003)', () => {
    cy.env(['studentEmail']).then(({ studentEmail }) => {
      cy.intercept('POST', '**/api/auth/login', {
        statusCode: 401,
        body: { message: 'E-mail ou senha inválidos' },
      });
      cy.visit('/login');
      cy.get('input[type="email"]').type(studentEmail);
      cy.get('input[type="password"]').type('senhaErrada99');
      cy.contains('form button', /^Entrar$/).click();
      cy.contains(/e-mail ou senha inv[aá]lidos/i).should('exist');
      cy.url().should('include', '/login');
    });
  });

  it('CT-AUTH-07 | login com e-mail não cadastrado exibe mensagem genérica', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 401,
      body: { message: 'E-mail ou senha inválidos' },
    });
    cy.visit('/login');
    cy.get('input[type="email"]').type('naoexiste@exemplo.com');
    cy.get('input[type="password"]').type('Qualquer1234');
    cy.contains('form button', /^Entrar$/).click();
    cy.contains(/e-mail ou senha inv[aá]lidos/i).should('exist');
  });

  it('CT-AUTH-08 | rota protegida sem token redireciona para login', () => {
    cy.visit('/favoritos');
    cy.url().should('include', '/login');
  });

  it('CT-AUTH-09 | rota de admin sem token ADMIN redireciona ou exibe acesso negado', () => {
    cy.visit('/admin');
    cy.url().should('include', '/login');
  });

  // ── Logout ────────────────────────────────────────────────────────────────

  it('CT-AUTH-10 | logout limpa sessão e redireciona para login', () => {
    cy.intercept('GET', '**/api/auth/me', {
      body: { id: 'student-cypress', nome: 'Aluno Cypress', role: 'ESTUDANTE', token: 'cypress-token' },
    });
    cy.intercept('GET', '**/api/conversations/unread-count', { body: { count: 0 } });
    cy.visit('/catalogo', {
      onBeforeLoad(win) {
        win.sessionStorage.setItem('nh_token', 'cypress-token');
      },
    });
    cy.contains('button', 'Sair').should('be.visible').click();
    cy.url().should('include', '/login');
    cy.window().its('sessionStorage').invoke('getItem', 'nh_token').should('be.null');
  });
});

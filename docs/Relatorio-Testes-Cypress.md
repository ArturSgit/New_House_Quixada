# Relatório de Testes Cypress

**Projeto:** New House Quixadá
**Data:** 29/11/2026
**Ambiente:** Windows, Node.js 26.13.1, Cypress 16.4.0, Electron 150

## Escopo

Os testes existentes são testes E2E de interface com Cypress, não testes unitários. O repositório contém 8 specs e 55 casos. A spec de autenticação foi executada integralmente; a suíte completa depende do backend, do PostgreSQL e de dados de teste.

## Execução reproduzível

No PowerShell, na pasta do frontend:

```powershell
cd C:\Users\Alice\Desktop\New_House_Quixada\frontend
npm.cmd install
```

Inicie o frontend e o backend em terminais separados. Para desenvolvimento local, o frontend deve estar em `http://localhost:3000` e a API em `http://localhost:3001/api`. O backend também precisa conectar ao PostgreSQL e ter as contas e os dados esperados pelos testes.

Execute todas as specs:

```powershell
npm.cmd run test:e2e
```

Execute somente autenticação:

```powershell
npm.cmd run test:e2e -- --spec cypress/e2e/01_autenticacao.cy.ts --browser electron
```

Com Docker Compose, a API é exposta na porta `3002`:

```powershell
npm.cmd run test:e2e -- --env apiUrl=http://localhost:3002/api
```

## Resultados

| Comando | Resultado |
|---|---|
| `npm.cmd run test:e2e -- --spec cypress/e2e/01_autenticacao.cy.ts --browser electron` | **Passou:** 10 testes, 0 falhas, aproximadamente 21 s |
| `npm.cmd exec -- tsc --noEmit` | **Passou:** sem erros de TypeScript |
| `npm.cmd run build` | **Passou:** build de produção concluído |
| `npm.cmd run test:e2e -- --env apiUrl=http://localhost:3001/api --browser electron` | **Incompleto:** 8 specs detectadas; execução interrompida durante a spec de catálogo porque a API local não estava ativa |

A suíte completa não foi validada. A porta da API `3001` estava fechada; o PostgreSQL estava escutando em `5432`, mas o backend não estava conectado. O log anterior do backend indicava falha de autenticação do usuário `newhouse`. As demais specs também dependem de usuários, imóveis, conversas e visitas disponíveis no banco.

## Erros encontrados e correções

- Cypress não estava declarado no `package.json`; Cypress 16.4.0 foi adicionado às dependências de desenvolvimento e foi criado o script `test:e2e`.
- Cypress 16 removeu `Cypress.env()`. As specs e os comandos reutilizáveis passaram a ler configurações com `cy.env()`.
- Os testes de cadastro usavam seletores e submissão de formulário incompatíveis com a tela real, que é dividida em etapas. A spec foi alinhada ao fluxo da interface e passou a simular as respostas de autenticação.
- O comando de login salvava o token no contexto errado e o seletor de logout apontava para um `data-testid` inexistente. O token agora é aplicado à janela da aplicação e o botão real “Sair” é usado.
- A execução inicial detectou que uma resposta atrasada de `/auth/me` podia restaurar um token depois do logout. `useUser` agora ignora respostas de sessões encerradas ou substituídas.
- Três asserções usavam `.or()`, que não existe no encadeamento Cypress e causava erros de TypeScript. Foram substituídas por asserções de callback.
- A URL padrão da API nos testes foi alinhada ao modo local do Windows (`3001`); a porta `3002` continua disponível como substituição para Docker Compose.

## Observação

Cypress exibiu um aviso de que Electron será descontinuado como navegador de teste em uma versão futura. Isso não impediu a execução da spec validada.

`npm install` também reportou 2 vulnerabilidades nas dependências (1 alta e 1 crítica). Não foi executado `npm audit fix`, pois isso poderia alterar versões fora do escopo desta correção.

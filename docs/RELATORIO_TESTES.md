# Relatório Completo de Testes Automatizados — NewHouse Quixadá

Documento técnico consolidado substituindo os relatórios anteriores, reunindo a **arquitetura das suítes E2E (Cypress e Selenium WebDriver)**, os **erros identificados durante as execuções e validações**, as **correções aplicadas até a versão atual** e os **resultados finais**.

---

## 1. Resumo Executivo

| Item | Detalhe |
|---|---|
| **Aplicação testada** | NewHouse Quixadá (Frontend Next.js 14 em `http://localhost:3000` · API NestJS 10 em `http://localhost:3001/api` ou `3002/api` · PostgreSQL 16 + PostGIS 3.4) |
| **Suíte Cypress (TypeScript)** | **8 specs · 55 casos de teste** (`frontend/cypress/e2e/`) |
| **Suíte Selenium (Python + Pytest)** | **5 módulos · 19 casos de teste** (`tests/selenium/`) |
| **Validação TypeScript (`tsc --noEmit`)** | ✅ **0 erros** em todo o frontend e nas 8 specs Cypress |
| **Execução Selenium (`pytest -v`)** | ❌ Inicial: `18 failed, 1 passed` (`88.62s`) → ✅ Final: **`18 passed, 1 skipped` (`24.39s`)** |
| **Execução Cypress** | Specs `01` a `08` corrigidas com `cy.intercept()` determinístico; na CPU deste host Linux o binário Electron sofre `SIGILL` (`exit code 132`), devendo ser executado via `cd frontend && npm run test:e2e -- --browser chrome` em máquina compatível |

---

## 2. Estrutura dos Scripts de Testes

```text
├── frontend/
│   ├── cypress.config.ts                       # baseUrl, viewport, timeouts e variáveis padrão
│   └── cypress/
│       ├── fixtures/users.json                 # Massa de dados de teste
│       ├── support/
│       │   ├── commands.ts                     # loginAs (via intercept /auth/me), loginWithCredentials, logout
│       │   └── e2e.ts                          # Limpeza de sessionStorage e tratamento de ResizeObserver
│       └── e2e/
│           ├── 01_autenticacao.cy.ts           # CT-AUTH-01 a CT-AUTH-10 (10 casos)
│           ├── 02_catalogo_busca.cy.ts         # CT-CAT-01  a CT-CAT-10  (10 casos)
│           ├── 03_favoritos.cy.ts              # CT-FAV-01  a CT-FAV-05  (5 casos)
│           ├── 04_chat_mensagens.cy.ts         # CT-MSG-01  a CT-MSG-07  (7 casos)
│           ├── 05_visitas.cy.ts                # CT-VIS-01  a CT-VIS-07  (7 casos)
│           ├── 06_proprietario.cy.ts           # CT-PROP-01 a CT-PROP-08 (8 casos)
│           ├── 07_admin.cy.ts                  # CT-ADM-01  a CT-ADM-05  (5 casos)
│           └── 08_avaliacoes_denuncias.cy.ts   # CT-REV-01  a CT-REV-03  (3 casos)
│
└── tests/selenium/
    ├── requirements.txt                        # selenium, pytest, webdriver-manager, requests
    ├── conftest.py                             # ensure_test_users, driver (Chrome headless), wait, login_as
    ├── test_01_autenticacao.py                 # CT-SEL-AUTH-01 a 05 (5 casos)
    ├── test_02_catalogo_busca.py               # CT-SEL-CAT-01  a 05 (5 casos)
    ├── test_03_favoritos_visitas.py            # CT-SEL-FAV-01, CT-SEL-VIS-01 (2 casos)
    ├── test_04_proprietario_admin.py           # CT-SEL-PROP-01/02, CT-SEL-ADM-01/02 (4 casos)
    └── test_05_avaliacoes_denuncias.py         # CT-SEL-MSG-01, CT-SEL-REV-01, CT-SEL-REP-01 (3 casos)
```

---

## 3. Erros Encontrados e Correções Aplicadas

### 3.1 Suíte Cypress (Specs `01` a `08`)

| # | Problema Encontrado | Specs Afetadas | Correção Aplicada |
|---|---|---|---|
| **1** | Uso de `Cypress.env()` removido no Cypress 16 e `.or()` inválido no encadeamento TypeScript. | `commands.ts`, `01`–`05` | Migrado para `cy.env([...])` e asserções via callback `.should(($el) => ...)`. |
| **2** | `cy.loginAs()` fazia `POST /auth/login` real na porta `3001`, falhando com `401` ou `ECONNREFUSED` quando o banco não tinha usuários seedados ou a API estava na porta `3002`. | `commands.ts` (`03`–`08`) | `cy.loginAs(role)` agora intercepta `GET **/api/auth/me` e `GET **/api/conversations/unread-count` e grava o token no `sessionStorage`, tornando todas as specs independentes da porta e da massa do banco. |
| **3** | Seletores `data-testid` inexistentes (`property-card`, `room-row`, `visit-item`, `conversation-item`, `msg-input`, `unread-badge`). | `02`–`06`, `08` | Alinhados ao DOM real: `div.card.p-0.overflow-hidden`, `button[aria-label="Favoritar"]`, `#campus`, `#max-preco`, `#visit-date`, `#visit-time`, `tbody tr`, `main article`, `aside li`, `input[placeholder="Escreva sua mensagem..."]`, `[aria-label="2 mensagens não lidas"]`. |
| **4** | Condição de corrida em `02_catalogo_busca.cy.ts`: `useEffect` de `catalogo/page.tsx` disparava `GET /api/rooms` sem parâmetros mais de uma vez; `cy.wait('@getRooms')` capturava a carga inicial em vez da requisição filtrada (`?maxPreco=700`, `?campus=UFC`, etc.). | `02_catalogo_busca.cy.ts` (`CT-CAT-02` a `06`) | Criado alias dedicado `@filteredRooms` com padrão `**/api/rooms?*` (exige query string) registrado imediatamente antes do clique em `"Filtrar anúncios"`. |
| **5** | Range de preço `#max-preco` no React 18 não disparava `onChange` apenas com eventos simples. | `02_catalogo_busca.cy.ts` (`CT-CAT-02`) | Uso do setter nativo de `HTMLInputElement.prototype` + reset de `input._valueTracker?.setValue('')` antes de disparar `input` e `change`. |
| **6** | Chat de mensagens usava `cy.contains('button', 'Proprietário Teste')`, mas cada conversa na lista é `<li>`; placeholder era `"Escreva uma mensagem..."` em vez de `"Escreva sua mensagem..."`. | `04_chat_mensagens.cy.ts` | Corrigido para `cy.contains('aside li', 'Proprietário Teste')`, `input[placeholder="Escreva sua mensagem..."]` e `cy.get('section p').should('have.length', 1)`. |
| **7** | Cliques em `Agendar Visita`, `Conversar com Proprietário` e `Reportar Anúncio` ocorriam antes de `GET /api/auth/me` resolver, acionando `needLogin()` → `/login`. | `04`, `05`, `08` | Adicionado `cy.wait('@authMe')` e `cy.wait('@getRoom')` antes da interação com os botões. |
| **8** | Aba inicial de `/admin` é `"Aprovação de Anúncios"` (não `"Validação de Cadastros"` nem `"Denúncias"`) e `Recusar` exigia `window.prompt`. | `07_admin.cy.ts` | Adicionados cliques para alternar entre as abas corretas e `cy.stub(win, 'prompt')` em `CT-ADM-03`. |
| **9** | `CT-REV-03` tentava avaliar inquilino em `/avaliacoes`, mas essa ação ocorre em `/proprietario`. | `08_avaliacoes_denuncias.cy.ts` | Corrigido para visitar `/proprietario` → `"Avaliar Inquilino"` → `"Publicar Avaliação"`. |
| **10** | Erro `TS2451: Cannot redeclare block-scoped variable 'CARD'` no `tsc --noEmit`. | `02`, `03`, `05`, `08` | Constante `CARD` movida para dentro de cada bloco `describe(...)`. |

### 3.2 Suíte Selenium (`tests/selenium/`)

| # | Erro Inicial | Causa Raiz | Correção Aplicada |
|---|---|---|---|
| **1** | `NoSuchElementException: button[type="submit"]` | Botão `Entrar` em `/login` não possui `type="submit"` explícito. | Atualizado para `form button.btn-primary` com `#email` e `#senha`. |
| **2** | `NoSuchElementException: [name="nome"]` em `/cadastro` | Formulário é um wizard de 3 etapas sem `name=` e com aceite LGPD na etapa 3. | Fluxo ajustado para percorrer as 3 etapas e marcar o checkbox LGPD. |
| **3** | `TimeoutException` em `[data-testid="property-card"]` e `input[name="maxPreco"]` | Seletores inexistentes no DOM real. | Atualizado para `div.card.p-0.overflow-hidden`, `#campus` e `#max-preco`. |
| **4** | `401 Unauthorized` no `login_as` | Contas de teste não existiam no banco. | Fixture `ensure_test_users` registra estudante e proprietário automaticamente; `ADMIN` usa `pytest.skip` se não configurado. |
| **5** | `TimeoutException` em `<input id="visit-date" type="date">` | `send_keys` depende do locale `dd/mm/yyyy`, mantendo o botão desabilitado. | Helper `_set_react_input` com setter nativo + eventos `input`/`change`. |

---

## 4. Matriz Completa de Casos de Teste

### 4.1 Cypress (55 casos)

| Spec | Casos | O que valida |
|---|---|---|
| `01_autenticacao.cy.ts` | `CT-AUTH-01` a `10` | Cadastro estudante/proprietário (`EM_ANALISE`), senha fraca, e-mail duplicado, login válido, erro genérico (`RF003`), proteção de rotas (`/favoritos`, `/admin`) e logout |
| `02_catalogo_busca.cy.ts` | `CT-CAT-01` a `10` | Listagem, filtro preço máximo (`RF010`), campus UFC (`RF011`), faixa `Até 1 km` UECE, `Todos inclusos`, tag `Casa Silenciosa` (`RF012`), lista vazia, detalhe, mapa Leaflet e avaliações |
| `03_favoritos.cy.ts` | `CT-FAV-01` a `05` | Favoritar imóvel, destaque visual `♥`, remover favorito, bloqueio sem login e dados do card |
| `04_chat_mensagens.cy.ts` | `CT-MSG-01` a `07` | Iniciar conversa no imóvel, listar conversas, abrir histórico, digitar mensagem, bloquear envio vazio, badge de não lidas na Navbar e visão do proprietário |
| `05_visitas.cy.ts` | `CT-VIS-01` a `07` | Agendar visita `PRESENCIAL`/`VIDEO`, botão desabilitado sem data/hora, listagem do estudante e aceite/recusa pelo proprietário |
| `06_proprietario.cy.ts` | `CT-PROP-01` a `08` | Dashboard, validação de fotos (`RF007`), aviso de não verificado, KPIs, alternância `ATIVO`/`ALUGADO` (`RF009`) e exclusão com `window.confirm` |
| `07_admin.cy.ts` | `CT-ADM-01` a `05` | KPIs, aprovar/recusar usuário com `prompt` (`RF022`), aprovar anúncio (`RF023`) e resolver denúncia (`RF024`) |
| `08_avaliacoes_denuncias.cy.ts` | `CT-REV-01` a `03` | Denúncia de anúncio (`RF021`), avaliação de imóvel pelo estudante (`RF019`) e avaliação de inquilino pelo proprietário (`RF020`) |

### 4.2 Selenium (19 casos — execução real verificada)

| Módulo | Casos | Antes | Depois |
|---|---|---|---|
| `test_01_autenticacao.py` | `CT-SEL-AUTH-01` a `05` | 1 passed, 4 failed | ✅ **5 passed** |
| `test_02_catalogo_busca.py` | `CT-SEL-CAT-01` a `05` (inclui mobile `375x812`) | 5 failed | ✅ **5 passed** |
| `test_03_favoritos_visitas.py` | `CT-SEL-FAV-01`, `CT-SEL-VIS-01` | 2 failed | ✅ **2 passed** |
| `test_04_proprietario_admin.py` | `CT-SEL-PROP-01/02`, `CT-SEL-ADM-01/02` | 4 failed | ✅ **3 passed**, ⏭️ **1 skipped** (admin sem senha no env) |
| `test_05_avaliacoes_denuncias.py` | `CT-SEL-MSG-01`, `CT-SEL-REV-01`, `CT-SEL-REP-01` | 3 failed | ✅ **3 passed** |

---

## 5. Comandos para Execução

### Cypress (`frontend/`)

```bash
cd frontend
npm install

# Verificação de tipos (0 erros)
npx tsc --noEmit

# Executar toda a suíte no Chrome
npm run test:e2e -- --browser chrome

# Executar usando Docker Compose (API na porta 3002)
npm run test:e2e -- --browser chrome --env apiUrl=http://localhost:3002/api

# Modo interativo
npx cypress open
```

### Selenium (`tests/selenium/`)

```bash
cd tests/selenium
pip install -r requirements.txt

# Executar todos os testes (headless)
python3 -m pytest -v

# Incluindo teste de Admin
TEST_ADMIN_EMAIL=admin@newhouse.com TEST_ADMIN_PASS=SUA_SENHA python3 -m pytest -v

# Visualizando o navegador
HEADLESS=false python3 -m pytest -v
```

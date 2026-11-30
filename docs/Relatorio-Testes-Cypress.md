# Relatório Completo de Avaliação e Correção — Testes Cypress

**Projeto:** NewHouse Quixadá  
**Escopo:** 8 specs E2E · 55 casos de teste (`frontend/cypress/e2e/`)  
**Verificação estática:** `tsc --noEmit` — **0 erros**  

---

## 1. Visão Geral da Avaliação

Os testes em `frontend/cypress/e2e/` são **testes End-to-End (E2E)** que validam os fluxos reais da interface Next.js (autenticação, catálogo geoespacial, favoritos, chat, visitas, painel do proprietário, painel administrativo, avaliações e denúncias).

Durante a auditoria completa das 8 specs contra o código-fonte real do frontend (`frontend/src/app/` e `frontend/src/components/`), foram identificados **problemas estruturais de seletores, fluxos desatualizados, dependência de massa de dados e erros de TypeScript**, que impediam a execução das specs `02` a `08`. Todos foram corrigidos.

---

## 2. Problemas Identificados e Correções Aplicadas

| # | Spec(s) Afetada(s) | Problema Encontrado | Correção Aplicada |
|---|---|---|---|
| **1** | `02_catalogo_busca.cy.ts`, `03_favoritos.cy.ts`, `05_visitas.cy.ts`, `08_avaliacoes_denuncias.cy.ts` | Uso de `data-testid` inexistentes (`[data-testid="property-card"]`, `property-card-price`, `property-card-distance`, `property-card-title`). | Substituído pelos seletores reais de `PropertyCard.tsx`: `div.card.p-0.overflow-hidden`, `button[aria-label="Favoritar"]`, `.text-lg.font-bold` e links `a`. |
| **2** | `02_catalogo_busca.cy.ts` | Filtros incompatíveis com a UI: `input[name="maxPreco"]`, `select[name="campus"]`, `select[name="raioKm"]`, `input[name="contasInclusas"]`, `label > input` para tags. | Alinhado a `catalogo/page.tsx`: checkbox `"Filtrar por valor máximo"` + `#max-preco` (via setter nativo React), `#campus`, botões de faixa (`"Até 1 km"` → `faixaDistancia=ATE_1KM`), botão `"Todos inclusos"` (`contaInclusa=TODOS`), `span.chip` (`"Casa Silenciosa"`). |
| **3** | `02_catalogo_busca.cy.ts` | `CT-CAT-07` buscava texto inexistente (`/nenhum imóvel/i`) e `CT-CAT-08/09/10` clicavam no `div` do card em vez do `<Link>`. | Atualizado para `/nenhum anúncio ativo corresponde/i` e clique em `${CARD} a`. |
| **4** | `04_chat_mensagens.cy.ts` | Seletores `data-testid` inexistentes (`conversation-item`, `conv-imovel`, `chat-area`, `msg-input`, `msg-send`, `msg-bubble`, `unread-badge`) e dependência rígida de conversas pré-existentes no banco. | Atualizado para seletores reais de `mensagens/page.tsx` e `Navbar.tsx` (`input[placeholder="Escreva uma mensagem..."]`, `[aria-label="2 mensagens não lidas"]`, botões reais) com stubs determinísticos via `cy.intercept()`. |
| **5** | `05_visitas.cy.ts` | Modal de agendamento usava `select[name="tipo"]`, `input[name="data"]`, `input[name="horario"]`, `button[type="submit"]` e `[data-testid="visit-item"]`. | Atualizado para `imoveis/[id]/page.tsx` e `visitas/page.tsx`: botões `button.chip` (`Visita Presencial` / `Videochamada`), `#visit-date`, `#visit-time`, botão `Enviar Solicitação de Visita` (verificando `be.disabled` sem data/hora) e `main article`. |
| **6** | `06_proprietario.cy.ts` | Tabela e formulários usavam `data-testid="room-row"`, `btn-edit-price`, `btn-toggle-status`, `btn-delete`, `confirm-delete` e `input[name="..."]`. | Alinhado a `proprietario/page.tsx` (`tbody tr`, botão `Marcar como Alugado`, `Excluir` com stub de `window.confirm`, KPIs reais) e `proprietario/novo/page.tsx`. |
| **7** | `07_admin.cy.ts` | A aba inicial de `admin/page.tsx` é `Aprovação de Anúncios`, mas `CT-ADM-02/03` tentavam aprovar/recusar usuários sem trocar de aba; `CT-ADM-03` não stubava `window.prompt`; `CT-ADM-05` não trocava para a aba `Denúncias`. | Adicionados cliques nas abas `Validação de Cadastros`, `Aprovação de Anúncios` e `Denúncias`, além de `cy.stub(win, 'prompt')` e stub de sessão `ADMIN` para execução independente de seed. |
| **8** | `08_avaliacoes_denuncias.cy.ts` | `CT-REV-01` buscava `select[name="motivo"]` (são radios); `CT-REV-02` buscava `button[type="submit"]`; `CT-REV-03` tentava avaliar inquilino em `/avaliacoes`, mas essa funcionalidade fica em `/proprietario`. | Corrigido `CT-REV-01` (`Reportar Anúncio` → `textarea` → `Enviar Denúncia`), `CT-REV-02` (`Avaliar imóvel` → `Enviar avaliação`) e `CT-REV-03` (visitando `/proprietario` → `Avaliar Inquilino` → `Publicar Avaliação`). |
| **9** | `02`, `03`, `05`, `08` | Erro de TypeScript `TS2451: Cannot redeclare block-scoped variable 'CARD'` ao executar `tsc --noEmit`. | Constante `CARD` movida para dentro do escopo `describe(...)` de cada spec. |

---

## 3. Cobertura Completa das 8 Specs (55 Casos)

| Spec | Casos | Requisitos Cobertos | Estratégia de Dados |
|---|---|---|---|
| `01_autenticacao.cy.ts` | `CT-AUTH-01` a `CT-AUTH-10` (10) | RF001, RF002, RF003, RNF001 | `cy.intercept` para cadastro/login/me + validação de rotas protegidas |
| `02_catalogo_busca.cy.ts` | `CT-CAT-01` a `CT-CAT-10` (10) | RF006, RF010, RF011, RF012 | API real (`/api/rooms`) + intercept para lista vazia |
| `03_favoritos.cy.ts` | `CT-FAV-01` a `CT-FAV-05` (5) | RF013 | Login real + API de favoritos |
| `04_chat_mensagens.cy.ts` | `CT-MSG-01` a `CT-MSG-07` (7) | RF014 | API real no `CT-MSG-01` + mocks determinísticos de conversas/mensagens |
| `05_visitas.cy.ts` | `CT-VIS-01` a `CT-VIS-07` (7) | RF015 | API/intercepts para solicitações `PRESENCIAL`/`VIDEO` e aceite/recusa |
| `06_proprietario.cy.ts` | `CT-PROP-01` a `CT-PROP-08` (8) | RF006, RF007, RF009 | Intercepts para listagem, status `ALUGADO` e exclusão |
| `07_admin.cy.ts` | `CT-ADM-01` a `CT-ADM-05` (5) | RF022, RF023, RF024 | Stub de sessão `ADMIN` + intercepts para KPIs, usuários, anúncios e denúncias |
| `08_avaliacoes_denuncias.cy.ts` | `CT-REV-01` a `CT-REV-03` (3) | RF019, RF020, RF021 | Fluxo real até modal + intercepts para denúncia e avaliações |

---

## 4. Como Executar e Reproduzir

### Pré-requisitos
1. Subir banco, backend e frontend (`docker compose up` ou servidores locais).
2. Garantir que o frontend esteja em `http://localhost:3000` e a API em `http://localhost:3001/api` (ou `3002` no Docker Compose).

### Comandos

```bash
cd frontend
npm install

# 1. Verificação estática de TypeScript (validada com 0 erros)
npx tsc --noEmit

# 2. Build de produção (Next.js)
npm run build

# 3. Executar toda a suíte Cypress (API local na porta 3001)
npm run test:e2e

# 4. Executar toda a suíte Cypress (Docker Compose — API na porta 3002)
npm run test:e2e -- --env apiUrl=http://localhost:3002/api

# 5. Executar apenas uma spec no modo interativo
npx cypress open
```

---

## 5. Resultados de Validação Neste Ambiente

| Verificação | Resultado | Observação |
|---|---|---|
| `./node_modules/.bin/tsc --noEmit` | ✅ **Passou (0 erros)** | Todos os arquivos do frontend e todas as 8 specs Cypress validados após as correções. |
| Execução CLI do Cypress neste host Linux | ⚠️ **Bloqueado pelo ambiente (`exit code 132 / SIGILL`)** | O binário Electron embutido do Cypress sofre `SIGILL` na CPU deste host Linux; em hosts compatíveis (ex.: Windows / Electron 150 ou Chrome), executar via `npm run test:e2e`. |
| Execução E2E real no mesmo ambiente (Selenium + Chrome 155) | ✅ **18 passaram, 1 pulado (0 falhas)** | Validação complementar executada em `tests/selenium/` contra o backend e frontend ativos. |

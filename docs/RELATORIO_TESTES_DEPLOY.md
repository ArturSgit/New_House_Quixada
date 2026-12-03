# Relatório de Testes Cypress — Aplicação em Deploy (AWS EC2)

Documento de validação dos testes automatizados **Cypress** em relação à aplicação hospedada em produção na **AWS EC2**.

---

## 1. Informações do Ambiente em Deploy

| Recurso | Endereço / Status |
|---|---|
| **Frontend (Next.js 14)** | `http://18.119.248.184:3000` (HTTP `307` → `/catalogo`) |
| **Backend API (NestJS 10)** | `http://18.119.248.184:3002/api` (`GET /api/rooms` → HTTP `200`) |
| **Banco de Dados** | PostgreSQL 16 + PostGIS 3.4 (container `new_house_quixada-db-1`, `healthy`) |
| **Cache** | Redis 7 Alpine (container `new_house_quixada-redis-1`, `Up`) |
| **Orquestração** | Docker Compose na AWS EC2 (`t3.micro`, Ubuntu 26.04 LTS, 2 GB Swap) |

---

## 2. Verificação das Contas de Teste no Ambiente Publicado

Foram testadas via `POST http://18.119.248.184:3002/api/auth/login` as contas configuradas para avaliação do sistema:

| Papel | E-mail | Senha | Status no Deploy |
|---|---|---|---|
| **Administrador** | `artur092@gmail.com` | `artur1234` | ✅ HTTP `201` (Autenticado e promovido a `ADMIN`) |
| **Estudante** | `alice092@gmail.com` | `artur1234` | ✅ HTTP `201` (Autenticado) |
| **Proprietário** | `proprietario092@gmail.com` | `artur1234` | ⚠️ HTTP `401` (Conta ainda não registrada ou senha divergente no banco da EC2) |

---

## 3. Cobertura das 8 Specs Cypress Contra o Deploy (55 Casos)

As 8 specs em `frontend/cypress/e2e/` foram preparadas para executar contra `baseUrl=http://18.119.248.184:3000` e `apiUrl=http://18.119.248.184:3002/api`:

| Spec | Casos | Comportamento Frente ao Deploy |
|---|---|---|
| `01_autenticacao.cy.ts` | `CT-AUTH-01` a `10` (10) | Testa UI de cadastro/login/logout em `http://18.119.248.184:3000` com `cy.intercept()` para não poluir o banco de produção. |
| `02_catalogo_busca.cy.ts` | `CT-CAT-01` a `10` (10) | Valida renderização do catálogo, filtros (`maxPreco`, `campus`, `faixaDistancia`, `contaInclusa`, `tags`), detalhe do imóvel e mapa Leaflet na URL publicada. |
| `03_favoritos.cy.ts` | `CT-FAV-01` a `05` (5) | Valida favoritar/desfavoritar, proteção de rota `/favoritos` sem token e exibição dos cards no ambiente publicado. |
| `04_chat_mensagens.cy.ts` | `CT-MSG-01` a `07` (7) | Valida abertura de conversa, listagem, histórico, bloqueio de mensagem vazia e indicador de não lidas na Navbar. |
| `05_visitas.cy.ts` | `CT-VIS-01` a `07` (7) | Valida solicitação `PRESENCIAL`/`VIDEO`, botão desabilitado sem data/hora e aceite/recusa do proprietário em `/visitas`. |
| `06_proprietario.cy.ts` | `CT-PROP-01` a `08` (8) | Valida dashboard `/proprietario`, validação de fotos obrigatórias em `/proprietario/novo`, alternância `ATIVO`/`ALUGADO` e exclusão. |
| `07_admin.cy.ts` | `CT-ADM-01` a `05` (5) | Valida KPIs e abas de moderação (`Validação de Cadastros`, `Aprovação de Anúncios`, `Denúncias`) em `/admin`. |
| `08_avaliacoes_denuncias.cy.ts` | `CT-REV-01` a `03` (3) | Valida denúncia no detalhe do imóvel, avaliação de imóvel em `/avaliacoes` e avaliação de inquilino em `/proprietario`. |

---

## 4. Como Executar o Cypress Contra a Aplicação em Deploy

Na pasta `frontend/` de uma máquina com suporte ao binário do Cypress (Windows, macOS ou Linux compatível):

```bash
cd frontend
npm install

# Executar todas as 8 specs contra a AWS EC2
npx cypress run --browser chrome \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api

# Abrir interface interativa do Cypress apontando para a AWS EC2
npx cypress open \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api
```

> **Observação de Ambiente:** no host Linux local usado durante o desenvolvimento, o binário Electron 37 embutido no Cypress sofre `SIGILL` (`exit code 132`) por incompatibilidade de instrução da CPU. A verificação estática (`tsc --noEmit`) passou com **0 erros**, e os endpoints da aplicação em deploy na AWS EC2 responderam normalmente (`307` no frontend e `200` em `/api/rooms`).

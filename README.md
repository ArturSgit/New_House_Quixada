<div align="center">

# 🏠 NewHouse Quixadá
### *Moradia Universitária — Sertão Acolhedor*

Plataforma intermediadora entre **estudantes universitários** e **proprietários de imóveis** em Quixadá – CE.  
Anúncios auditados · Chat em tempo real · Avaliações bidirecionais · Filtro geoespacial por campus

[![Protótipo Figma](https://img.shields.io/badge/Prot%C3%B3tipo-Figma-F24E1E?logo=figma&logoColor=white)](https://www.figma.com/proto/D0fww0SYNSSFIvKk0i2imK/Untitled?node-id=2-13&p=f&viewport=641%2C474%2C0.78&t=MZHpvUrAxd8alKlZ-0&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1)
[![Aplicação no Ar](https://img.shields.io/badge/🌐_Aplicação_no_Ar-AWS_EC2-FF9900?style=flat&logo=amazonaws&logoColor=white)](http://18.119.248.184:3000)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black?logo=nextdotjs)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/Backend-NestJS%2010-E0234E?logo=nestjs)](https://nestjs.com/)
[![PostgreSQL](https://img.shields.io/badge/DB-PostgreSQL%20%2B%20PostGIS-4169E1?logo=postgresql)](https://postgis.net/)
[![Docker](https://img.shields.io/badge/Deploy-Docker%20Compose-2496ED?logo=docker)](https://docs.docker.com/compose/)

</div>

---

> ### 🌐 Aplicação Online (No Ar — AWS EC2)
>
> O sistema **NewHouse Quixadá** já está hospedado e funcionando em produção na AWS EC2:
> - **Acessar o Site (Frontend):** 👉 **http://18.119.248.184:3000**
> - **API REST + WebSocket (Backend):** **http://18.119.248.184:3002/api**
>
> #### 🔑 Contas de Acesso para Testes
>
> | Papel | E-mail | Senha | O que testar |
> |---|---|---|---|
> | **Administrador** | `artur092@gmail.com` | `artur1234` | Painel `/admin`: validar cadastros, aprovar anúncios e moderar denúncias |
> | **Estudante** | `alice092@gmail.com` | `artur1234` | Catálogo `/catalogo`, favoritos, chat em tempo real e agendamento de visitas |
> | **Proprietário** | `proprietario092@gmail.com` | `artur1234` | Dashboard `/proprietario`, criar imóveis, responder visitas e avaliar inquilinos |

---

## 📋 Índice

1. [🚀 Como Rodar a Aplicação](#-como-rodar-a-aplicação)
2. [🎨 Protótipo](#-protótipo)
3. [🏗️ Arquitetura do Sistema](#-arquitetura-do-sistema)
4. [⚙️ Tech Stack Detalhada](#-tech-stack-detalhada)
5. [📁 Estrutura de Pastas](#-estrutura-de-pastas)
6. [👥 Papéis e Permissões](#-papéis-e-permissões)
7. [🛣️ Rotas da API](#-rotas-da-api)
8. [🔒 Segurança](#-segurança)
9. [🗄️ Banco de Dados](#-banco-de-dados)
10. [📐 Modelo de Domínio](#-modelo-de-domínio)
11. [📄 Especificação de Requisitos](#-especificação-de-requisitos)
12. [🧪 Testes Automatizados (Cypress & Selenium)](#-testes-automatizados-cypress--selenium)
13. [☁️ Deploy em VPS com Docker & Uso em Produção](#️-deploy-em-vps-com-docker--uso-em-produção)
14. [✅ Validação com Usuários Reais](#-validação-com-usuários-reais)

---

## 🚀 Como Rodar a Aplicação

### Pré-requisitos

| Ferramenta | Versão mínima | Download |
|---|---|---|
| Docker Desktop | 24+ | https://docs.docker.com/desktop/ |
| Docker Compose | v2 (incluído) | — |
| Node.js *(opcional, dev local)* | 20+ | https://nodejs.org/ |
| Git | qualquer | https://git-scm.com/ |

---

### ▶️ Opção 1 — Docker Compose (recomendado)

Sobe todos os serviços (banco, cache, backend e frontend) com **um único comando**:

```bash
# 1. Clone o repositório
git clone git@github.com:ArturSgit/New_House_Quixada.git
cd New_House_Quixada

# 2. Configure as variáveis de ambiente (opcional — há valores padrão para dev)
cp .env.example .env   # edite JWT_SECRET se quiser

# 3. Suba todos os serviços
docker compose up --build
```

Aguarde os health checks. Quando todos estiverem `healthy`:

| Serviço | URL |
|---|---|
| **Frontend** (Next.js) | http://localhost:3000 |
| **API REST + WebSocket** (NestJS) | http://localhost:3002/api |
| **PostgreSQL** | localhost:5432 |
| **Redis** | localhost:6380 |

> **Primeira execução:** o banco é provisionado automaticamente com a extensão PostGIS via `docker/init.sql`. As tabelas são criadas pelo TypeORM (`synchronize: true` em desenvolvimento).

---

### 🔧 Opção 2 — Desenvolvimento local (sem Docker)

#### Backend

```bash
cd backend
npm install

# Crie o arquivo .env com suas variáveis (veja abaixo)
cp .env.example .env

npm run dev        # Hot-reload com NestJS watch
```

#### Frontend

```bash
cd frontend
npm install

# Crie .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local
echo "NEXT_PUBLIC_WS_URL=http://localhost:3001"      >> .env.local

npm run dev        # Próximo.js em http://localhost:3000
```

#### Variáveis de Ambiente — Backend (`.env`)

```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_USER=newhouse
DB_PASS=newhouse
DB_NAME=newhouse
JWT_SECRET=troque-em-producao
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
API_URL=http://localhost:3001
GEOCODER_URL=https://nominatim.openstreetmap.org/search
```

---

### 🏗️ Build de Produção

```bash
# Backend
cd backend && npm run build && node dist/main

# Frontend
cd frontend && npm run build && npm start
```

---

## 🎨 Protótipo

Acesse o protótipo interativo no Figma para visualizar todos os fluxos de telas do sistema:

> **🔗 [Visualizar Protótipo no Figma](https://www.figma.com/proto/D0fww0SYNSSFIvKk0i2imK/Untitled?node-id=2-13&p=f&viewport=641%2C474%2C0.78&t=MZHpvUrAxd8alKlZ-0&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1)**

O protótipo cobre os principais fluxos: cadastro, catálogo, detalhe de imóvel, chat, agendamento de visitas, painel do proprietário e painel administrativo.

---

## 🏗️ Arquitetura do Sistema

### Visão Geral

A plataforma adota **Arquitetura Modular em Camadas** orientada aos princípios de **Separação de Responsabilidades (SoC)** e **Domain-Driven Design (DDD)**, com modelo **Cliente-Servidor Desacoplado**.

> 📄 Documentação completa da arquitetura modular: [ARQUITETURA_MODULAR.md](docs/Arquitetura/ARQUITETURA_MODULAR.md)

```mermaid
flowchart TB
    User["🌐 Usuário / Navegador (http://18.119.248.184:3000)"]

    subgraph VPS["AWS EC2 (Ubuntu · Docker Compose)"]
        subgraph Client["Frontend Container (:3000) — Next.js 14 / React 18"]
            Pages["Páginas App Router (/catalogo, /imoveis/[id], /favoritos, /visitas, /mensagens, /avaliacoes, /proprietario, /admin)"]
            Components["Componentes UI (Navbar, PropertyCard, LocationMap, LocationPicker, Modal)"]
            ClientLib["Serviços & Hooks (api.ts, useUser.ts, locations.ts)"]
            Pages --> Components
            Pages --> ClientLib
        end

        subgraph Backend["Backend Container (:3002 -> :3001) — NestJS 10 Modular"]
            Common["Módulo Comum (AuthGuard JWT, @Roles RBAC, CORS)"]

            subgraph CoreModules["Módulos de Domínio (AppModule)"]
                AuthMod["AuthModule (/api/auth)"]
                PropMod["PropertiesModule (/api/rooms, /api/properties)"]
                FavMod["FavoritesModule (/api/favorites)"]
                VisitMod["VisitsModule (/api/visits)"]
                MessagesMod["MessagesModule (/api/conversations + ChatGateway)"]
                StayMod["StaysModule (/api/stays, /api/reviews)"]
                UploadMod["UploadsModule (/api/uploads, /files/*)"]
                AdminMod["AdminModule (/api/admin, /api/reports)"]
            end

            Common -. "Protege rotas" .-> CoreModules
            Entities["Entidades TypeORM (User, Property, Room, Favorite, Visit, Conversation, Message, Stay, Review, Report)"]
            CoreModules --> Entities
        end

        subgraph Data["Persistência, Cache e Volumes Docker"]
            PG[("PostgreSQL 16 + PostGIS 3.4 (:5432)")]
            Redis[("Redis 7 (:6380)")]
            PublicFS["uploads/public (Fotos públicas)"]
            PrivateFS["uploads/private (Documentos restritos)"]
        end
    end

    User -- "HTTP :3000" --> Client
    Client -- "REST JSON (:3002/api/*)" --> Common
    Client -- "WebSocket (Socket.io)" --> MessagesMod
    Entities --> PG
    PropMod -. "Cache" .-> Redis
    UploadMod --> PublicFS
    UploadMod --> PrivateFS
```

---

### Módulos Funcionais (DDD)

| # | Módulo | Responsabilidade |
|---|---|---|
| 2.1 | **Identidade, Acesso e Moderação** | Ciclo de vida de usuários (Estudante, Proprietário, Admin), RBAC, verificação de documentos, fila de auditoria. |
| 2.2 | **Gestão de Imóveis e Anúncios** | Composição `Imovel → Quarto`, precificação individual com histórico, controle de disponibilidade, moderação de anúncios. |
| 2.3 | **Busca e Descoberta** | Filtros combinados: preço, contas inclusas, raio geoespacial (PostGIS), compatibilidade de estilo de vida, favoritos. |
| 2.4 | **Comunicação Síncrona e Agendamento** | Chat em tempo real com Socket.io, indicador de leitura, agendamento de visitas presenciais ou por videochamada. |
| 2.5 | **Locação e Registro de Moradia** | Registro de stays (moradia confirmada pelo proprietário), histórico de locações sem necessidade de contrato formal. |
| 2.6 | **Reputação, Avaliações e Governança** | Avaliações bidirecionais pós-locação, denúncias de anúncios, penalidades (ocultar / excluir / banir). |

---

## ⚙️ Tech Stack Detalhada

### Frontend

| Tecnologia | Versão | Função |
|---|---|---|
| **Next.js** | 14.2 | Framework React com SSR/CSR híbrido; roteamento App Router |
| **React** | 18.3 | Biblioteca de UI |
| **TypeScript** | 5.5 | Tipagem estática alinhada aos modelos de domínio |
| **Tailwind CSS** | 3.4 | Design System — Dark Mode de alto contraste (WCAG AA/AAA) |
| **Leaflet** | 1.9 | Mapa interativo para seleção e visualização de localização |
| **Socket.io-client** | 4.7 | Chat em tempo real com o backend |

### Backend

| Tecnologia | Versão | Função |
|---|---|---|
| **NestJS** | 10.4 | Framework modular Node.js com DI nativa, decorators e guards |
| **TypeORM** | 0.3 | ORM com suporte a PostgreSQL, migrações e relações |
| **Socket.io** | 4.7 | Gateway WebSocket para o chat síncrono |
| **Argon2id** | 0.41 | Hashing de senhas (RNF001) |
| **JWT (@nestjs/jwt)** | 10.2 | Autenticação stateless com tokens Bearer |
| **class-validator** | 0.14 | Validação declarativa de DTOs |
| **Multer** | — | Upload de arquivos (fotos e documentos) |

### Infraestrutura

| Tecnologia | Versão | Função |
|---|---|---|
| **PostgreSQL** | 16 | Banco relacional principal (ACID) |
| **PostGIS** | 3.4 | Extensão espacial — cálculos de distância geográfica (RF011) |
| **Redis** | 7 | Cache de consultas frequentes e geocodificação |
| **Docker Compose** | v2 | Orquestração local de todos os serviços |
| **Nominatim (OSM)** | — | Geocoding de endereços de Quixadá |

### Ferramentas de Projeto

| Ferramenta | Uso |
|---|---|
| **Figma** | Protótipo e Design System das telas |
| **Astah UML** | Diagrama de Classes e Diagramas de Atividade |
| **Gemini (AI)** | Transcrição de áudios de elicitação → requisitos |
| **GitHub Actions** | CI/CD (build backend + frontend a cada PR) |

---

## 📁 Estrutura de Pastas

```
New_House_Quixada/
│
├── docker-compose.yml          # Orquestração: db, redis, backend, frontend
├── .env.example                # Template de variáveis de ambiente
├── .gitignore
│
├── docker/
│   └── init.sql                # CREATE EXTENSION IF NOT EXISTS postgis
│
├── docs/
│   └── GITHUB.md               # Guia de fluxo Git para a equipe
│
├── .github/
│   └── workflows/
│       └── ci.yml              # Pipeline CI (build + lint)
│
│
├── backend/                    # NestJS — API REST + WebSocket
│   ├── Dockerfile
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.json
│   │
│   └── src/
│       ├── main.ts                     # Bootstrap: CORS, pipes, prefixo /api, assets
│       ├── app.module.ts               # Módulo raiz — TypeORM + importa todos os módulos
│       ├── entities.ts                 # Todas as entidades TypeORM (único arquivo)
│       │
│       ├── common/
│       │   ├── auth.ts                 # AuthGuard (JWT + RBAC), @Roles, @CurrentUser
│       │   └── frontend-origins.ts     # Política de CORS dinâmica
│       │
│       ├── auth/
│       │   └── auth.module.ts          # POST /auth/register | /auth/login | GET /auth/me
│       │
│       ├── properties/
│       │   └── properties.module.ts    # Catálogo, busca geoespacial, CRUD de imóveis/quartos
│       │
│       ├── favorites/
│       │   └── favorites.module.ts     # Favoritos do estudante
│       │
│       ├── visits/
│       │   └── visits.module.ts        # Agendamento de visitas
│       │
│       ├── messages/
│       │   └── messages.module.ts      # Chat REST + Gateway WebSocket
│       │
│       ├── stays/
│       │   └── stays.module.ts         # Registro de moradia + avaliações (RF019/RF020)
│       │
│       ├── uploads/
│       │   └── uploads.module.ts       # Upload de fotos (public) e documentos (private)
│       │
│       └── admin/
│           └── admin.module.ts         # Painel admin: KPIs, verificação, moderação, denúncias
│
│
└── frontend/                   # Next.js 14 — App Router
    ├── Dockerfile
    ├── next.config.js
    ├── tsconfig.json
    ├── package.json
    │
    └── src/
        ├── app/                        # Páginas (App Router)
        │   ├── layout.tsx              # Layout raiz (Navbar + providers)
        │   ├── page.tsx                # Home / Landing
        │   ├── login/page.tsx          # Tela de login
        │   ├── cadastro/page.tsx       # Tela de cadastro (estudante / proprietário)
        │   ├── catalogo/page.tsx       # Catálogo com filtros de busca
        │   ├── imoveis/[id]/page.tsx   # Detalhe do quarto/imóvel
        │   ├── favoritos/page.tsx      # Lista de favoritos (estudante)
        │   ├── mensagens/page.tsx      # Chat interno
        │   ├── visitas/page.tsx        # Agendamento e lista de visitas
        │   ├── avaliacoes/page.tsx     # Avaliações recebidas/enviadas
        │   ├── conta/page.tsx          # Perfil do usuário
        │   ├── proprietario/
        │   │   ├── page.tsx            # Dashboard do proprietário
        │   │   └── novo/page.tsx       # Formulário de novo imóvel
        │   └── admin/page.tsx          # Painel administrativo
        │
        ├── components/
        │   ├── Navbar.tsx              # Barra de navegação responsiva
        │   ├── PropertyCard.tsx        # Card de imóvel no catálogo
        │   ├── Modal.tsx               # Modal genérico reutilizável
        │   ├── LocationMap.tsx         # Mapa Leaflet (visualização)
        │   └── LocationPicker.tsx      # Mapa Leaflet (seleção de ponto)
        │
        └── lib/
            ├── api.ts                  # Cliente HTTP (fetch + JWT) + helpers brl/dist
            ├── useUser.ts              # Hook de autenticação e perfil do usuário
            ├── home.ts                 # Lógica da página inicial
            ├── locations.ts            # Helpers de localização e geocodificação
            └── property-specifications.ts  # Regras de especificações por tipo de imóvel
```

---

## 👥 Papéis e Permissões

O sistema implementa **RBAC (Role-Based Access Control)** via decorator `@Roles()` no NestJS, com verificação via JWT.

### 🎓 Estudante (`ESTUDANTE`)

| Permissão | Descrição |
|---|---|
| ✅ Busca e catálogo | Acessa o catálogo público de imóveis com todos os filtros |
| ✅ Detalhe de imóvel | Visualiza fotos, mapa, avaliações e informações completas |
| ✅ Favoritar | Salva/remove quartos na lista de favoritos |
| ✅ Chat | Inicia conversa com proprietário pelo imóvel |
| ✅ Agendamento | Solicita visita presencial ou por videochamada |
| ✅ Avaliação de imóvel | Avalia o imóvel/proprietário após encerramento da moradia |
| ✅ Denúncia | Reporta anúncios suspeitos |
| ✅ Perfil | Preenche preferências de estilo de vida e compartilhado |
| ❌ Criar anúncio | Não pode criar/editar imóveis |
| ❌ Painel admin | Sem acesso ao módulo administrativo |

**Fluxo de verificação do estudante:**
```
Cadastro → EM_ANALISE → (admin aprova) → VERIFICADO
                      → (admin rejeita) → PENDENTE_CORRECAO → reenvio doc
```

---

### 🏠 Proprietário (`PROPRIETARIO`)

| Permissão | Descrição |
|---|---|
| ✅ Cadastrar imóvel | Cria anúncios com fotos obrigatórias (vai para EM_ANALISE) |
| ✅ Gerenciar quartos | Edita valor (com histórico), alterna Disponível/Alugado, exclui |
| ✅ Upload de fotos | Envia imagens JPG/PNG/WEBP dos cômodos |
| ✅ Chat | Responde mensagens dos estudantes |
| ✅ Visitas | Aceita ou recusa solicitações de visita |
| ✅ Registrar moradia | Confirma que estudante mora/morou no quarto (Stay) |
| ✅ Encerrar moradia | Fecha o Stay para liberar avaliação bidirecional |
| ✅ Avaliar inquilino | Avalia pontualidade, conservação e convivência (pós-Stay) |
| ✅ Reputação do inquilino | Consulta histórico de avaliações de um estudante |
| ❌ Favoritar | Funcionalidade exclusiva de estudantes |
| ❌ Painel admin | Sem acesso ao módulo administrativo |

**Restrição:** só pode criar anúncios se `statusVerificacao === 'VERIFICADO'`.

---

### 🛡️ Administrador (`ADMIN`)

| Permissão | Descrição |
|---|---|
| ✅ KPIs | Painel com contadores de pendências (cadastros, anúncios, denúncias) |
| ✅ Verificar usuários | Lista usuários `EM_ANALISE`, aprova ou rejeita com motivo |
| ✅ Visualizar documentos | Acessa documentos privados enviados pelos usuários (`/api/uploads/documento/:id`) |
| ✅ Moderar anúncios | Aprova ou rejeita quartos em `EM_ANALISE` |
| ✅ Denúncias | Lista denúncias abertas e resolve com ação: `MANTER`, `AJUSTE`, `EXCLUIR` ou `BANIR` |
| ✅ Banir usuário | Bloqueia conta de proprietário denunciado (`banido: true`) |
| ✅ Tudo dos outros papéis | Herda acesso às rotas públicas |

---

## 🛣️ Rotas da API

Base URL: `http://localhost:3002/api`

### 🔐 Autenticação — `/api/auth`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `POST` | `/auth/register` | ❌ Público | Cadastro de usuário (estudante ou proprietário) |
| `POST` | `/auth/login` | ❌ Público | Login com e-mail e senha → retorna JWT |
| `GET` | `/auth/me` | ✅ JWT | Retorna perfil autenticado (renova token) |
| `PATCH` | `/auth/me` | ✅ JWT | Atualiza perfil de convivência (estiloVida, buscaCompartilhado) |

---

### 🏠 Imóveis e Quartos — `/api/rooms`, `/api/properties`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `GET` | `/rooms` | ❌ Público | — | Busca com filtros: `campus`, `raioKm`, `faixaDistancia`, `maxPreco`, `bairro`, `latitude`, `longitude`, `contaInclusa`, `tags`, `estilo` |
| `GET` | `/rooms/:id` | ❌ Público | — | Detalhe completo do quarto + avaliações |
| `GET` | `/locations/search?q=` | ❌ Público | — | Geocoding de bairro/rua em Quixadá (via Nominatim + cache) |
| `POST` | `/properties` | ✅ JWT | PROPRIETARIO | Cria novo imóvel com quartos (status: `EM_ANALISE`) |
| `GET` | `/properties/mine` | ✅ JWT | PROPRIETARIO | Lista quartos do proprietário autenticado |
| `PATCH` | `/rooms/:id` | ✅ JWT | PROPRIETARIO | Atualiza valor mensal (registra no histórico) |
| `PATCH` | `/rooms/:id/status` | ✅ JWT | PROPRIETARIO | Alterna status: `ATIVO` ↔ `ALUGADO` |
| `DELETE` | `/rooms/:id` | ✅ JWT | PROPRIETARIO | Remove quarto (e imóvel se for o último) |

**Query params de busca:**
```
GET /api/rooms?campus=UFC&raioKm=3&maxPreco=800&contaInclusa=INTERNET&tags=Silencioso,Pets
```

---

### ⭐ Favoritos — `/api/favorites`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `GET` | `/favorites` | ✅ JWT | ESTUDANTE | Lista imóveis favoritos |
| `GET` | `/favorites/ids` | ✅ JWT | ESTUDANTE | Retorna apenas IDs favoritos |
| `POST` | `/favorites/:roomId` | ✅ JWT | ESTUDANTE | Adiciona ao favoritos |
| `DELETE` | `/favorites/:roomId` | ✅ JWT | ESTUDANTE | Remove dos favoritos |

---

### 📅 Visitas — `/api/visits`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `POST` | `/visits` | ✅ JWT | ESTUDANTE | Solicita visita (tipo: `PRESENCIAL` ou `VIDEO`) |
| `GET` | `/visits/mine` | ✅ JWT | Qualquer | Lista visitas do usuário (como estudante ou proprietário) |
| `PATCH` | `/visits/:id` | ✅ JWT | PROPRIETARIO | Aceita (`ACEITA`) ou recusa (`RECUSADA`) solicitação |

---

### 💬 Mensagens e Chat — `/api/conversations`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `POST` | `/conversations` | ✅ JWT | ESTUDANTE | Inicia conversa sobre um quarto |
| `GET` | `/conversations` | ✅ JWT | Qualquer | Lista todas as conversas do usuário |
| `GET` | `/conversations/unread-count` | ✅ JWT | Qualquer | Conta mensagens não lidas |
| `GET` | `/conversations/:id/messages` | ✅ JWT | Membro | Histórico da conversa (marca como lido) |

**WebSocket (Socket.io):**

```javascript
// Conexão
const socket = io('http://localhost:3002', { auth: { token: 'JWT_TOKEN' } });

// Enviar mensagem
socket.emit('message:send', { conversationId: 'uuid', texto: 'Olá!' });

// Receber mensagem
socket.on('message:new', (msg) => console.log(msg));
```

---

### 🏡 Moradias e Avaliações — `/api/stays`, `/api/reviews`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `POST` | `/stays` | ✅ JWT | PROPRIETARIO | Registra estudante como inquilino (via e-mail) |
| `PATCH` | `/stays/:id/encerrar` | ✅ JWT | PROPRIETARIO | Encerra moradia (libera avaliações) |
| `GET` | `/stays/mine` | ✅ JWT | Qualquer | Lista moradias do usuário |
| `GET` | `/reviews/mine` | ✅ JWT | Qualquer | Avaliações enviadas/recebidas |
| `POST` | `/reviews/imovel` | ✅ JWT | ESTUDANTE | Avalia imóvel (1–5 estrelas) após stay encerrado |
| `POST` | `/reviews/inquilino` | ✅ JWT | PROPRIETARIO | Avalia inquilino (pontualidade, conservação, convivência) |
| `GET` | `/students/:id/reputacao` | ✅ JWT | PROPRIETARIO verificado | Consulta reputação de um estudante |

---

### 📁 Uploads — `/api/uploads`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `POST` | `/uploads/documento` | ✅ JWT | Qualquer | Envia documento de verificação (PDF/imagem) — armazenamento privado |
| `POST` | `/uploads/foto` | ✅ JWT | PROPRIETARIO | Envia foto de imóvel (JPG/PNG/WEBP) — retorna URL pública |
| `POST` | `/uploads/avatar` | ✅ JWT | Qualquer | Envia foto de perfil |
| `GET` | `/uploads/documento/:id` | ✅ JWT | ADMIN | Visualiza documento privado de um usuário |

**Arquivos públicos (fotos de imóveis):** servidos em `/files/:nome`

---

### 🛡️ Administração — `/api/admin`, `/api/reports`

| Método | Rota | Auth | Papel | Descrição |
|---|---|---|---|---|
| `POST` | `/reports` | ✅ JWT | Qualquer | Denuncia um anúncio (oculta preventivamente) |
| `GET` | `/admin/kpis` | ✅ JWT | ADMIN | Contadores de pendências |
| `GET` | `/admin/users` | ✅ JWT | ADMIN | Lista usuários em análise |
| `PATCH` | `/admin/users/:id/verificar` | ✅ JWT | ADMIN | Aprova cadastro → status `VERIFICADO` |
| `PATCH` | `/admin/users/:id/recusar` | ✅ JWT | ADMIN | Rejeita cadastro com motivo → `PENDENTE_CORRECAO` |
| `GET` | `/admin/rooms` | ✅ JWT | ADMIN | Lista quartos em moderação |
| `PATCH` | `/admin/rooms/:id/aprovar` | ✅ JWT | ADMIN | Publica anúncio → status `ATIVO` |
| `PATCH` | `/admin/rooms/:id/rejeitar` | ✅ JWT | ADMIN | Rejeita anúncio com motivo |
| `GET` | `/admin/reports` | ✅ JWT | ADMIN | Lista denúncias abertas |
| `PATCH` | `/admin/reports/:id` | ✅ JWT | ADMIN | Resolve denúncia: `MANTER`, `AJUSTE`, `EXCLUIR` ou `BANIR` |

---

## 🔒 Segurança

### Autenticação e Autorização

| Mecanismo | Implementação |
|---|---|
| **Hashing de Senhas** | Argon2id (resistente a GPU/ASIC) via lib `argon2` |
| **Token de Acesso** | JWT Bearer com expiração de **7 dias** |
| **RBAC** | Decorator `@Roles('ESTUDANTE' \| 'PROPRIETARIO' \| 'ADMIN')` + `AuthGuard` global |
| **Payload do Token** | `{ sub: userId, role: Role }` — verificado em cada request |

### Armazenamento de Token (Frontend)

O token JWT é armazenado em **`sessionStorage`** (isolado por aba), nunca em `localStorage`. Isso protege contra ataques XSS que tentam persistir credenciais entre sessões.

### Proteção de Dados

| Medida | Detalhe |
|---|---|
| **Documentos privados** | Armazenados em `uploads/private/` — sem rota estática pública. Acesso apenas por `GET /api/uploads/documento/:id` com JWT de ADMIN |
| **Fotos públicas** | Servidas em `/files/:nome` com UUID aleatório no nome |
| **CORS** | Restrito ao domínio do frontend via `getFrontendOriginPolicy()` |
| **Validação de entrada** | `ValidationPipe` global com `whitelist: true` (remove campos não declarados) |
| **Senha não exposta** | Funções `safe()` removem `senhaHash` e `documentoArquivo` antes de retornar o perfil |
| **Mensagem genérica de login** | "E-mail ou senha inválidos" — não revela qual campo está incorreto |
| **Conformidade** | LGPD (Lei Geral de Proteção de Dados) |
| **Transporte** | HTTPS + TLS 1.3 em produção |

### Status de Verificação de Usuário

```
EM_ANALISE ──(admin aprova)──→ VERIFICADO
     │
     └──(admin rejeita)──→ PENDENTE_CORRECAO ──(reenvio)──→ EM_ANALISE
```

---

## 🗄️ Banco de Dados

### Configuração

- **SGBD:** PostgreSQL 16
- **Extensão espacial:** PostGIS 3.4 (cálculo de distância geoespacial via `ST_DistanceSphere`)
- **ORM:** TypeORM com `synchronize: true` em dev (usar migrations em produção)
- **Inicialização:** `docker/init.sql` ativa a extensão PostGIS

### Estratégia de Geocoding

A busca por proximidade usa **coordenadas `latitude`/`longitude`** salvas em cada `Property`. O cálculo de distância é feito com a fórmula **Haversine** diretamente no PostgreSQL via `ST_DistanceSphere(ST_MakePoint(...), ST_MakePoint(...))`.

O geocoding de endereços digitados usa a **API Nominatim (OpenStreetMap)**, com:
- Fila serializada (1 req/s, respeito ao rate limit)
- Cache in-memory de 6 horas (até 200 entradas)
- Validação de que o resultado pertence a Quixadá/CE/BR

---

## 📐 Modelo de Domínio

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            MODELO DE DOMÍNIO                                │
└──────────────────────────────────────────────────────────────────────────────┘

                              ┌─────────────┐
                              │    User     │
                              │─────────────│
                              │ id (UUID)   │
                              │ nome        │
                              │ email       │
                              │ senhaHash   │
                              │ role ───────┼── ESTUDANTE | PROPRIETARIO | ADMIN
                              │ statusVer.  ┼── EM_ANALISE | VERIFICADO | PENDENTE_CORRECAO
                              │ cpf         │
                              │ telefone    │
                              │ fotoPerfil  │
                              │ docArquivo  │
                              │ universidade│
                              │ matricula   │
                              │ estiloVida[]│
                              │ buscaComp.  │
                              │ banido      │
                              └──────┬──────┘
                                     │ 1
                   ┌─────────────────┼──────────────────────┐
                   │                 │                      │
                   │ 1:N             │ 1:N                  │
                   ▼                 ▼                      ▼
          ┌────────────────┐  ┌──────────────┐    ┌──────────────────┐
          │   Property     │  │   Favorite   │    │      Visit       │
          │────────────────│  │──────────────│    │──────────────────│
          │ id (UUID)      │  │ id           │    │ id               │
          │ ownerId → User │  │ userId → User│    │ roomId → Room    │
          │ titulo         │  │ roomId → Room│    │ studentId → User │
          │ descricao      │  └──────────────┘    │ ownerId          │
          │ tipoImovel ────┼── Casa|Kitnet|Apto   │ tipo ───────────┼── PRESENCIAL|VIDEO
          │ endereco       │    |Quarto            │ data            │
          │ bairro         │                      │ horario         │
          │ latitude       │                      │ status ─────────┼── PENDENTE|ACEITA|RECUSADA
          │ longitude      │                      └──────────────────┘
          │ especificacoes │
          │ contasInclusas │
          │ regras         │
          │ tags           │
          │ fotos (jsonb)  │
          └───────┬────────┘
                  │ 1:N (CASCADE)
                  ▼
          ┌────────────────┐
          │     Room       │
          │────────────────│
          │ id (UUID)      │
          │ propertyId     │
          │ nome           │
          │ tipoVaga ──────┼── INDIVIDUAL|COMPARTILHADO|IMOVEL_COMPLETO
          │ valorMensal    │
          │ status ────────┼── EM_ANALISE|ATIVO|ALUGADO|OCULTO|REJEITADO
          │ motivoRejeicao │
          │ historicoPr.[] │
          └───────┬────────┘
                  │
         ┌────────┼─────────────────────────────┐
         │        │                             │
         │ 1:N    │ 1:N                         │ 1:N
         ▼        ▼                             ▼
  ┌────────────┐ ┌──────────────────┐  ┌──────────────────┐
  │   Report   │ │      Stay        │  │  Conversation    │
  │────────────│ │──────────────────│  │──────────────────│
  │ id         │ │ id               │  │ id               │
  │ roomId     │ │ roomId → Room    │  │ studentId → User │
  │ autorId    │ │ studentId → User │  │ ownerId → User   │
  │ motivo     │ │ ownerId          │  │ roomId → Room    │
  │ detalhes   │ │ status ──────────┼──  ATIVA|ENCERRADA  │
  │ status ────┼── ABERTA|RESOLVIDA│ │ inicio           │
  │ acao ──────┼── MANTER|AJUSTE   │ │ fim              │
  │            │    |EXCLUIR|BANIR │ └────────┬─────────┘
  └────────────┘ └───────┬──────────┘          │ 1:N
                         │ 1:N (após encerrar)  ▼
                         ▼               ┌──────────────┐
                  ┌──────────────┐       │   Message    │
                  │    Review    │       │──────────────│
                  │──────────────│       │ id           │
                  │ id           │       │ conversationId│
                  │ stayId → Stay│       │ senderId     │
                  │ roomId       │       │ texto        │
                  │ autorId      │       │ lido         │
                  │ alvoUserId   │       └──────────────┘
                  │ alvo ────────┼── IMOVEL | INQUILINO
                  │ notas (jsonb)│
                  │ nota (1..5)  │
                  │ comentario   │
                  │ recomenda    │
                  └──────────────┘
```

### Status dos Quartos (máquina de estados)

```
                    ┌─────────────┐
     [proprietário  │  EM_ANALISE │  [novo anúncio]
      cria anúncio] └──────┬──────┘
                           │
              ┌────────────┴────────────┐
              │ admin aprova            │ admin rejeita
              ▼                        ▼
         ┌─────────┐             ┌──────────┐
    ┌───▶│  ATIVO  │             │ REJEITADO│
    │    └────┬────┘             └──────────┘
    │         │
    │    ┌────┴──────────────────┐
    │    │ proprietário          │ usuário denuncia
    │    │ marca "Alugado"       ▼
    │    ▼                  ┌─────────┐
    │ ┌─────────┐           │ OCULTO  │ → fila admin
    └─│ ALUGADO │           └─────────┘
      └─────────┘
```

---

## 📄 Especificação de Requisitos

### Descrição do Sistema

**Moradia Universitária (Sertão Acolhedor)** é uma plataforma web intermediadora entre estudantes universitários e proprietários de imóveis em Quixadá-CE, resolvendo as dificuldades de busca de moradia no interior do Ceará. Elimina a dependência de grupos desorganizados em redes sociais, oferecendo anúncios auditados, filtros inteligentes por perfil e localização, comunicação direta via chat e um sistema mútuo de avaliações.

### Requisitos de Negócio

| ID | Requisito |
|---|---|
| RN001 | **Redução de Fraude:** Autenticar proprietários e auditar fotos dos imóveis para eliminar golpes. |
| RN002 | **Centralização:** Substituir grupos de WhatsApp/Facebook por uma plataforma estruturada única. |

### Requisitos de Usuário

| ID | Requisito |
|---|---|
| RU001 | O estudante deve filtrar imóveis por orçamento, localização do campus e estilo de vida. |
| RU002 | O proprietário deve cadastrar, atualizar valores, gerenciar fotos e pausar vagas facilmente. |
| RU003 | O estudante deve contatar o proprietário e agendar visitas presenciais ou virtuais. |
| RU005 | O administrador deve validar cadastros, moderar anúncios e tratar denúncias. |

---

### Requisitos Funcionais

| ID | Requisito | Prioridade | Implementado |
|---|---|---|---|
| RF001 | **Cadastro de Estudante com Vínculo Acadêmico** — Upload de comprovante de matrícula; status inicial `EM_ANALISE`. | 🔴 Essencial | ✅ |
| RF002 | **Cadastro de Proprietário/Locador** — Upload de documento oficial; verificação pelo admin; selo `Verificado`. | 🔴 Essencial | ✅ |
| RF003 | **Autenticação por E-mail e Senha** — Mínimo 8 caracteres com letras e números; mensagem genérica de erro. | 🔴 Essencial | ✅ |
| RF004 | **Login Social (Google OAuth2)** — Suporte a contas pessoais e institucionais. | 🟡 Importante | 🔲 TODO |
| RF005 | **Perfil de Convivência** — Estilo de vida, horários, tolerância a barulho, pets. | 🟢 Desejável | ✅ |
| RF006 | **Cadastro e Submissão de Imóvel/Quarto** — Todo anúncio nasce `EM_ANALISE`, publicado só após admin aprovar. | 🔴 Essencial | ✅ |
| RF007 | **Upload de Fotos Auditadas** — Obrigatório: quarto, banheiro, fachada e áreas comuns. | 🔴 Essencial | ✅ |
| RF008 | **Edição e Atualização de Anúncios** — Histórico de preços registrado a cada alteração. | 🔴 Essencial | ✅ |
| RF009 | **Pausar ou Inativar Anúncio** — Alternância `Disponível ↔ Alugado` pelo proprietário. | 🟡 Importante | ✅ |
| RF010 | **Filtro por Faixa de Preço e Despesas** — Valor máximo + contas inclusas (água, luz, internet, gás). | 🔴 Essencial | ✅ |
| RF011 | **Filtro e Busca por Proximidade do Campus** — Raio de 1/3/5 km em relação à UFC, UECE ou Rodoviária; ordenado por proximidade. | 🔴 Essencial | ✅ |
| RF012 | **Filtro por Estilo de Vida e Perfil da Casa** — Tags: "Casa Silenciosa", "Aceita Pets", "Ambiente de Estudo", "República Festiva". | 🟡 Importante | ✅ |
| RF013 | **Favoritar e Salvar Moradias** — Lista de comparação de imóveis pelo estudante. | 🟢 Desejável | ✅ |
| RF014 | **Chat Interno Direto** — Mensagens em tempo real (Socket.io) sem expor contatos pessoais. | 🔴 Essencial | ✅ |
| RF015 | **Agendamento de Visita** — Formulário com data, horário e modalidade (presencial/vídeo); aceite pelo proprietário. | 🟡 Importante | ✅ |
| RF019 | **Avaliação do Imóvel pelo Estudante** — 1–5 estrelas, comentário; exige stay encerrado. | 🔴 Essencial | ✅ |
| RF020 | **Avaliação do Inquilino pelo Proprietário** — Pontualidade, conservação, convivência; visível só a proprietários verificados. | 🟡 Importante | ✅ |
| RF021 | **Denúncia de Anúncio** — Oculta preventivamente e encaminha à fila do admin. | 🔴 Essencial | ✅ |
| RF022 | **Validação Administrativa de Documentos** — Aprovar/rejeitar comprovantes; liberar ou bloquear permissões. | 🔴 Essencial | ✅ |
| RF023 | **Moderação Administrativa de Anúncios** — Fila de aprovação de novos anúncios. | 🔴 Essencial | ✅ |
| RF024 | **Gestão da Fila de Denúncias** — Ações: `MANTER`, `AJUSTE`, `EXCLUIR`, `BANIR`. | 🔴 Essencial | ✅ |

> **RFs removidos na versão 3.0:** RF016 (assinatura de contrato), RF017 (vistoria digital), RF018 (checklist fotográfico) — funcionalidades jurídicas/contratuais fora do escopo atual.

---

### Requisitos Não Funcionais

| ID | Requisito | Prioridade | Solução |
|---|---|---|---|
| RNF001 | **Segurança e LGPD** — HTTPS + TLS 1.3, Argon2id, JWT, documentos privados isolados. | 🔴 Essencial | Argon2id + JWT Bearer + `uploads/private` sem rota pública |
| RNF002 | **Usabilidade e Acessibilidade** — Mobile-First, WCAG 2.1 / eMAG, Dark Mode de alto contraste. | 🔴 Essencial | Tailwind CSS responsivo + design system |
| RNF003 | **Desempenho** — Resposta do catálogo < 2s; disponibilidade ≥ 99,5%. | 🟡 Importante | Cache Nominatim in-memory + índices espaciais PostGIS |

---

## 🧪 Testes Automatizados (Cypress & Selenium)

O projeto conta com duas suítes complementares de testes automatizados **End-to-End (E2E)** para validar fluxos críticos de ponta a ponta (interface, rotas, regras de negócio, RBAC e responsividade):

| Ferramenta | Linguagem / Runner | Foco Principal | Localização |
|---|---|---|---|
| **Cypress** | TypeScript / Node.js | Fluxos E2E rápidos no navegador com interceptação de rede (`cy.intercept`), comandos customizados e validação de estados de UI | `frontend/cypress/` |
| **Selenium WebDriver** | Python / Pytest | Automação cross-browser real via ChromeDriver, validação de DOM, autenticação via `sessionStorage` e checagem de responsividade mobile | `tests/selenium/` |

---

### ⚙️ Como Funcionam os Testes

1. **Isolamento por Teste:**
   - No **Cypress** (`frontend/cypress/support/e2e.ts`), o `sessionStorage` é limpo automaticamente antes de cada caso (`beforeEach`), garantindo que nenhum token JWT vaze entre testes.
   - No **Selenium** (`tests/selenium/conftest.py`), a fixture `driver` cria e encerra uma nova instância do Chrome (`scope="function"`) a cada teste.

2. **Autenticação Rápida (`loginAs` / `login_as`):**
   - Em vez de preencher o formulário de login em todos os testes, as suítes possuem helpers que fazem `POST /api/auth/login` diretamente na API e injetam o JWT em `window.sessionStorage.setItem('nh_token', token)`.
   - Os fluxos de login pela interface são testados separadamente nas suítes de autenticação.

3. **Interceptação e Mocks Controlados (Cypress):**
   - Cenários que dependem de estados específicos (ex.: lista vazia no catálogo, usuário pendente no painel admin, moradia encerrada para avaliação ou proprietário não verificado) utilizam `cy.intercept()` para simular respostas determinísticas da API sem sujar o banco de dados.

4. **Pré-requisito de Execução:**
   - Para rodar as suítes contra a aplicação real, suba o ambiente antes (`docker compose up` ou backend + frontend locais) com o frontend em `http://localhost:3000` e a API em `http://localhost:3002/api`.

---

### 📂 Estrutura dos Arquivos de Teste

```text
├── frontend/
│   ├── cypress.config.ts                       # Configuração baseUrl, viewport, env e timeouts
│   └── cypress/
│       ├── fixtures/
│       │   └── users.json                      # Credenciais e dados de massa de teste
│       ├── support/
│       │   ├── commands.ts                     # Comandos: loginAs, loginWithCredentials, logout, getByTestId
│       │   └── e2e.ts                          # Hooks globais e limpeza de sessionStorage
│       └── e2e/
│           ├── 01_autenticacao.cy.ts           # Cadastro, login, mensagens genéricas, RBAC, logout
│           ├── 02_catalogo_busca.cy.ts         # Filtros de preço, campus, raio, contas, tags, mapa
│           ├── 03_favoritos.cy.ts              # Favoritar, listar, remover e proteção de rota
│           ├── 04_chat_mensagens.cy.ts         # Iniciar conversa, histórico, envio, badge não lidas
│           ├── 05_visitas.cy.ts                # Solicitar presencial/vídeo, aceitar e recusar
│           ├── 06_proprietario.cy.ts           # Dashboard, fotos obrigatórias, preço, status, exclusão
│           ├── 07_admin.cy.ts                  # KPIs, aprovar/recusar usuário, aprovar anúncio, denúncias
│           └── 08_avaliacoes_denuncias.cy.ts   # Denunciar anúncio, avaliar imóvel e avaliar inquilino
│
└── tests/
    └── selenium/
        ├── requirements.txt                    # selenium, pytest, webdriver-manager, requests
        ├── conftest.py                         # Fixtures driver, wait e login_as
        ├── test_01_autenticacao.py             # Login, erro genérico, cadastro, redirecionamento
        ├── test_02_catalogo_busca.py           # Catálogo, preço, campus UFC, Leaflet e mobile <768px
        ├── test_03_favoritos_visitas.py        # Favoritos e agendamento de visita presencial
        ├── test_04_proprietario_admin.py       # Dashboard proprietário, validação fotos e RBAC admin
        └── test_05_avaliacoes_denuncias.py     # Mensagens, avaliações e botão de denúncia
```

---

### 📊 Cobertura dos Casos de Teste

#### Suíte Cypress (55 casos)

| Arquivo | IDs | O que valida |
|---|---|---|
| `01_autenticacao.cy.ts` | `CT-AUTH-01` a `CT-AUTH-10` | Cadastro estudante/proprietário (`EM_ANALISE`), senha fraca, e-mail duplicado, login válido, erro genérico (`RF003`), proteção de rotas (`/favoritos`, `/admin`) e logout |
| `02_catalogo_busca.cy.ts` | `CT-CAT-01` a `CT-CAT-10` | Listagem, filtro por preço máximo (`RF010`), campus/raio (`RF011`), contas inclusas, tags (`RF012`), lista vazia, detalhe, mapa Leaflet e avaliações |
| `03_favoritos.cy.ts` | `CT-FAV-01` a `CT-FAV-05` | Adicionar favorito, destaque visual, remover favorito, redirecionamento sem login e dados do card |
| `04_chat_mensagens.cy.ts` | `CT-MSG-01` a `CT-MSG-07` | Iniciar conversa no anúncio, listar conversas, carregar histórico, enviar mensagem, bloquear envio vazio, badge de não lidas e visão do proprietário |
| `05_visitas.cy.ts` | `CT-VIS-01` a `CT-VIS-07` | Agendar visita `PRESENCIAL` e `VIDEO`, validação de data obrigatória, listagem do estudante e aceite/recusa pelo proprietário |
| `06_proprietario.cy.ts` | `CT-PROP-01` a `CT-PROP-08` | Dashboard de quartos, validação de fotos obrigatórias (`RF007`), bloqueio de não verificado, edição de preço (`RF008`), alternância `ATIVO`/`ALUGADO` (`RF009`) e exclusão |
| `07_admin.cy.ts` | `CT-ADM-01` a `CT-ADM-05` | KPIs, aprovação e recusa de documentos (`RF022`), aprovação de anúncios (`RF023`) e resolução de denúncias (`RF024`) |
| `08_avaliacoes_denuncias.cy.ts` | `CT-REV-01` a `CT-REV-03` | Denúncia de anúncio (`RF021`), avaliação do imóvel pelo estudante (`RF019`) e avaliação do inquilino pelo proprietário (`RF020`) |

#### Suíte Selenium (19 casos)

| Arquivo | IDs | O que valida |
|---|---|---|
| `test_01_autenticacao.py` | `CT-SEL-AUTH-01` a `05` | Carregamento da tela de login, erro genérico, login com gravação de JWT no `sessionStorage`, cadastro de estudante e redirecionamento sem token |
| `test_02_catalogo_busca.py` | `CT-SEL-CAT-01` a `05` | Renderização de cards, filtro por preço máximo, distância PostGIS por campus UFC, mapa Leaflet no detalhe e responsividade mobile `375x812` (`RNF002`) |
| `test_03_favoritos_visitas.py` | `CT-SEL-FAV-01`, `CT-SEL-VIS-01` | Favoritar imóvel e solicitar visita presencial |
| `test_04_proprietario_admin.py` | `CT-SEL-PROP-01/02`, `CT-SEL-ADM-01/02` | Dashboard do proprietário, bloqueio sem fotos, painel de KPIs do admin e bloqueio RBAC para estudante |
| `test_05_avaliacoes_denuncias.py` | `CT-SEL-MSG-01`, `CT-SEL-REV-01`, `CT-SEL-REP-01` | Acesso ao painel de mensagens, página de avaliações e presença do botão de denúncia |

---

### ▶️ Como Executar os Testes

#### 1. Executando com Cypress

```bash
cd frontend
npm install

# Modo interativo (abre a interface gráfica do Cypress)
npm exec cypress open

# Modo headless (terminal / CI — executa todas as specs)
npm run test:e2e

# Executar apenas uma spec específica
npm run test:e2e -- --spec "cypress/e2e/01_autenticacao.cy.ts"
```

No PowerShell do Windows, use `npm.cmd` no lugar de `npm` se a política de execução bloquear `npm.ps1`.

> **Pré-requisitos:** esta é uma suíte E2E, não unitária. Mantenha frontend (`http://localhost:3000`) e backend (`http://localhost:3001/api`) ativos, com o banco conectado e os usuários/dados de teste necessários. Para usar a API exposta pelo Docker Compose na porta `3002`, execute `npm run test:e2e -- --env apiUrl=http://localhost:3002/api`.

---

#### 2. Executando com Selenium (Python + Pytest)

```bash
cd tests/selenium

# Crie e ative um ambiente virtual (recomendado)
python3 -m venv .venv
source .venv/bin/activate        # Linux/macOS
# .venv\Scripts\activate         # Windows

# Instale as dependências (Selenium, Pytest, WebDriver Manager e Requests)
pip install -r requirements.txt

# Execute todos os testes em modo headless (padrão)
pytest -v

# Execute vendo o navegador abrir na tela
HEADLESS=false pytest -v

# Execute um arquivo específico
pytest -v test_02_catalogo_busca.py
```

> **Variáveis opcionais do Selenium:** `E2E_BASE_URL` (padrão `http://localhost:3000`), `E2E_API_URL` (padrão `http://localhost:3002/api`), `TEST_STUDENT_EMAIL`, `TEST_STUDENT_PASS`, `TEST_OWNER_EMAIL`, `TEST_OWNER_PASS`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASS`.

---

## ☁️ Deploy em VPS com Docker & Uso em Produção

### Provedor Recomendado

Para hospedar a stack completa (**Next.js + NestJS + PostgreSQL/PostGIS + Redis**), a opção recomendada é a **Hetzner Cloud (CX22 — 2 vCPU, 4 GB RAM, NVMe)** pelo melhor custo-benefício, ou **Oracle Cloud (Always Free ARM)** para custo zero (alternativamente, **DigitalOcean Droplet** de 2–4 GB RAM).

### Subindo a Aplicação na VPS

```bash
# 1. Na VPS (Ubuntu 24.04), instale o Docker
curl -fsSL https://get.docker.com | sh

# 2. Clone o repositório e configure o .env de produção
git clone https://github.com/ArturSgit/New_House_Quixada.git
cd New_House_Quixada

cat << 'EOF' > .env
POSTGRES_PORT=5432
REDIS_PORT=6380
BACKEND_PORT=3002
FRONTEND_PORT=3000
JWT_SECRET=troque-por-uma-chave-segura-de-64-caracteres
EOF

# 3. Suba todos os containers
docker compose up -d --build
```

Para publicar com domínio e **HTTPS (TLS 1.3)**, configure um proxy reverso **Nginx + Certbot** apontando para `127.0.0.1:3000` (Frontend) e `127.0.0.1:3002` (API + WebSocket) e atualize `FRONTEND_URL`, `API_URL`, `NEXT_PUBLIC_API_URL` e `NEXT_PUBLIC_WS_URL` no `docker-compose.yml`.

### Como Usar a Aplicação em Deploy

1. Acesse a URL pública do frontend (ex.: `http://SEU_IP_VPS:3000` ou `https://seudominio.com`).
2. **Estudante:** clique em **Criar nova conta** (`/cadastro`), envie o comprovante de matrícula e aguarde aprovação; após logado, filtre imóveis por campus/preço em `/catalogo`, favorite, agende visitas e converse via chat.
3. **Proprietário:** cadastre-se como proprietário, envie documento com foto; após aprovação do Admin, publique quartos em `/proprietario/novo` e gerencie disponibilidade, visitas e moradias em `/proprietario`.
4. **Administrador:** acesse `/admin` para validar documentos de usuários, aprovar anúncios em análise e moderar denúncias.

### 🧪 Rodando os Testes Cypress Contra a Aplicação em Deploy

Com a aplicação publicada na **AWS EC2 (`http://18.119.248.184:3000`)**, você pode executar toda a suíte **Cypress (8 specs · 55 casos)** diretamente da sua máquina apontando para o servidor no ar:

```bash
cd frontend
npm install

# 1. Executar todas as 8 specs no Chrome (modo terminal)
npx cypress run --browser chrome \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api

# 2. Abrir a interface visual do Cypress apontando para o servidor no ar
npx cypress open \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api

# 3. Rodar apenas uma spec específica (ex.: catálogo)
npx cypress run --browser chrome \
  --spec "cypress/e2e/02_catalogo_busca.cy.ts" \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api

# 4. Passando as contas de teste do ambiente em produção
npx cypress run --browser chrome \
  --config baseUrl=http://18.119.248.184:3000 \
  --env apiUrl=http://18.119.248.184:3002/api,studentEmail=alice092@gmail.com,studentPassword=artur1234,ownerEmail=proprietario092@gmail.com,ownerPassword=artur1234,adminEmail=artur092@gmail.com,adminPassword=artur1234
```

> 📄 Relatório detalhado dos testes contra a aplicação em deploy: [RELATORIO_TESTES_DEPLOY.md](docs/RELATORIO_TESTES_DEPLOY.md).

---

## ✅ Validação com Usuários Reais

O sistema publicado em produção (`http://18.119.248.184:3000`) foi validado na prática com **15 participantes** por meio de formulário estruturado de 11 perguntas:

- **Estudantes universitários** das quatro instituições de Quixadá: **UFC (Campus Quixadá)**, **UECE (FECLESC)**, **IFCE (Campus Quixadá)** e **Unicatólica**;
- **2 proprietários de casas** em Quixadá, avaliando o cadastro de imóveis e controle de disponibilidade;
- **Validação do módulo de Administração (`/admin`)**, testando aprovação de documentos, moderação de anúncios e denúncias.

**Principais resultados:** **100%** consideraram a página do imóvel clara e o sistema **muito melhor** que grupos de WhatsApp/redes sociais; **93,3%** afirmaram sentir muita segurança contra golpes e **93,3%** recomendariam a plataforma com certeza.

> 📄 Relatório completo com todas as perguntas e percentuais: [RELATORIO_VALIDACAO.md](docs/RELATORIO_VALIDACAO.md)  
> 📝 Formulário utilizado na validação: [Google Forms — NewHouse Quixadá](https://docs.google.com/forms/d/e/1FAIpQLSctvwBxy55Fd8HlOeB_-cxeAydzUF2WyO_O6asV36CeLrvQ9w/viewform?usp=dialog)

---

<div align="center">

**NewHouse Quixadá** · Moradia universitária com transparência e segurança · Quixadá – CE 🇧🇷

</div>

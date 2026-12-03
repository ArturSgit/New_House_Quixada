# Especificação da Arquitetura Modular — NewHouse Quixadá

Este documento detalha a **Arquitetura Modular em Camadas** do sistema **NewHouse Quixadá**, estruturada segundo os princípios de **Separação de Responsabilidades (SoC)**, **Domain-Driven Design (DDD)** e **Cliente-Servidor Desacoplado**.

---

## 1. Visão Geral

O sistema é dividido em duas aplicações independentes orquestradas via **Docker Compose**:

- **Cliente Web (Frontend):** `Next.js 14` (App Router) + `React 18` + `TypeScript` + `Tailwind CSS` + `Leaflet` + `Socket.io-client`.
- **Servidor de Aplicação (Backend):** `NestJS 10` (Node.js) organizado em módulos de domínio coesos, comunicando-se via **API REST (`/api/*`)** e **WebSockets (`Socket.io`)**.
- **Persistência e Infraestrutura:** `PostgreSQL 16` com extensão espacial `PostGIS 3.4` (via `TypeORM`), `Redis 7` e armazenamento em disco separado entre arquivos públicos (`uploads/public`) e privados (`uploads/private`).

---

## 2. Diagrama de Arquitetura Modular

```mermaid
flowchart TB
    User["🌐 Usuário / Navegador (http://18.119.248.184:3000)"]

    subgraph VPS["Ambiente em Produção — AWS EC2 (Ubuntu · Docker Compose)"]
        subgraph Client["Container Frontend (:3000) — Next.js 14 / React 18"]
            Pages["Páginas App Router (/catalogo, /imoveis/[id], /favoritos, /visitas, /mensagens, /avaliacoes, /proprietario, /admin, /conta, /login, /cadastro)"]
            Components["Componentes UI (Navbar, PropertyCard, LocationMap, LocationPicker, Modal)"]
            ClientLib["Utilitários & Sessão (api.ts, useUser.ts, locations.ts, property-specifications.ts)"]
            Pages --> Components
            Pages --> ClientLib
        end

        subgraph Backend["Container Backend (:3002 -> :3001) — NestJS 10 Modular"]
            Common["Módulo Comum (AuthGuard JWT, @Roles RBAC, @CurrentUser, CORS Policy)"]

            subgraph CoreModules["Módulos de Domínio (AppModule)"]
                AuthMod["AuthModule (/api/auth)"]
                PropMod["PropertiesModule (/api/rooms, /api/properties, /api/locations)"]
                FavMod["FavoritesModule (/api/favorites)"]
                VisitMod["VisitsModule (/api/visits)"]
                MessagesMod["MessagesModule (/api/conversations + ChatGateway WS)"]
                StayMod["StaysModule (/api/stays, /api/reviews, /api/students)"]
                UploadMod["UploadsModule (/api/uploads, /files/*)"]
                AdminMod["AdminModule (/api/admin, /api/reports)"]
            end

            Common -. "Protege rotas e injeta usuário" .-> CoreModules
            Entities["Camada de Entidades TypeORM (User, Property, Room, Favorite, Visit, Conversation, Message, Stay, Review, Report)"]
            CoreModules --> Entities
        end

        subgraph Data["Containers de Dados & Volumes"]
            PG[("PostgreSQL 16 + PostGIS 3.4 (:5432)")]
            Redis[("Redis 7 (:6380)")]
            PublicFS["Volume uploads/public (Fotos de imóveis e avatares)"]
            PrivateFS["Volume uploads/private (Documentos restritos ao ADMIN)"]
        end
    end

    Nominatim["Nominatim OSM (Geocoding externo)"]

    User -- "HTTP :3000" --> Client
    Client -- "REST JSON (:3002/api/*)" --> Common
    Client -- "WebSocket (Socket.io)" --> MessagesMod
    Entities --> PG
    PropMod -. "Cache / Consultas" .-> Redis
    PropMod -. "Geocoding Quixadá" .-> Nominatim
    UploadMod --> PublicFS
    UploadMod --> PrivateFS
```

---

## 3. Especificação dos Módulos do Backend (`backend/src/`)

Todos os módulos são registrados no módulo raiz `AppModule` (`app.module.ts`), que configura o `TypeOrmModule.forRoot(...)` e carrega as entidades centralizadas em `entities.ts`.

### 3.1 Camada Transversal (`common/`)

| Arquivo | Responsabilidade |
|---|---|
| `common/auth.ts` | Implementa o `AuthGuard` (validação do token Bearer JWT), o decorator `@Roles(...roles)` para controle de acesso baseado em papéis (**RBAC**: `ESTUDANTE`, `PROPRIETARIO`, `ADMIN`) e `@CurrentUser()` para extração do payload `{ sub, role }`. |
| `common/frontend-origins.ts` | Define a política dinâmica de CORS (`getFrontendOriginPolicy()`), restringindo origens autorizadas para HTTP e WebSocket. |
| `main.ts` | Bootstrap da aplicação NestJS: ativa CORS, configura `ValidationPipe` global (`whitelist: true, transform: true`), define prefixo `/api` e expõe apenas `uploads/public` em `/files`. |

### 3.2 Módulos de Domínio

| Módulo | Arquivo | Entidades | Responsabilidades |
|---|---|---|---|
| **AuthModule** | `auth/auth.module.ts` | `User` | Cadastro (`ESTUDANTE`/`PROPRIETARIO`), hashing de senhas com `Argon2id`, login com erro genérico (RF003), emissão de JWT (`7d`), consulta/renovação de sessão (`/auth/me`) e atualização de preferências de convivência (RF005). |
| **PropertiesModule** | `properties/properties.module.ts` | `Property`, `Room`, `User`, `Review` | Busca pública com filtros combinados (preço, contas inclusas, tags, campus `UFC`/`UECE`/`RODOVIARIA`, faixas de distância via `ST_DistanceSphere` do PostGIS), geocoding em Quixadá via Nominatim com cache em memória (6h), criação de imóveis/quartos (`EM_ANALISE`), edição de preço com histórico (`historicoPreco`), alternância `ATIVO ↔ ALUGADO` e exclusão. |
| **FavoritesModule** | `favorites/favorites.module.ts` | `Favorite`, `Room`, `Review` | Exclusivo para `ESTUDANTE`. Lista imóveis salvos com média de avaliações, retorna IDs favoritados e adiciona/remove favoritos sem duplicidade (`@Unique(['userId', 'roomId'])`). |
| **VisitsModule** | `visits/visits.module.ts` | `Visit`, `Room` | Solicitação de visitas (`PRESENCIAL` ou `VIDEO`) por estudantes, listagem unificada para estudante/proprietário e resposta do proprietário (`ACEITA` / `RECUSADA`) para visitas `PENDENTE`. |
| **MessagesModule** | `messages/messages.module.ts` | `Conversation`, `Message`, `Room`, `Visit` | Inicia conversas únicas por `(studentId, roomId)` sem expor contatos pessoais, lista conversas com resumo de agendamento e contagem de não lidas, marca mensagens como lidas ao abrir histórico e gerencia troca em tempo real via `ChatGateway` (`Socket.io`, sala `user:<id>`). |
| **StaysModule** | `stays/stays.module.ts` | `Stay`, `Review`, `Room`, `User` | Registra moradia sem contrato (`ATIVA` → `ENCERRADA`), habilita avaliação bidirecional pós-encerramento (estudante avalia imóvel em `/reviews/imovel`; proprietário avalia inquilino em `/reviews/inquilino`) e expõe reputação do inquilino apenas a proprietários verificados. |
| **UploadsModule** | `uploads/uploads.module.ts` | `User` | Processa uploads com `Multer` (limite 10 MB, UUID no nome): fotos de imóveis e avatares vão para `uploads/public`; documentos de validação vão para `uploads/private` com leitura via stream restrita a `ADMIN` (`Cache-Control: private, no-store`). |
| **AdminModule** | `admin/admin.module.ts` | `User`, `Room`, `Report` | Exclusivo para `ADMIN` (exceto `POST /reports` aberto a usuários autenticados, que oculta preventivamente o anúncio como `OCULTO`). Fornece KPIs, fila de validação de documentos (`VERIFICADO` / `PENDENTE_CORRECAO`), moderação de anúncios (`ATIVO` / `REJEITADO`) e tratamento de denúncias (`MANTER`, `AJUSTE`, `EXCLUIR`, `BANIR`). |

---

## 4. Especificação Modular do Frontend (`frontend/src/`)

| Camada | Diretório | Responsabilidade |
|---|---|---|
| **Roteamento (App Router)** | `src/app/` | Páginas isoladas por fluxo: públicas (`/`, `/catalogo`, `/imoveis/[id]`, `/login`, `/cadastro`), estudante (`/favoritos`, `/visitas`, `/avaliacoes`, `/mensagens`, `/conta`), proprietário (`/proprietario`, `/proprietario/novo`) e administração (`/admin`). |
| **Componentes Reutilizáveis** | `src/components/` | `Navbar` (navegação contextual por papel + indicador de mensagens não lidas), `PropertyCard` (card de anúncio com distâncias e favorito), `LocationMap` / `LocationPicker` (mapas Leaflet carregados sem SSR) e `Modal`. |
| **Serviços e Hooks** | `src/lib/` | `api.ts` (cliente HTTP com JWT em `sessionStorage`, upload `FormData`, abertura segura de documentos privados via `Blob`), `useUser.ts` (controle de sessão e redirecionamento por papel), `locations.ts` e `property-specifications.ts`. |

---

## 5. Deploy em VPS com Docker

### 5.1 Comparativo de Provedores VPS

| Provedor | Plano Sugerido | Recursos | Indicação |
|---|---|---|---|
| **Hetzner Cloud** *(recomendado para produção)* | **CX22** (~€3,79/mês) | 2 vCPU, 4 GB RAM, 40 GB NVMe | Melhor custo-benefício para rodar PostgreSQL + PostGIS, Redis, NestJS e Next.js com folga e baixa latência. |
| **DigitalOcean** | Basic Droplet ($12–$24/mês) | 2 vCPU, 2–4 GB RAM | Interface simples, backups automáticos e Marketplace com Docker pronto. |
| **Oracle Cloud (OCI)** | Always Free Ampere ARM | Até 4 OCPUs, 24 GB RAM | Melhor opção gratuita (requer atenção na liberação das portas 80/443 na VCN/Security List). |

### 5.2 Passo a Passo de Deploy em VPS Ubuntu 24.04

```bash
# 1. Instalar Docker e Docker Compose na VPS
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# 2. Clonar o repositório
git clone https://github.com/ArturSgit/New_House_Quixada.git
cd New_House_Quixada

# 3. Configurar variáveis de produção (.env)
cat << 'EOF' > .env
POSTGRES_PORT=5432
REDIS_PORT=6380
BACKEND_PORT=3002
FRONTEND_PORT=3000
JWT_SECRET=substitua-por-uma-chave-aleatoria-forte-de-64-caracteres
EOF

# 4. Subir os containers em segundo plano
docker compose up -d --build
```

> **Produção com Domínio e HTTPS (TLS 1.3):** configure um proxy reverso **Nginx** (ou **Caddy**) na VPS apontando `https://seudominio.com` para `127.0.0.1:3000` e `https://api.seudominio.com` para `127.0.0.1:3002`, emitindo certificado gratuito via `certbot --nginx`, e atualize `FRONTEND_URL`, `API_URL`, `NEXT_PUBLIC_API_URL` e `NEXT_PUBLIC_WS_URL` no `docker-compose.yml` com o domínio HTTPS.

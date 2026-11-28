# NewHouse Quixadá

Plataforma web de moradia universitária (UFC/UECE – Quixadá), conforme a SRS v3.0 (sem módulo de contratos/vistoria) e o documento de Arquitetura.

**Stack:** Next.js 14 (React + TypeScript + Tailwind) · NestJS · PostgreSQL + PostGIS · Socket.io · JWT + Argon2id · Redis (infra pronta, cache ainda não ligado)

```
backend/    API NestJS (módulos: auth, uploads, properties, favorites, visits, messages, stays/reviews, admin)
frontend/   Next.js (telas desktop 1440px; layout fluido para virar responsivo)
docs/       GITHUB.md (tutorial de configuração do GitHub)
.github/    CI (build) e template de Pull Request
```

## Rodando localmente
Requisitos: Node.js 20+ e Docker Compose. Para iniciar toda a aplicação em contêineres (frontend, API, PostGIS e Redis), use a seção **Rodando com Docker** abaixo. Os passos locais a seguir são uma alternativa para rodar frontend e API fora do Docker.

```bash
# 1. Configure os ambientes locais (não versionados)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Edite backend/.env e defina JWT_SECRET com uma chave aleatória longa.

# 2. Banco (PostgreSQL + PostGIS) e Redis
docker compose up -d

# 3. Backend
cd backend
npm ci
npm run dev                 # http://localhost:3001/api

# 4. Frontend (outro terminal)
cd frontend
npm ci
npm run dev                 # http://localhost:3000
```
Se a porta `3000` estiver ocupada, o Next.js pode iniciar em outra porta. Em desenvolvimento, a API aceita origens de `localhost` em qualquer porta; em produção, configure `FRONTEND_URL` com as origens permitidas separadas por vírgula.
O TypeORM cria as tabelas automaticamente em desenvolvimento (`synchronize`).

### Rodando com Docker
Com Docker Engine e Docker Compose instalados, na raiz do projeto execute:

```bash
docker compose up --build
```

Se aparecer `permission denied` ao acessar o Docker, repita os comandos com `sudo` (por exemplo, `sudo docker compose up --build`).

Abra `http://localhost:3000` no navegador. A API fica disponível em `http://localhost:3002/api`; PostGIS e Redis também sobem no Compose. O frontend e a API executam em modo de desenvolvimento, com o código do workspace montado para refletir alterações. O banco, as dependências dos contêineres e os arquivos enviados são mantidos em volumes Docker.

Para parar os serviços, pressione `Ctrl+C` ou execute `docker compose down` em outro terminal. Para parar e iniciar em segundo plano, use `docker compose up --build -d` e `docker compose down`. Se seu usuário não tiver acesso ao Docker, use `sudo docker compose down` e `sudo docker compose up --build -d`. Os dados do banco e uploads permanecem nos volumes após `down`; para removê-los intencionalmente, execute `docker compose down -v`.

O Compose usa um segredo JWT de desenvolvimento para facilitar a primeira inicialização. Antes de compartilhar a aplicação ou usá-la fora da máquina local, defina `JWT_SECRET` no ambiente com um valor longo e aleatório. As portas externas podem ser alteradas com `FRONTEND_PORT`, `BACKEND_PORT`, `POSTGRES_PORT` e `REDIS_PORT` no ambiente antes de iniciar o Compose.

### Criando o primeiro administrador
Cadastre-se normalmente como estudante e promova a conta:
```bash
docker compose exec db psql -U newhouse -c "UPDATE \"user\" SET role='ADMIN', \"statusVerificacao\"='VERIFICADO' WHERE email='seu@email.com';"
```

### Fluxo para testar ponta a ponta
1. Cadastre um proprietário → como admin, aprove o cadastro (aba *Validação de Cadastros*).
2. Proprietário cria um imóvel (4 grupos de fotos) → admin aprova em *Aprovação de Anúncios*.
3. Cadastre um estudante → busque no catálogo, favorite, converse, agende visita, denuncie.

## Mapa requisitos → código
| Requisito | Onde |
|---|---|
| RF001/RF002/RF022 cadastro e validação de documentos | `auth`, `uploads`, `admin`, `/cadastro`, `/conta`, `/admin` |
| RF003 login e-mail/senha · RF004 Google | `auth` (Google: TODO) |
| RF005 perfil de convivência e conta | `PATCH /auth/me`, cadastro etapa 3, `/conta` e upload de foto |
| RF006/RF007/RF008/RF009 anúncios | `properties`, `/proprietario/*` |
| RF010/RF011/RF012 busca (preço, bairro/rua, mapa, universidade e distância) | `GET /rooms`, `/locations/search`, `/catalogo` |
| RF013 favoritos e comparação | `favorites`, `/favoritos` |
| RF014 chat · RF015 visitas | `messages` (Socket.io), `visits` |
| RF019/RF020 avaliações | `stays` (registro de moradia sem contrato) |
| RF021/RF023/RF024 denúncia e moderação | `admin`, `/admin` |

## Pendências conhecidas
- Login com Google (RF004), e-mails transacionais (RF001/RF002/RF024) e lembretes de visita (RF015).
- Tela do estudante para avaliar o imóvel (RF019): endpoint pronto (`POST /reviews/imovel`).
- Cache Redis nas buscas (RNF003) e migração das fotos/documentos para S3.
- Trocar `synchronize` por migrations antes de produção; guardar o JWT em cookie httpOnly.
- Layout responsivo (RNF002): as telas foram feitas para desktop; adicionar breakpoints `md:`/`sm:` do Tailwind depois.

### Busca de endereços no catálogo
O mapa usa Leaflet com mapas do OpenStreetMap. A busca de bairros e ruas consulta o serviço Nominatim somente quando o usuário envia a pesquisa (sem autocomplete), limita os resultados ao município de Quixadá, mantém cache local por seis horas e respeita o intervalo de uma requisição por segundo. Os termos pesquisados são enviados ao serviço de geocodificação. Para trocar por um serviço compatível, configure `GEOCODER_URL` no `backend/.env`.

O catálogo também permite escolher FECLESC / UECE ou UFC - Campus Quixadá como referência e filtrar imóveis por faixas de distância em linha reta: até 1 km, mais de 1 até 3 km, mais de 3 até 5 km ou acima de 5 km. As coordenadas de referência usam os pontos dos campi no OpenStreetMap; esse filtro pode ser combinado com a busca por bairro ou rua.

Veja `docs/GITHUB.md` para configurar o repositório e o fluxo de trabalho da equipe.

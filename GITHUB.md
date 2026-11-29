# Tutorial: configurando o GitHub do NewHouse Quixadá

Guia para a equipe (Alice, João Victor, Antonio Savio, Ana Letícia).

## 1. Pré-requisitos
- Conta no [GitHub](https://github.com) (cada integrante).
- Git instalado: https://git-scm.com/downloads — confira com `git --version`.
- Node.js 20+ e Docker Desktop (para o banco).
- (Opcional) GitHub CLI: https://cli.github.com

## 2. Configurar o Git na sua máquina (uma vez)
```bash
git config --global user.name  "Seu Nome"
git config --global user.email "email-da-sua-conta-github@exemplo.com"
git config --global init.defaultBranch main
```

## 3. Autenticação (escolha uma)
**A) SSH (recomendado)**
```bash
ssh-keygen -t ed25519 -C "email-da-sua-conta-github@exemplo.com"
cat ~/.ssh/id_ed25519.pub        # copie o conteúdo
```
GitHub → Settings → SSH and GPG keys → New SSH key → cole. Teste: `ssh -T git@github.com`.

**B) HTTPS + Personal Access Token**
GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → permissão *Contents: Read and write*. Use o token como senha no `git push`.

## 4. Criar o repositório (quem for o "dono", ex.: Alice)
1. GitHub → **New repository** → nome `newhouse-quixada` → *Private* (ou Public) → **não** marque README/.gitignore (o projeto já tem).
2. No terminal, dentro da pasta do projeto:
```bash
git init
git add .
git commit -m "chore: estrutura inicial do projeto"
git branch -M main
git remote add origin git@github.com:SEU-USUARIO/newhouse-quixada.git   # ou URL https
git push -u origin main
git checkout -b develop && git push -u origin develop
```

## 5. Adicionar a equipe
Repositório → **Settings → Collaborators → Add people** (ou use uma *Organization* "newhouse-quixada" e crie um *Team*). Dê permissão **Write**.

Cada colega clona:
```bash
git clone git@github.com:SEU-USUARIO/newhouse-quixada.git
cd newhouse-quixada
git checkout develop
```

## 6. Fluxo de branches (GitHub Flow simplificado)
- `main`: sempre estável (entregas / demonstrações).
- `develop`: integração do dia a dia.
- `feature/<área>-<descrição>`: uma branch por tarefa. Ex.: `feature/busca-raio-campus`, `feature/admin-denuncias`.

```bash
git checkout develop && git pull
git checkout -b feature/busca-raio-campus
# ...edite...
git add .
git commit -m "feat(busca): filtro por raio de 1/3/5 km (RF011)"
git push -u origin feature/busca-raio-campus
```
Depois abra um **Pull Request** para `develop` (botão "Compare & pull request"), peça revisão de outro integrante e faça o merge (**Squash and merge**). Apague a branch após o merge.

Atualizar sua branch com mudanças dos colegas:
```bash
git checkout develop && git pull
git checkout feature/minha-tarefa
git merge develop          # resolva conflitos, se houver, e faça commit
```

## 7. Padrão de commits (Conventional Commits)
`feat:` nova funcionalidade · `fix:` correção · `docs:` documentação · `refactor:` · `test:` · `chore:`
Cite o requisito quando houver: `feat(visitas): agendamento presencial/virtual (RF015)`.

## 8. Proteger as branches
Settings → **Branches → Add branch ruleset** (ou *Branch protection rule*) para `main` e `develop`:
- ✅ Require a pull request before merging (1 aprovação)
- ✅ Require status checks to pass → selecione `backend` e `frontend` (CI)
- ✅ Block force pushes

## 9. Issues e Projects (organização)
- Crie uma **Issue por requisito** (ex.: "RF011 – Filtro por proximidade do campus") com os critérios de aceite BDD no corpo.
- Labels sugeridas: `essencial`, `importante`, `desejável`, `frontend`, `backend`, `bug`.
- **Projects → New project → Board** com colunas *Backlog · Em andamento · Em revisão · Concluído*.
- No PR escreva `Closes #12` para fechar a issue automaticamente.

## 10. Segredos e CI/CD
- **Nunca** faça commit de `.env` (já está no `.gitignore`). Compartilhe apenas `.env.example`.
- Variáveis para deploy: Settings → **Secrets and variables → Actions → New repository secret** (`JWT_SECRET`, `DB_PASS`...).
- O workflow `.github/workflows/ci.yml` roda o build de backend e frontend a cada PR.
- Importante: rode `npm install` em `backend/` e `frontend/` e **commite os `package-lock.json`** (o CI usa `npm ci`).

## 11. Comandos do dia a dia
| Ação | Comando |
|---|---|
| Ver estado | `git status` |
| Ver histórico | `git log --oneline --graph` |
| Desfazer alteração não commitada | `git restore arquivo` |
| Guardar trabalho temporário | `git stash` / `git stash pop` |
| Trazer mudanças | `git pull` |

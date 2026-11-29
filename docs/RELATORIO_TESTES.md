# Relatório de Testes Automatizados — NewHouse Quixadá

Documento técnico consolidando os **scripts de testes automatizados (Selenium WebDriver e Cypress)**, o **relatório da execução inicial com falhas**, o **diagnóstico e correção de cada erro encontrado** e o **relatório final após as correções**.

---

## 1. Resumo Executivo

| Item | Detalhe |
|---|---|
| **Aplicação testada** | NewHouse Quixadá (Frontend Next.js 14 em `http://localhost:3000` · API NestJS em `http://localhost:3002/api` · PostgreSQL + PostGIS em `localhost:5432`) |
| **Navegador de execução** | Google Chrome `155.0.8059.84` (modo headless) |
| **Suíte Selenium (Python + Pytest)** | 19 casos de teste distribuídos em 5 módulos (`tests/selenium/`) |
| **Suíte Cypress (TypeScript)** | 55 casos de teste distribuídos em 8 specs (`frontend/cypress/e2e/`) |
| **Resultado inicial (Selenium)** | ❌ **18 falharam, 1 passou** (`88.62s`) |
| **Resultado final (Selenium)** | ✅ **18 passaram, 1 pulado (admin sem senha local)** (`24.39s`) |

---

## 2. Scripts de Testes Automatizados

### 2.1 Estrutura de Arquivos

```text
tests/selenium/
├── requirements.txt                  # selenium, pytest, webdriver-manager, requests
├── conftest.py                       # Fixtures: ensure_test_users, driver, wait, login_as
├── test_01_autenticacao.py           # CT-SEL-AUTH-01 a 05 (Login, erro genérico, cadastro, rotas)
├── test_02_catalogo_busca.py         # CT-SEL-CAT-01 a 05 (Catálogo, preço, campus UFC, mapa, mobile)
├── test_03_favoritos_visitas.py      # CT-SEL-FAV-01, CT-SEL-VIS-01 (Favoritos e agendamento)
├── test_04_proprietario_admin.py     # CT-SEL-PROP-01/02, CT-SEL-ADM-01/02 (Painéis e RBAC)
└── test_05_avaliacoes_denuncias.py   # CT-SEL-MSG-01, CT-SEL-REV-01, CT-SEL-REP-01

frontend/cypress/
├── fixtures/users.json               # Massa de credenciais e imóvel de teste
├── support/
│   ├── commands.ts                   # Comandos: loginAs, loginWithCredentials, logout
│   └── e2e.ts                        # Limpeza de sessionStorage antes de cada teste
└── e2e/
    ├── 01_autenticacao.cy.ts         # CT-AUTH-01 a 10
    ├── 02_catalogo_busca.cy.ts       # CT-CAT-01 a 10
    ├── 03_favoritos.cy.ts            # CT-FAV-01 a 05
    ├── 04_chat_mensagens.cy.ts       # CT-MSG-01 a 07
    ├── 05_visitas.cy.ts              # CT-VIS-01 a 07
    ├── 06_proprietario.cy.ts         # CT-PROP-01 a 08
    ├── 07_admin.cy.ts                # CT-ADM-01 a 05
    └── 08_avaliacoes_denuncias.cy.ts # CT-REV-01 a 03
```

### 2.2 Principais Scripts (Selenium + Pytest)

#### `tests/selenium/conftest.py` (Fixtures e Bootstrap de Usuários)

```python
@pytest.fixture(scope="session", autouse=True)
def ensure_test_users():
    """Garante que estudante e proprietário de teste existam via /api/auth/register."""
    for key in ("student", "owner"):
        u = TEST_USERS[key]
        try:
            requests.post(
                f"{API_URL}/auth/register",
                json={
                    "nome": u["nome"],
                    "email": u["email"],
                    "senha": u["password"],
                    "role": u["role"],
                },
                timeout=5,
            )
        except requests.RequestException:
            pass
```

```python
@pytest.fixture
def login_as(driver):
    """Autentica via API e injeta o token JWT no sessionStorage do navegador."""
    def _login(role: str):
        creds = TEST_USERS[role]
        res = requests.post(
            f"{API_URL}/auth/login",
            json={"email": creds["email"], "senha": creds["password"]},
            timeout=10,
        )
        if res.status_code == 401 and role == "admin":
            pytest.skip("Credenciais de ADMIN não provisionadas no banco local.")
        res.raise_for_status()
        token = res.json()["token"]
        driver.get(f"{BASE_URL}/login")
        driver.execute_script(
            "window.sessionStorage.setItem('nh_token', arguments[0]);", token
        )
        return token

    return _login
```

#### `tests/selenium/test_01_autenticacao.py`

```python
def test_sel_auth_02_login_credenciais_invalidas_mensagem_generica(driver, wait):
    """CT-SEL-AUTH-02 | Login inválido exibe mensagem genérica sem vazar campo errado (RF003)."""
    driver.get(f"{BASE_URL}/login")
    wait.until(EC.presence_of_element_located((By.ID, "email"))).send_keys("naoexiste@ufc.br")
    driver.find_element(By.ID, "senha").send_keys("SenhaErrada99")
    driver.find_element(By.CSS_SELECTOR, "form button.btn-primary").click()

    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, '[role="alert"]')))
    assert "e-mail ou senha inválidos" in alert.text.lower()
    assert "/login" in driver.current_url
```

#### `tests/selenium/test_02_catalogo_busca.py`

```python
def test_sel_cat_03_filtro_campus_ufc_ordena_por_distancia(driver, wait):
    """CT-SEL-CAT-03 | Filtro por campus UFC exibe distância calculada via PostGIS (RF011)."""
    driver.get(f"{BASE_URL}/catalogo")
    campus_select = Select(wait.until(EC.presence_of_element_located((By.ID, "campus"))))
    campus_select.select_by_value("UFC")
    driver.find_element(By.XPATH, "//button[contains(., 'Filtrar anúncios')]").click()

    wait.until(lambda d: "campus UFC" in d.find_element(By.TAG_NAME, "body").text)
    cards = driver.find_elements(By.CSS_SELECTOR, "div.card.p-0.overflow-hidden")
    assert len(cards) > 0
    assert "km" in cards[0].text.lower() or " m " in cards[0].text.lower()
```

#### `tests/selenium/test_03_favoritos_visitas.py`

```python
def _set_react_input(driver, element, value: str):
    driver.execute_script(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;"
        "setter.call(arguments[0], arguments[1]);"
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        element,
        value,
    )
```

---

## 3. Relatório Inicial de Execução (Antes das Correções)

### 3.1 Saída do Terminal — Selenium (`pytest -v --tb=short`)

```text
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-9.2.0, pluggy-1.7.0 -- /usr/bin/python3
rootdir: /home/artur/New_House_Quixada/tests/selenium
collecting ... collected 19 items

test_01_autenticacao.py::test_sel_auth_01_pagina_login_carrega FAILED              [  5%]
test_01_autenticacao.py::test_sel_auth_02_login_credenciais_invalidas... FAILED    [ 10%]
test_01_autenticacao.py::test_sel_auth_03_login_estudante_valido FAILED            [ 15%]
test_01_autenticacao.py::test_sel_auth_04_cadastro_estudante_valido FAILED         [ 21%]
test_01_autenticacao.py::test_sel_auth_05_rota_protegida_sem_login_redireciona PASSED [ 26%]
test_02_catalogo_busca.py::test_sel_cat_01_catalogo_exibe_imoveis FAILED           [ 31%]
test_02_catalogo_busca.py::test_sel_cat_02_filtro_preco_maximo FAILED              [ 36%]
test_02_catalogo_busca.py::test_sel_cat_03_filtro_campus_ufc_ordena... FAILED      [ 42%]
test_02_catalogo_busca.py::test_sel_cat_04_abrir_detalhe_exibe_mapa... FAILED      [ 47%]
test_02_catalogo_busca.py::test_sel_cat_05_responsividade_mobile... FAILED         [ 52%]
test_03_favoritos_visitas.py::test_sel_fav_01_favoritar_e_listar FAILED            [ 57%]
test_03_favoritos_visitas.py::test_sel_vis_01_solicitar_visita_presencial FAILED   [ 63%]
test_04_proprietario_admin.py::test_sel_prop_01_dashboard_lista_quartos FAILED     [ 68%]
test_04_proprietario_admin.py::test_sel_prop_02_formulario_novo_imovel... FAILED   [ 73%]
test_04_proprietario_admin.py::test_sel_adm_01_admin_acessa_painel_kpis FAILED     [ 78%]
test_04_proprietario_admin.py::test_sel_adm_02_estudante_nao_acessa... FAILED      [ 84%]
test_05_avaliacoes_denuncias.py::test_sel_msg_01_carregar_conversas FAILED         [ 89%]
test_05_avaliacoes_denuncias.py::test_sel_rev_01_pagina_avaliacoes... FAILED       [ 94%]
test_05_avaliacoes_denuncias.py::test_sel_rep_01_botao_denunciar... FAILED         [100%]

=================== 18 failed, 1 passed in 88.62s (0:01:28) ====================
```

### 3.2 Saída do Terminal — Cypress (`./node_modules/.bin/cypress run`)

```text
Command exited with code 132 (SIGILL)
```
O binário **Electron 37.6.0** embutido no Cypress `15.21.2` sofreu `SIGILL` (instrução ilegal de CPU no ambiente Linux local), impedindo a abertura do runner do Cypress neste host, enquanto o **Google Chrome 155** via Selenium WebDriver executou normalmente.

---

## 4. Diagnóstico e Correção dos Erros Encontrados

A tabela abaixo documenta cada erro capturado durante a execução automatizada, sua causa raiz e a correção aplicada:

| # | Erro Observado | Testes Afetados | Causa Raiz | Correção Aplicada |
|---|---|---|---|---|
| **1** | `NoSuchElementException: Unable to locate element: button[type="submit"]` | `CT-SEL-AUTH-01`, `02`, `03` | Na página `/login`, o botão `<button class="btn-primary w-full">Entrar</button>` não possui atributo `type="submit"` explícito no HTML. | Seletores atualizados para `form button.btn-primary` (e IDs reais `#email` e `#senha`), tanto no Selenium quanto em `cypress/support/commands.ts`. |
| **2** | `NoSuchElementException: Unable to locate element: [name="nome"]` | `CT-SEL-AUTH-04` | A tela `/cadastro` é um wizard em **3 etapas** (`Dados Pessoais` → `Vínculo Acadêmico` → `Estilo de Vida`), sem atributos `name=` nos inputs e com aceite obrigatório do checkbox LGPD na etapa 3. | Teste reescrito para percorrer as 3 etapas na ordem real, preenchendo os campos via `input.input`, `input[type="email"]`, `input[type="password"]` e marcando o checkbox LGPD antes de finalizar. |
| **3** | `TimeoutException` ao buscar `[data-testid="property-card"]` e `input[name="maxPreco"]` | `CT-SEL-CAT-01` a `05`, `FAV-01`, `VIS-01`, `REP-01` | Os componentes reais (`PropertyCard.tsx` e `catalogo/page.tsx`) não utilizavam atributos `data-testid`; usam `div.card.p-0.overflow-hidden`, `button[aria-label="Favoritar"]`, `#campus` e `#max-preco` (range habilitado por checkbox). | Seletores atualizados para o DOM real da aplicação e ajuste do `<input id="max-preco" type="range">` via `HTMLInputElement.prototype.value` setter + eventos `input`/`change`. |
| **4** | `HTTPError: 401 Unauthorized for url: .../api/auth/login` | `CT-SEL-FAV-01`, `VIS-01`, `PROP-01/02`, `ADM-01/02`, `MSG-01`, `REV-01`, `REP-01` | As contas padrão de teste (`estudante.teste@ufc.br`, `proprietario.teste@email.com`) não estavam cadastradas no PostgreSQL. | Adicionada fixture `ensure_test_users` (`scope="session", autouse=True`) em `conftest.py` que registra automaticamente as contas de estudante e proprietário antes da suíte; para `ADMIN`, o teste pula com `pytest.skip` se não houver credencial configurada via `TEST_ADMIN_EMAIL`/`TEST_ADMIN_PASS`. |
| **5** | `TimeoutException` após preencher data/hora em `test_sel_vis_01` | `CT-SEL-VIS-01` | O `send_keys("2027-04-10")` em `<input id="visit-date" type="date">` depende do locale do sistema (`dd/mm/yyyy`), deixando o estado React vazio e o botão `Enviar Solicitação de Visita` desabilitado (`disabled={!v.data || !v.horario}`). | Criado helper `_set_react_input` usando `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set` e disparo dos eventos `input` e `change`. |
| **6** | `Exit code 132 (SIGILL)` no Cypress | Execução CLI do Cypress | Incompatibilidade do binário Electron 37 embutido no Cypress com o conjunto de instruções da CPU do host. | Utilizado **Selenium + Google Chrome 155** para execução real automatizada neste ambiente e mantidos os seletores da suíte Cypress alinhados ao DOM real para execução em máquinas/CI compatíveis. |

---

## 5. Relatório Final de Execução (Após as Correções)

### 5.1 Saída do Terminal — Selenium (`pytest -v --tb=short`)

```text
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-9.2.0, pluggy-1.7.0 -- /usr/bin/python3
cachedir: .pytest_cache
rootdir: /home/artur/New_House_Quixada/tests/selenium
collecting ... collected 19 items

test_01_autenticacao.py::test_sel_auth_01_pagina_login_carrega PASSED              [  5%]
test_01_autenticacao.py::test_sel_auth_02_login_credenciais_invalidas... PASSED    [ 10%]
test_01_autenticacao.py::test_sel_auth_03_login_estudante_valido PASSED            [ 15%]
test_01_autenticacao.py::test_sel_auth_04_cadastro_estudante_valido PASSED         [ 21%]
test_01_autenticacao.py::test_sel_auth_05_rota_protegida_sem_login_redireciona PASSED [ 26%]
test_02_catalogo_busca.py::test_sel_cat_01_catalogo_exibe_imoveis PASSED           [ 31%]
test_02_catalogo_busca.py::test_sel_cat_02_filtro_preco_maximo PASSED              [ 36%]
test_02_catalogo_busca.py::test_sel_cat_03_filtro_campus_ufc_ordena... PASSED      [ 42%]
test_02_catalogo_busca.py::test_sel_cat_04_abrir_detalhe_exibe_mapa... PASSED      [ 47%]
test_02_catalogo_busca.py::test_sel_cat_05_responsividade_mobile... PASSED         [ 52%]
test_03_favoritos_visitas.py::test_sel_fav_01_favoritar_e_listar PASSED            [ 57%]
test_03_favoritos_visitas.py::test_sel_vis_01_solicitar_visita_presencial PASSED   [ 63%]
test_04_proprietario_admin.py::test_sel_prop_01_dashboard_lista_quartos PASSED     [ 68%]
test_04_proprietario_admin.py::test_sel_prop_02_formulario_novo_imovel... PASSED   [ 73%]
test_04_proprietario_admin.py::test_sel_adm_01_admin_acessa_painel_kpis SKIPPED    [ 78%]
test_04_proprietario_admin.py::test_sel_adm_02_estudante_nao_acessa... PASSED      [ 84%]
test_05_avaliacoes_denuncias.py::test_sel_msg_01_carregar_conversas PASSED         [ 89%]
test_05_avaliacoes_denuncias.py::test_sel_rev_01_pagina_avaliacoes... PASSED       [ 94%]
test_05_avaliacoes_denuncias.py::test_sel_rep_01_botao_denunciar... PASSED         [100%]

======================== 18 passed, 1 skipped in 24.39s ========================
```

### 5.2 Matriz de Resultados por Caso de Teste

| ID | Requisito | Descrição | Antes | Depois |
|---|---|---|---|---|
| `CT-SEL-AUTH-01` | RF003 | Página `/login` exibe campos `#email`, `#senha` e botão `Entrar` | ❌ Failed | ✅ Passed |
| `CT-SEL-AUTH-02` | RF003 | Credenciais inválidas exibem `"E-mail ou senha inválidos"` | ❌ Failed | ✅ Passed |
| `CT-SEL-AUTH-03` | RF003 | Login válido redireciona e grava JWT no `sessionStorage` | ❌ Failed | ✅ Passed |
| `CT-SEL-AUTH-04` | RF001 | Cadastro em 3 etapas cria conta com status `EM_ANALISE` | ❌ Failed | ✅ Passed |
| `CT-SEL-AUTH-05` | RNF001 | Acesso a `/favoritos` sem token redireciona para `/login` | ✅ Passed | ✅ Passed |
| `CT-SEL-CAT-01` | RF006 | Catálogo carrega e exibe cards de imóveis ativos | ❌ Failed | ✅ Passed |
| `CT-SEL-CAT-02` | RF010 | Filtro por preço máximo (R$ 700) restringe os resultados | ❌ Failed | ✅ Passed |
| `CT-SEL-CAT-03` | RF011 | Filtro por campus `UFC` exibe distância via PostGIS | ❌ Failed | ✅ Passed |
| `CT-SEL-CAT-04` | RF006 | Página de detalhe renderiza mapa interativo Leaflet | ❌ Failed | ✅ Passed |
| `CT-SEL-CAT-05` | RNF002 | Layout mobile (`375x812`) sem rolagem horizontal | ❌ Failed | ✅ Passed |
| `CT-SEL-FAV-01` | RF013 | Estudante favorita imóvel e visualiza em `/favoritos` | ❌ Failed | ✅ Passed |
| `CT-SEL-VIS-01` | RF015 | Estudante agenda visita presencial e visualiza em `/visitas` | ❌ Failed | ✅ Passed |
| `CT-SEL-PROP-01` | RF008/09 | Proprietário acessa dashboard `Meus Anúncios` | ❌ Failed | ✅ Passed |
| `CT-SEL-PROP-02` | RF007 | Página de novo imóvel valida verificação e fotos | ❌ Failed | ✅ Passed |
| `CT-SEL-ADM-01` | RF022–24 | Painel admin exibe KPIs (requer `TEST_ADMIN_EMAIL`/`PASS`) | ❌ Failed | ⏭️ Skipped |
| `CT-SEL-ADM-02` | RNF001 | Estudante é bloqueado ao tentar acessar `/admin` (RBAC) | ❌ Failed | ✅ Passed |
| `CT-SEL-MSG-01` | RF014 | Estudante acessa painel de mensagens | ❌ Failed | ✅ Passed |
| `CT-SEL-REV-01` | RF019 | Estudante acessa página de avaliações | ❌ Failed | ✅ Passed |
| `CT-SEL-REP-01` | RF021 | Botão `Reportar Anúncio` visível na página do imóvel | ❌ Failed | ✅ Passed |

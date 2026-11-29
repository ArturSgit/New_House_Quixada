"""
tests/selenium/test_04_proprietario_admin.py
--------------------------------------------
Testes automatizados dos painéis do Proprietário (RF006–RF009) e Administrador (RF022–RF024).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL


def test_sel_prop_01_dashboard_lista_quartos(driver, wait, login_as):
    """CT-SEL-PROP-01 | Proprietário autenticado visualiza seus quartos em /proprietario."""
    login_as("owner")
    driver.get(f"{BASE_URL}/proprietario")
    rows = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, '[data-testid="room-row"]'))
    )
    assert len(rows) > 0


def test_sel_prop_02_formulario_novo_imovel_exige_fotos(driver, wait, login_as):
    """CT-SEL-PROP-02 | Submeter imóvel sem fotos obrigatórias bloqueia envio (RF007)."""
    login_as("owner")
    driver.get(f"{BASE_URL}/proprietario/novo")

    titulo = wait.until(EC.presence_of_element_located((By.NAME, "titulo")))
    titulo.send_keys("Casa Teste Selenium")
    driver.find_element(By.NAME, "endereco").send_keys("Rua Rui Barbosa")
    driver.find_element(By.NAME, "numero").send_keys("100")
    driver.find_element(By.NAME, "bairro").send_keys("Centro")
    driver.find_element(By.NAME, "cep").send_keys("63900-000")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    body = driver.find_element(By.TAG_NAME, "body").text.lower()
    assert "foto" in body or "imagem" in body or "obrigatório" in body


def test_sel_adm_01_admin_acessa_painel_kpis(driver, wait, login_as):
    """CT-SEL-ADM-01 | Administrador visualiza KPIs e filas de moderação em /admin."""
    login_as("admin")
    driver.get(f"{BASE_URL}/admin")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "anúncios" in body or "anuncios" in body
    assert "denúncias" in body or "denuncias" in body


def test_sel_adm_02_estudante_nao_acessa_painel_admin(driver, wait, login_as):
    """CT-SEL-ADM-02 | Estudante não tem acesso ao painel administrativo (RBAC)."""
    login_as("student")
    driver.get(f"{BASE_URL}/admin")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "/admin" not in driver.current_url or "negado" in body or "autorizado" in body

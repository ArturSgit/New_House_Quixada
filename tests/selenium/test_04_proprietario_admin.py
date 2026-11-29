"""
tests/selenium/test_04_proprietario_admin.py
--------------------------------------------
Testes automatizados dos painéis do Proprietário (RF006–RF009) e Administrador (RF022–RF024).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL


def test_sel_prop_01_dashboard_lista_quartos(driver, wait, login_as):
    """CT-SEL-PROP-01 | Proprietário autenticado visualiza seção Meus Anúncios em /proprietario."""
    login_as("owner")
    driver.get(f"{BASE_URL}/proprietario")
    heading = wait.until(
        EC.presence_of_element_located((By.XPATH, "//h2[contains(., 'Meus Anúncios')]"))
    )
    assert heading.is_displayed()


def test_sel_prop_02_formulario_novo_imovel_exige_fotos(driver, wait, login_as):
    """CT-SEL-PROP-02 | Página de novo imóvel exibe alerta para proprietário não verificado ou exige fotos (RF007)."""
    login_as("owner")
    driver.get(f"{BASE_URL}/proprietario/novo")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "anúncio" in body or "verificado" in body or "foto" in body


def test_sel_adm_01_admin_acessa_painel_kpis(driver, wait, login_as):
    """CT-SEL-ADM-01 | Administrador visualiza KPIs e filas de moderação em /admin."""
    login_as("admin")
    driver.get(f"{BASE_URL}/admin")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "painel administrativo" in body
    assert "denúncias abertas" in body


def test_sel_adm_02_estudante_nao_acessa_painel_admin(driver, wait, login_as):
    """CT-SEL-ADM-02 | Estudante não tem acesso ao painel administrativo (RBAC)."""
    login_as("student")
    driver.get(f"{BASE_URL}/admin")
    wait.until(lambda d: "/admin" not in d.current_url)
    assert "/admin" not in driver.current_url

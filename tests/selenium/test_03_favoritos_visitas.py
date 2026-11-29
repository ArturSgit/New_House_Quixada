"""
tests/selenium/test_03_favoritos_visitas.py
-------------------------------------------
Testes automatizados de Favoritos (RF013) e Agendamento de Visitas (RF015).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select
from conftest import BASE_URL


def test_sel_fav_01_favoritar_e_listar(driver, wait, login_as):
    """CT-SEL-FAV-01 | Estudante favorita um imóvel no catálogo e visualiza em /favoritos."""
    login_as("student")
    driver.get(f"{BASE_URL}/catalogo")

    fav_btn = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, '[data-testid="btn-favorite"]'))
    )
    fav_btn.click()

    driver.get(f"{BASE_URL}/favoritos")
    cards = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, '[data-testid="property-card"]'))
    )
    assert len(cards) >= 1


def test_sel_vis_01_solicitar_visita_presencial(driver, wait, login_as):
    """CT-SEL-VIS-01 | Estudante agenda visita presencial a partir do detalhe do imóvel."""
    login_as("student")
    driver.get(f"{BASE_URL}/catalogo")

    first_card = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, '[data-testid="property-card"]'))
    )
    first_card.click()
    wait.until(EC.url_contains("/imoveis/"))

    schedule_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Agendar') or contains(., 'Visita')]"))
    )
    schedule_btn.click()

    Select(wait.until(EC.presence_of_element_located((By.NAME, "tipo")))).select_by_value("PRESENCIAL")
    driver.find_element(By.NAME, "data").send_keys("2027-04-10")
    driver.find_element(By.NAME, "horario").send_keys("15:00")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    driver.get(f"{BASE_URL}/visitas")
    visits = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, '[data-testid="visit-item"]'))
    )
    assert len(visits) >= 1

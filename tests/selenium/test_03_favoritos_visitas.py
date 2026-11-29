"""
tests/selenium/test_03_favoritos_visitas.py
-------------------------------------------
Testes automatizados de Favoritos (RF013) e Agendamento de Visitas (RF015).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL


CARD_SELECTOR = "div.card.p-0.overflow-hidden"


def _set_react_input(driver, element, value: str):
    driver.execute_script(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;"
        "setter.call(arguments[0], arguments[1]);"
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        element,
        value,
    )


def test_sel_fav_01_favoritar_e_listar(driver, wait, login_as):
    """CT-SEL-FAV-01 | Estudante favorita um imóvel no catálogo e visualiza em /favoritos."""
    login_as("student")
    driver.get(f"{BASE_URL}/catalogo")

    fav_btn = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[aria-label="Favoritar"]'))
    )
    if fav_btn.text.strip() == "♡":
        fav_btn.click()

    driver.get(f"{BASE_URL}/favoritos")
    cards = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, CARD_SELECTOR)))
    assert len(cards) >= 1


def test_sel_vis_01_solicitar_visita_presencial(driver, wait, login_as):
    """CT-SEL-VIS-01 | Estudante agenda visita presencial a partir do detalhe do imóvel."""
    login_as("student")
    driver.get(f"{BASE_URL}/catalogo")

    first_link = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, f"{CARD_SELECTOR} a"))
    )
    first_link.click()
    wait.until(EC.url_contains("/imoveis/"))

    schedule_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Agendar Visita')]"))
    )
    schedule_btn.click()

    date_input = wait.until(EC.presence_of_element_located((By.ID, "visit-date")))
    time_input = driver.find_element(By.ID, "visit-time")
    _set_react_input(driver, date_input, "2027-04-10")
    _set_react_input(driver, time_input, "15:00")

    submit_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Enviar Solicitação de Visita')]"))
    )
    submit_btn.click()

    wait.until(
        lambda d: "solicitação de visita enviada" in d.find_element(By.TAG_NAME, "body").text.lower()
    )

    driver.get(f"{BASE_URL}/visitas")
    visits = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, "main article")))
    assert len(visits) >= 1

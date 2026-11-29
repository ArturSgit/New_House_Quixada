"""
tests/selenium/test_02_catalogo_busca.py
----------------------------------------
Testes automatizados do Catálogo Público e Filtros Geoespaciais (RF010, RF011, RF012).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select
from conftest import BASE_URL


CARD_SELECTOR = "div.card.p-0.overflow-hidden"


def test_sel_cat_01_catalogo_exibe_imoveis(driver, wait):
    """CT-SEL-CAT-01 | Catálogo carrega e renderiza cards de imóveis ativos."""
    driver.get(f"{BASE_URL}/catalogo")
    cards = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, CARD_SELECTOR)))
    assert len(cards) > 0


def test_sel_cat_02_filtro_preco_maximo(driver, wait):
    """CT-SEL-CAT-02 | Filtro por preço máximo restringe os valores exibidos (RF010)."""
    driver.get(f"{BASE_URL}/catalogo")
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, CARD_SELECTOR)))

    checkbox = driver.find_element(By.XPATH, "//label[contains(., 'Filtrar por valor máximo')]//input[@type='checkbox']")
    if not checkbox.is_selected():
        checkbox.click()

    range_input = driver.find_element(By.ID, "max-preco")
    driver.execute_script(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;"
        "setter.call(arguments[0], '700');"
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        range_input,
    )
    driver.find_element(By.XPATH, "//button[contains(., 'Filtrar anúncios')]").click()

    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, CARD_SELECTOR)))
    prices = driver.find_elements(By.CSS_SELECTOR, f"{CARD_SELECTOR} .text-lg.font-bold")
    for el in prices:
        numeric = float(el.text.replace("R$", "").replace("/mês", "").replace(".", "").replace(",", ".").strip())
        assert numeric <= 700.0


def test_sel_cat_03_filtro_campus_ufc_ordena_por_distancia(driver, wait):
    """CT-SEL-CAT-03 | Filtro por campus UFC exibe distância calculada via PostGIS (RF011)."""
    driver.get(f"{BASE_URL}/catalogo")
    campus_select = Select(wait.until(EC.presence_of_element_located((By.ID, "campus"))))
    campus_select.select_by_value("UFC")
    driver.find_element(By.XPATH, "//button[contains(., 'Filtrar anúncios')]").click()

    wait.until(
        lambda d: "campus UFC" in d.find_element(By.TAG_NAME, "body").text
    )
    cards = driver.find_elements(By.CSS_SELECTOR, CARD_SELECTOR)
    assert len(cards) > 0
    assert "km" in cards[0].text.lower() or " m " in cards[0].text.lower()


def test_sel_cat_04_abrir_detalhe_exibe_mapa_leaflet(driver, wait):
    """CT-SEL-CAT-04 | Clicar em um imóvel abre a página de detalhe com mapa Leaflet."""
    driver.get(f"{BASE_URL}/catalogo")
    first_link = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, f"{CARD_SELECTOR} a"))
    )
    first_link.click()

    wait.until(EC.url_contains("/imoveis/"))
    leaflet_map = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".leaflet-container")))
    assert leaflet_map.is_displayed()


def test_sel_cat_05_responsividade_mobile_sem_scroll_horizontal(driver, wait):
    """CT-SEL-CAT-05 | Tela de login responsiva (<768px) não gera rolagem horizontal (RNF002)."""
    driver.set_window_size(375, 812)
    driver.get(f"{BASE_URL}/login")
    wait.until(EC.presence_of_element_located((By.ID, "email")))
    has_horizontal_overflow = driver.execute_script(
        "return document.documentElement.scrollWidth > window.innerWidth;"
    )
    assert not has_horizontal_overflow

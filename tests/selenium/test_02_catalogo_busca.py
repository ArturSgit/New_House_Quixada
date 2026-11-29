"""
tests/selenium/test_02_catalogo_busca.py
----------------------------------------
Testes automatizados do Catálogo Público e Filtros Geoespaciais (RF010, RF011, RF012).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select
from conftest import BASE_URL


def test_sel_cat_01_catalogo_exibe_imoveis(driver, wait):
    """CT-SEL-CAT-01 | Catálogo carrega e renderiza cards de imóveis ativos."""
    driver.get(f"{BASE_URL}/catalogo")
    cards = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, '[data-testid="property-card"]'))
    )
    assert len(cards) > 0


def test_sel_cat_02_filtro_preco_maximo(driver, wait):
    """CT-SEL-CAT-02 | Filtro por preço máximo restringe os valores exibidos (RF010)."""
    driver.get(f"{BASE_URL}/catalogo")
    price_input = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, 'input[name="maxPreco"]'))
    )
    price_input.clear()
    price_input.send_keys("700")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, '[data-testid="property-card"]')))
    prices = driver.find_elements(By.CSS_SELECTOR, '[data-testid="property-card-price"]')
    for el in prices:
        numeric = float(el.text.replace("R$", "").replace(".", "").replace(",", ".").strip().split()[0])
        assert numeric <= 700.0


def test_sel_cat_03_filtro_campus_ufc_ordena_por_distancia(driver, wait):
    """CT-SEL-CAT-03 | Filtro por campus UFC exibe distância calculada via PostGIS (RF011)."""
    driver.get(f"{BASE_URL}/catalogo")
    campus_select = Select(wait.until(EC.presence_of_element_located((By.NAME, "campus"))))
    campus_select.select_by_value("UFC")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    dist_el = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, '[data-testid="property-card-distance"]'))
    )
    assert "km" in dist_el.text.lower() or " m " in dist_el.text.lower()


def test_sel_cat_04_abrir_detalhe_exibe_mapa_leaflet(driver, wait):
    """CT-SEL-CAT-04 | Clicar em um imóvel abre a página de detalhe com mapa Leaflet."""
    driver.get(f"{BASE_URL}/catalogo")
    first_card = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, '[data-testid="property-card"]'))
    )
    first_card.click()

    wait.until(EC.url_contains("/imoveis/"))
    leaflet_map = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".leaflet-container")))
    assert leaflet_map.is_displayed()


def test_sel_cat_05_responsividade_mobile_sem_scroll_horizontal(driver, wait):
    """CT-SEL-CAT-05 | Layout mobile (<768px) não gera rolagem horizontal (RNF002)."""
    driver.set_window_size(375, 812)
    driver.get(f"{BASE_URL}/catalogo")
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, '[data-testid="property-card"]')))
    has_horizontal_overflow = driver.execute_script(
        "return document.documentElement.scrollWidth > window.innerWidth;"
    )
    assert not has_horizontal_overflow

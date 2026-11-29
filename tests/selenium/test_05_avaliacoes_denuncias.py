"""
tests/selenium/test_05_avaliacoes_denuncias.py
----------------------------------------------
Testes automatizados de Chat (RF014), Avaliações (RF019/RF020) e Denúncias (RF021).
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL


CARD_SELECTOR = "div.card.p-0.overflow-hidden"


def test_sel_msg_01_carregar_conversas(driver, wait, login_as):
    """CT-SEL-MSG-01 | Estudante autenticado acessa painel de mensagens sem erros."""
    login_as("student")
    driver.get(f"{BASE_URL}/mensagens")
    wait.until(lambda d: "mensagens" in d.find_element(By.TAG_NAME, "body").text.lower())
    assert "/mensagens" in driver.current_url


def test_sel_rev_01_pagina_avaliacoes_carrega(driver, wait, login_as):
    """CT-SEL-REV-01 | Página de avaliações carrega moradias e histórico do usuário."""
    login_as("student")
    driver.get(f"{BASE_URL}/avaliacoes")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "avaliações" in body


def test_sel_rep_01_botao_denunciar_presente_no_detalhe(driver, wait, login_as):
    """CT-SEL-REP-01 | Página de detalhe do anúncio exibe botão Reportar Anúncio (RF021)."""
    login_as("student")
    driver.get(f"{BASE_URL}/catalogo")
    first_link = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, f"{CARD_SELECTOR} a"))
    )
    first_link.click()
    wait.until(EC.url_contains("/imoveis/"))

    report_btn = wait.until(
        EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Reportar Anúncio')]"))
    )
    assert report_btn.is_displayed()

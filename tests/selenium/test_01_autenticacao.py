"""
tests/selenium/test_01_autenticacao.py
--------------------------------------
Testes automatizados de Autenticação e Controle de Acesso (RF001, RF002, RF003).
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL, TEST_USERS


def test_sel_auth_01_pagina_login_carrega(driver, wait):
    """CT-SEL-AUTH-01 | Página de login exibe campos de e-mail e senha."""
    driver.get(f"{BASE_URL}/login")
    email_input = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, 'input[type="email"]')))
    pass_input = driver.find_element(By.CSS_SELECTOR, 'input[type="password"]')
    submit_btn = driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]')

    assert email_input.is_displayed()
    assert pass_input.is_displayed()
    assert submit_btn.is_displayed()


def test_sel_auth_02_login_credenciais_invalidas_mensagem_generica(driver, wait):
    """CT-SEL-AUTH-02 | Login inválido exibe mensagem genérica sem vazar campo errado (RF003)."""
    driver.get(f"{BASE_URL}/login")
    driver.find_element(By.CSS_SELECTOR, 'input[type="email"]').send_keys("naoexiste@ufc.br")
    driver.find_element(By.CSS_SELECTOR, 'input[type="password"]').send_keys("SenhaErrada99")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    body_text = wait.until(
        lambda d: "inválidos" in d.find_element(By.TAG_NAME, "body").text.lower()
        and d.find_element(By.TAG_NAME, "body").text
    )
    assert "e-mail ou senha inválidos" in body_text.lower()
    assert "/login" in driver.current_url


def test_sel_auth_03_login_estudante_valido(driver, wait):
    """CT-SEL-AUTH-03 | Login com estudante válido redireciona e grava JWT no sessionStorage."""
    driver.get(f"{BASE_URL}/login")
    driver.find_element(By.CSS_SELECTOR, 'input[type="email"]').send_keys(TEST_USERS["student"]["email"])
    driver.find_element(By.CSS_SELECTOR, 'input[type="password"]').send_keys(TEST_USERS["student"]["password"])
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    wait.until(EC.url_changes(f"{BASE_URL}/login"))
    token = driver.execute_script("return window.sessionStorage.getItem('nh_token');")
    assert token is not None and len(token) > 20


def test_sel_auth_04_cadastro_estudante_valido(driver, wait):
    """CT-SEL-AUTH-04 | Cadastro de novo estudante gera conta com status EM_ANALISE (RF001)."""
    ts = int(time.time())
    driver.get(f"{BASE_URL}/cadastro")
    driver.find_element(By.NAME, "nome").send_keys("Estudante Selenium")
    driver.find_element(By.NAME, "email").send_keys(f"sel.aluno.{ts}@ufc.br")
    driver.find_element(By.NAME, "senha").send_keys("SenhaForte123")
    driver.find_element(By.CSS_SELECTOR, 'button[type="submit"]').click()

    wait.until(lambda d: "/cadastro" not in d.current_url)
    driver.get(f"{BASE_URL}/conta")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "análise" in body or "analise" in body


def test_sel_auth_05_rota_protegida_sem_login_redireciona(driver, wait):
    """CT-SEL-AUTH-05 | Acessar /favoritos sem token redireciona para /login."""
    driver.get(f"{BASE_URL}/favoritos")
    wait.until(EC.url_contains("/login"))
    assert "/login" in driver.current_url

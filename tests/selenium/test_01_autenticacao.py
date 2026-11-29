"""
tests/selenium/test_01_autenticacao.py
--------------------------------------
Testes automatizados de Autenticação e Controle de Acesso (RF001, RF002, RF003).
"""

import time
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from conftest import BASE_URL, TEST_USERS


def test_sel_auth_01_pagina_login_carrega(driver, wait):
    """CT-SEL-AUTH-01 | Página de login exibe campos de e-mail, senha e botão Entrar."""
    driver.get(f"{BASE_URL}/login")
    email_input = wait.until(EC.presence_of_element_located((By.ID, "email")))
    pass_input = driver.find_element(By.ID, "senha")
    submit_btn = driver.find_element(By.CSS_SELECTOR, "form button.btn-primary")

    assert email_input.is_displayed()
    assert pass_input.is_displayed()
    assert submit_btn.is_displayed()
    assert "Entrar" in submit_btn.text


def test_sel_auth_02_login_credenciais_invalidas_mensagem_generica(driver, wait):
    """CT-SEL-AUTH-02 | Login inválido exibe mensagem genérica sem vazar campo errado (RF003)."""
    driver.get(f"{BASE_URL}/login")
    wait.until(EC.presence_of_element_located((By.ID, "email"))).send_keys("naoexiste@ufc.br")
    driver.find_element(By.ID, "senha").send_keys("SenhaErrada99")
    driver.find_element(By.CSS_SELECTOR, "form button.btn-primary").click()

    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, '[role="alert"]')))
    assert "e-mail ou senha inválidos" in alert.text.lower()
    assert "/login" in driver.current_url


def test_sel_auth_03_login_estudante_valido(driver, wait):
    """CT-SEL-AUTH-03 | Login com estudante válido redireciona e grava JWT no sessionStorage."""
    driver.get(f"{BASE_URL}/login")
    wait.until(EC.presence_of_element_located((By.ID, "email"))).send_keys(TEST_USERS["student"]["email"])
    driver.find_element(By.ID, "senha").send_keys(TEST_USERS["student"]["password"])
    driver.find_element(By.CSS_SELECTOR, "form button.btn-primary").click()

    wait.until(EC.url_changes(f"{BASE_URL}/login"))
    token = driver.execute_script("return window.sessionStorage.getItem('nh_token');")
    assert token is not None and len(token) > 20


def test_sel_auth_04_cadastro_estudante_valido(driver, wait):
    """CT-SEL-AUTH-04 | Cadastro em 3 etapas de novo estudante gera conta com status Em Análise (RF001)."""
    ts = int(time.time())
    driver.get(f"{BASE_URL}/cadastro")

    # Etapa 1: Dados Pessoais
    inputs = wait.until(lambda d: d.find_elements(By.CSS_SELECTOR, "input.input"))
    inputs[0].send_keys("Estudante Selenium")
    driver.find_element(By.CSS_SELECTOR, 'input[type="email"]').send_keys(f"sel.aluno.{ts}@ufc.br")
    driver.find_element(By.CSS_SELECTOR, 'input[type="password"]').send_keys("SenhaForte123")
    driver.find_element(By.XPATH, "//button[contains(., 'Avançar') or contains(., 'Próximo') or contains(., 'Continuar')]").click()

    # Etapa 2: Vínculo Acadêmico
    wait.until(EC.presence_of_element_located((By.TAG_NAME, "select")))
    driver.find_element(By.XPATH, "//button[contains(., 'Avançar') or contains(., 'Próximo') or contains(., 'Continuar')]").click()

    # Etapa 3: Estilo de Vida + Aceite LGPD
    checkboxes = wait.until(lambda d: d.find_elements(By.CSS_SELECTOR, 'input[type="checkbox"]'))
    checkboxes[-1].click()
    driver.find_element(By.XPATH, "//button[contains(., 'Concluir') or contains(., 'Finalizar') or contains(., 'Cadastrar')]").click()

    wait.until(lambda d: "/cadastro" not in d.current_url)
    driver.get(f"{BASE_URL}/conta")
    body = wait.until(lambda d: d.find_element(By.TAG_NAME, "body").text.lower())
    assert "análise" in body or "analise" in body


def test_sel_auth_05_rota_protegida_sem_login_redireciona(driver, wait):
    """CT-SEL-AUTH-05 | Acessar /favoritos sem token redireciona para /login."""
    driver.get(f"{BASE_URL}/favoritos")
    wait.until(EC.url_contains("/login"))
    assert "/login" in driver.current_url

"""
tests/selenium/conftest.py
--------------------------
Configuração compartilhada do Selenium WebDriver + Pytest.
Define fixtures de navegador, URLs base e helpers de autenticação.
"""

import os
import pytest
import requests
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager


BASE_URL = os.getenv("E2E_BASE_URL", "http://localhost:3000")
API_URL = os.getenv("E2E_API_URL", "http://localhost:3002/api")

TEST_USERS = {
    "student": {
        "email": os.getenv("TEST_STUDENT_EMAIL", "estudante.teste@ufc.br"),
        "password": os.getenv("TEST_STUDENT_PASS", "Teste1234"),
    },
    "owner": {
        "email": os.getenv("TEST_OWNER_EMAIL", "proprietario.teste@email.com"),
        "password": os.getenv("TEST_OWNER_PASS", "Teste1234"),
    },
    "admin": {
        "email": os.getenv("TEST_ADMIN_EMAIL", "admin@newhouse.com"),
        "password": os.getenv("TEST_ADMIN_PASS", "Admin1234"),
    },
}


@pytest.fixture(scope="function")
def driver():
    """Cria uma instância isolada do Chrome WebDriver para cada teste."""
    options = Options()
    if os.getenv("HEADLESS", "true").lower() == "true":
        options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1280,800")

    service = Service(ChromeDriverManager().install())
    browser = webdriver.Chrome(service=service, options=options)
    browser.implicitly_wait(5)
    yield browser
    browser.quit()


@pytest.fixture
def wait(driver):
    """WebDriverWait padrão de 10 segundos."""
    return WebDriverWait(driver, 10)


@pytest.fixture
def login_as(driver):
    """
    Autentica via API e injeta o token JWT no sessionStorage do navegador.
    Evita repetir o fluxo de login na UI em testes que exigem sessão ativa.
    """
    def _login(role: str):
        creds = TEST_USERS[role]
        res = requests.post(
            f"{API_URL}/auth/login",
            json={"email": creds["email"], "senha": creds["password"]},
            timeout=10,
        )
        res.raise_for_status()
        token = res.json()["token"]
        driver.get(BASE_URL)
        driver.execute_script(
            "window.sessionStorage.setItem('nh_token', arguments[0]);", token
        )
        driver.refresh()
        return token

    return _login

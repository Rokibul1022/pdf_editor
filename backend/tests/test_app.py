import pytest
from app import create_app

@pytest.fixture
def app():
    app = create_app()
    app.config['TESTING'] = True
    yield app

@pytest.fixture
def client(app):
    return app.test_client()

def test_app_creation(app):
    assert app is not None

def test_config(app):
    assert app.config['TESTING'] is True

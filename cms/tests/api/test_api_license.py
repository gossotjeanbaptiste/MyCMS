#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests fonctionnels : MyCMS bloqué sans licence, enregistrement d'une licence"""

import pytest

import api.shutdown
from core.license import License

MARIE = {"username": "Marie", "password": "mariepass", "confirm": "mariepass"}


@pytest.fixture
def blocked(client, services):
    """Client administrateur, sur un poste sans licence"""
    services.license.file.unlink()
    services.license = License(services.config.config_dir)
    return client


def test_licensed_machine_shows_the_interface(client):
    assert b"tab-settings" in client.get("/").data
    data = client.get("/api/license").get_json()
    assert data["valid"] and data["admin"] and data["holder"] == "Exemple SARL"


def test_everything_is_blocked_without_a_license(blocked, app):
    page = blocked.get("/").data
    assert b"license-page" in page and b"tab-settings" not in page
    free = ("/api/auth/", "/api/license", "/api/quit")
    for rule in app.url_map.iter_rules():
        if rule.rule.startswith("/api/") and not rule.rule.startswith(free):
            url = rule.rule.replace("<path:", "<").replace("<", "").replace(">", "")
            method = next(m for m in rule.methods if m not in ("HEAD", "OPTIONS"))
            response = blocked.open(url, method=method, json={})
            assert response.status_code == 403 and "bloqué" in response.get_json()["error"], url


def test_login_comes_before_the_license(blocked, app):
    visitor = app.test_client()
    assert visitor.get("/").headers["Location"] == "/login"
    assert visitor.get("/api/license").status_code == 401


def test_quit_works_when_blocked(blocked, monkeypatch):
    closed = []
    monkeypatch.setattr(api.shutdown, "_close", lambda s, message: closed.append(message))
    assert blocked.post("/api/quit").status_code == 200 and closed


def test_saving_a_license_unblocks(blocked, make_license):
    refused = blocked.post("/api/license", json={"license": "abc"})
    assert refused.status_code == 400 and b"license-page" in blocked.get("/").data
    response = blocked.post("/api/license", json={"license": make_license()})
    assert response.status_code == 200 and response.get_json()["valid"]
    assert b"tab-settings" in blocked.get("/").data and blocked.get("/api/config").status_code == 200


def test_editor_cannot_save_a_license(client, app, make_license):
    client.post("/api/users", json=MARIE)
    marie = app.test_client()
    marie.post("/api/auth/login", json={"username": "marie", "password": "mariepass"})
    assert marie.get("/api/license").get_json()["admin"] is False
    assert marie.post("/api/license", json={"license": make_license()}).status_code == 403

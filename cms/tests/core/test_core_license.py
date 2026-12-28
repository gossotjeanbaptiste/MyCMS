#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests de la licence : signature, poste, date de fin, enregistrement"""

import base64
import json
import re
from datetime import date, timedelta

import pytest

from core import license
from core.license import License

REAL_PUBLIC_KEY = license.PUBLIC_KEY


def in_days(days):
    return (date.today() + timedelta(days=days)).isoformat()


def test_public_key_is_an_ed25519_key():
    assert len(base64.b64decode(REAL_PUBLIC_KEY, validate=True)) == 32


def test_machine_code_is_stable():
    assert re.fullmatch(r"[0-9A-F]{4}(-[0-9A-F]{4}){3}", license.machine_code())
    assert license.machine_code() == license.machine_code()


def test_no_license(tmp_path):
    status = License(tmp_path).status
    assert not status["valid"] and "Aucune licence" in status["error"] and status["code"] == license.machine_code()


@pytest.mark.parametrize("end, days_left", [(None, None), (in_days(0), 0), (in_days(10), 10)])
def test_valid_license_is_kept(tmp_path, make_license, end, days_left):
    # Un logiciel de messagerie peut couper la licence en plusieurs lignes
    text = re.sub("(.{60})", r"\1\r\n", make_license(end=end))
    assert License(tmp_path).install(text) is None
    status = License(tmp_path).status  # Relancement
    assert status["valid"] and status["days_left"] == days_left and status["holder"] == "Exemple SARL"


@pytest.mark.parametrize("fields, message", [
    ({"end": in_days(-1)}, "expiré"), ({"machines": ["0000-0000-0000-0000"]}, "pas couvert")])
def test_refused_license_does_not_replace_the_current_one(tmp_path, make_license, fields, message):
    current = License(tmp_path)
    current.install(make_license())
    assert message in current.install(make_license(**fields))
    assert current.status["valid"] and License(tmp_path).status["valid"]


def test_modified_license_is_refused(tmp_path, make_license):
    payload, signature = make_license(end=in_days(-1)).split(".")
    data = {**json.loads(base64.urlsafe_b64decode(payload)), "end": None}
    forged = base64.urlsafe_b64encode(json.dumps(data).encode()).decode()
    for text in (f"{forged}.{signature}", f"{payload}.", f"{payload}.é", "", "n'importe quoi", "x" * 30_000):
        assert License(tmp_path).install(text)
    assert not (tmp_path / "licence.mycms").exists()


def test_license_from_another_key_is_refused(tmp_path, make_license, monkeypatch):
    text = make_license()
    monkeypatch.setattr(license, "PUBLIC_KEY", REAL_PUBLIC_KEY)
    assert "incorrecte" in License(tmp_path).install(text)


def test_unreadable_machine_is_never_covered(tmp_path, make_license, monkeypatch):
    monkeypatch.setattr(license, "machine_code", lambda: None)
    assert "illisible" in License(tmp_path).install(make_license(machines=[None]))


def test_unreadable_file(tmp_path):
    (tmp_path / "licence.mycms").write_bytes(b"\xff\xfe\x00")
    assert "illisible" in License(tmp_path).status["error"]

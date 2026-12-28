#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Licence - Sans licence valable pour ce poste, MyCMS n'affiche que la page de licence
"""

from flask import Blueprint, jsonify, render_template, request

from api.auth import current_user
from api.services import error, services

bp = Blueprint("license", __name__)

# Utilisables sans licence : se connecter, enregistrer une licence, quitter
FREE_PREFIXES = ("/api/auth/", "/api/license", "/api/quit")


@bp.before_app_request
def require_license():
    """Après la connexion (auth), dont le contrôle passe en premier"""
    s = services()
    if s.license.status["valid"]:
        return None
    if request.path == "/":
        return render_template("license.html", repo_path=s.config.get_repo_path())
    if request.path.startswith("/api/") and not request.path.startswith(FREE_PREFIXES):
        # Pas 401, que l'interface prend pour une session expirée
        return error(f"MyCMS est bloqué : {s.license.status['error']}", 403)
    return None


def license_info():
    s = services()
    return {**s.license.status, "admin": s.auth.is_admin(current_user())}


@bp.get("/api/license")
def get_license():
    return jsonify(license_info())


@bp.post("/api/license")
def save_license():
    s = services()
    if not s.auth.is_admin(current_user()):
        return error("Réservé aux administrateurs", 403)
    text = str((request.get_json(silent=True) or {}).get("license") or "")
    try:
        message = s.license.install(text)
    except OSError as e:
        return error(f"Licence impossible à enregistrer : {e}", 500)
    if message:
        return error(message)
    s.logger.log(f"Licence de « {s.license.status['holder']} » enregistrée par {current_user()}")
    return jsonify({"success": True, "message": "Licence enregistrée", **license_info()})

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pages de l'interface - Page principale et fichiers statiques (JS, CSS)
"""

import secrets

from flask import Blueprint, g, render_template, send_file, send_from_directory

from api.services import services
from version import VERSION

bp = Blueprint("pages", __name__)


@bp.app_context_processor
def csp_nonce():
    """Autorise les petits scripts en ligne des modèles (theme.html, login.html) : <script nonce="{{ csp_nonce }}">"""
    g.csp_nonce = secrets.token_urlsafe(16)
    return {"csp_nonce": g.csp_nonce}


@bp.after_app_request
def content_security_policy(response):
    """Seuls les scripts de MyCMS s'exécutent : seconde barrière si du HTML du site échappait à l'éditeur"""
    nonce = f" 'nonce-{g.csp_nonce}'" if "csp_nonce" in g else ""
    response.headers["Content-Security-Policy"] = (
        f"script-src 'self'{nonce}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
    return response


@bp.get("/")
def index():
    # Version affichée dans Paramètres > À propos
    return render_template("index.html", version=VERSION)


@bp.get("/favicon.ico")
def favicon():
    """Icône de l'onglet du navigateur : celle de l'exécutable"""
    return send_file(services().resources.icon_file, mimetype="image/x-icon")


@bp.get("/static/<path:filename>")
def static_files(filename):
    return send_from_directory(services().resources.static_dir, filename)

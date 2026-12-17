#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Recherche des pages - Détection automatique des fichiers HTML du site
"""

import os
from pathlib import Path

# Dossiers jamais parcourus (en plus des dossiers cachés comme .git)
EXCLUDED_DIRS = {"node_modules", "__pycache__"}


def site_file(repo_path, folder, address):
    """Chemin visé par une adresse écrite dans une page (relative à folder, ou à la racine avec un / au début),
    ou None s'il est hors du site. Contrôlé d'abord sur le texte : sous Windows, « \\\\serveur\\partage » est un
    chemin réseau, et le moindre accès (même resolve) y enverrait les identifiants Windows de l'utilisateur"""
    root = Path(os.path.normpath(repo_path))
    base = root if address.startswith("/") else Path(folder)
    path = Path(os.path.normpath(base / address.lstrip("/")))
    try:
        path.relative_to(root)
        path.resolve().relative_to(root.resolve())  # Lien symbolique qui sort du site
    except (ValueError, OSError):
        return None
    return path


def find_files(repo_path, predicate):
    """Chemins relatifs (format a/b/c) des fichiers du repository qui satisfont predicate(nom)"""
    repo_path = Path(repo_path)
    found = []
    for root, dirs, files in os.walk(repo_path):
        # Élaguer sur place pour que os.walk ne descende pas dans ces dossiers
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in EXCLUDED_DIRS]
        for name in files:
            if predicate(name):
                found.append((Path(root) / name).relative_to(repo_path).as_posix())
    return found


def find_html_pages(repo_path):
    """Toutes les pages HTML du site, index.html de la racine en premier"""
    pages = find_files(repo_path, lambda name: name.lower().endswith((".html", ".htm")))
    return sorted(pages, key=lambda p: (p != "index.html", p.count("/"), p.lower()))

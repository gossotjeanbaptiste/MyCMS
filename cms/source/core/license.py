#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Licence de MyCMS - Un texte signé par l'auteur (Ed25519), valable pour les postes dont il contient le code.
Vérifié hors ligne. Les licences se créent avec un outil privé de l'auteur, hors du dépôt comme la clé privée.
Texte : contenu JSON puis signature, en base64 (urlsafe), séparés par un point.
"""

import base64
import hashlib
import json
from datetime import date

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

PUBLIC_KEY = "ncJv1z1fLmWmml81S2OO2AloL9DEcBO67O2qvbfA5Io="
MAX_LENGTH = 20_000


def machine_code():
    """Code de ce poste : empreinte de l'identifiant de Windows, ou None s'il est illisible"""
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Cryptography", 0,
                            winreg.KEY_READ | winreg.KEY_WOW64_64KEY) as key:
            guid = winreg.QueryValueEx(key, "MachineGuid")[0].strip().lower()
    except (ImportError, OSError):
        return None
    if not guid:
        return None  # Sinon tous les postes sans identifiant auraient le même code
    digest = hashlib.sha256(f"MyCMS:{guid}".encode()).hexdigest().upper()
    return "-".join(digest[i:i + 4] for i in range(0, 16, 4))


def read(text):
    """Contenu d'une licence ; ValueError si elle n'a pas été signée par l'auteur ou a été modifiée"""
    # Les espaces et retours à la ligne ajoutés par un logiciel de messagerie ne comptent pas
    parts = "".join(text.split()).split(".")
    if len(text) > MAX_LENGTH or len(parts) != 2:
        raise ValueError("Ce texte n'est pas une licence MyCMS : copiez-la en entier")
    try:
        payload, signature = (base64.b64decode(part, altchars=b"-_", validate=True) for part in parts)
        Ed25519PublicKey.from_public_bytes(base64.b64decode(PUBLIC_KEY)).verify(signature, payload)
    except (ValueError, InvalidSignature):
        raise ValueError("Licence incorrecte : elle est incomplète ou a été modifiée") from None
    return json.loads(payload)


class License:
    """Licence de ce poste, enregistrée dans le dossier de données. Son état est calculé au démarrage et à
    l'import seulement : une licence qui expire en cours de travail n'empêche ni de sauvegarder ni de quitter"""

    def __init__(self, folder):
        self.file = folder / "licence.mycms"
        self.code = machine_code()
        try:
            self.status = self._check(self.file.read_text(encoding="utf-8"))
        except FileNotFoundError:
            self.status = self._refused("Aucune licence n'est enregistrée sur ce poste")
        except (OSError, UnicodeDecodeError):
            self.status = self._refused("Le fichier de licence est illisible")

    def _refused(self, error, **fields):
        return {"valid": False, "error": error, "code": self.code, **fields}

    def _check(self, text):
        try:
            data = read(text)
        except ValueError as e:
            return self._refused(str(e))
        days_left = (date.fromisoformat(data["end"]) - date.today()).days if data["end"] else None
        fields = {"holder": data["holder"], "type": data["type"], "end": data["end"],
                  "machines": len(data["machines"]), "days_left": days_left}
        if self.code is None:
            return self._refused("L'identifiant Windows de ce poste est illisible", **fields)
        if self.code not in data["machines"]:
            return self._refused("Ce poste n'est pas couvert par la licence", **fields)
        if days_left is not None and days_left < 0:
            return self._refused("La licence a expiré", **fields)
        return {"valid": True, "error": None, "code": self.code, **fields}

    def install(self, text):
        """Enregistrer une licence. Refusée, elle ne remplace pas celle en place. Retourne le message d'erreur, ou None"""
        status = self._check(text)
        if status["valid"]:
            self.file.write_text(text.strip(), encoding="utf-8")
            self.status = status
        return status["error"]

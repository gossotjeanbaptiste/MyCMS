// Tests de la licence : état affiché, import réservé aux administrateurs, bandeau avant l'expiration

import "./setup-dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { initLicense } from "../static/scripts/settings/license.js";

const $ = (id) => document.getElementById(id);
const FORM = readFileSync(new URL("../templates/license-form.html", import.meta.url), "utf-8");
const VALID = { valid: true, error: null, code: "AAAA-BBBB-CCCC-DDDD", holder: "Exemple SARL", type: "commerciale",
    end: "2030-12-31", machines: 5, days_left: 400, admin: true };

async function show(info, withBanner = true, onSaved) {
    document.body.innerHTML = `${FORM}${withBanner ? '<p id="license-banner" class="hidden"></p>' : ""}<div id="toasts"></div>`;
    globalThis.fetch = async () => Response.json({ success: true, message: "Licence enregistrée", ...info });
    initLicense(onSaved);
    await new Promise((resolve) => setTimeout(resolve, 10));
}

test("licence valable : titulaire, postes et date, sans bandeau", async () => {
    await show(VALID);
    assert.equal($("license-status").textContent, "Licence commerciale : Exemple SARL, 5 postes, jusqu'au 31/12/2030 inclus.");
    assert.equal($("license-code").textContent, VALID.code);
    assert.ok($("license-banner").classList.contains("hidden"));
    await show({ ...VALID, end: null, days_left: null });
    assert.match($("license-status").textContent, /sans date de fin/);
    assert.ok($("license-banner").classList.contains("hidden"));
});

test("moins de 30 jours : bandeau", async () => {
    await show({ ...VALID, days_left: 30 });
    assert.ok(!$("license-banner").classList.contains("hidden"));
    assert.match($("license-banner").textContent, /31\/12\/2030/);
});

test("page de blocage, éditeur : motif et code, sans import", async () => {
    await show({ valid: false, error: "Aucune licence n'est enregistrée sur ce poste", code: VALID.code, admin: false }, false);
    assert.equal($("license-status").textContent, "Aucune licence n'est enregistrée sur ce poste.");
    assert.ok($("license-import").classList.contains("hidden"));
    assert.ok(!$("license-ask-admin").classList.contains("hidden"));
});

test("licence enregistrée : la suite est lancée", async () => {
    const saved = [];
    await show(VALID, false, (info) => saved.push(info.holder));
    $("license-save").click();
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.deepEqual(saved, ["Exemple SARL"]);
});

// Tests du menu des Paramètres (catégories, recherche) et des fonctions d'ouverture d'un onglet

import "./setup-dom.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { initTabs, onTabOpen } from "../static/scripts/core/tabs.js";
import { initSettingsMenu } from "../static/scripts/settings/menu.js";

const $ = (id) => document.getElementById(id);
document.body.insertAdjacentHTML("beforeend", `<button class="tab" data-tab="settings"></button>
    <section id="tab-settings" class="panel"><nav id="settings-menu"><span id="settings-marker"></span><input id="settings-search">
        <button data-category="site" aria-current="true"></button><button data-category="account"></button>
        <button data-category="users" data-admin class="hidden"></button></nav>
    <section class="settings-section" data-category="site"><h2>Site</h2><div class="card">URL publique</div><div class="card">Sitemap</div></section>
    <section class="settings-section" data-category="account" hidden><h2>Mon compte</h2><div class="card">Nom affiché</div></section>
    <section class="settings-section hidden" data-category="users" data-admin hidden><h2>Utilisateurs</h2><div class="card">Comptes</div></section>
    <p id="settings-empty" hidden></p></section>`);
initTabs();
initSettingsMenu();

const visible = () => [...document.querySelectorAll(".settings-section:not([hidden]) .card:not([hidden])")].map((c) => c.textContent);
const search = (text) => {
    $("settings-search").value = text;
    $("settings-search").dispatchEvent(new Event("input"));
};

test("une catégorie affichée à la fois", () => {
    document.querySelector('#settings-menu [data-category="account"]').click();
    assert.deepEqual(visible(), ["Nom affiché"]);
    assert.equal(document.querySelector('[aria-current="true"]').dataset.category, "account");
});

test("recherche sans accents dans toutes les catégories, puis retour à la catégorie", () => {
    search("SITEMAP");
    assert.deepEqual(visible(), ["Sitemap"]);
    search("affiche");
    assert.deepEqual(visible(), ["Nom affiché"]);
    search("introuvable");
    assert.equal($("settings-empty").hidden, false);
    search("");
    assert.deepEqual(visible(), ["Nom affiché"]);
    assert.equal($("settings-empty").hidden, true);
});

test("recherche d'un éditeur : un réglage réservé aux administrateurs compte comme introuvable", () => {
    search("comptes");
    assert.equal($("settings-empty").hidden, false);
    search("");
});

test("plusieurs modules peuvent charger le même onglet", () => {
    const called = [];
    onTabOpen("settings", () => called.push("a"));
    onTabOpen("settings", () => called.push("b"));
    document.querySelector('[data-tab="settings"]').click();
    assert.deepEqual(called, ["a", "b"]);
});

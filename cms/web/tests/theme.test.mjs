// Tests du choix du thème

import "./setup-dom.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { initTheme } from "../static/scripts/settings/theme.js";

document.body.insertAdjacentHTML("beforeend", `<div id="theme-choice"><button data-theme-choice="auto"></button>
    <button data-theme-choice="light"></button><button data-theme-choice="dark"></button></div>`);
const pressed = () => document.querySelector('#theme-choice [aria-pressed="true"]').dataset.themeChoice;

test("thème de Windows par défaut, puis choix appliqué et gardé", () => {
    initTheme();
    assert.equal(pressed(), "auto");
    document.querySelector('[data-theme-choice="dark"]').click();
    assert.equal(document.documentElement.dataset.theme, "dark");
    assert.equal(localStorage.getItem("mycms-theme"), "dark");
    document.documentElement.dataset.theme = "";
    initTheme(); // Rechargement de la page
    assert.equal(document.documentElement.dataset.theme, "dark");
    assert.equal(pressed(), "dark");
});

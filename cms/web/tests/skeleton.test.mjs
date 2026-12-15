// Tests des squelettes de chargement

import "./setup-dom.mjs";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { openFile } from "../static/scripts/editor/editor.js";
import { showSkeleton } from "../static/scripts/core/skeleton.js";

const list = document.getElementById("editable-list");
const realFetch = globalThis.fetch;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const build = () => document.createElement("div");

afterEach(() => { globalThis.fetch = realFetch; });

test("page lente en échec : squelette affiché, puis ancien contenu rendu", async () => {
    list.innerHTML = "<p>Ancien contenu</p>";
    globalThis.fetch = async () => {
        await wait(200);
        return Response.json({ success: false, error: "Illisible" }, { status: 500 });
    };
    const opening = assert.rejects(openFile("page.html"), /Illisible/);
    assert.equal(list.querySelector(".skeleton"), null); // Pas avant 100 ms
    await wait(150);
    assert.equal(list.querySelectorAll(".skeleton").length, 6);
    assert.equal(list.getAttribute("aria-busy"), "true");
    await opening;
    assert.equal(list.innerHTML, "<p>Ancien contenu</p>");
    assert.equal(list.hasAttribute("aria-busy"), false);
});

test("chargement plus court que le délai : jamais de squelette", async () => {
    const hide = showSkeleton(list, build, 2, 20);
    hide();
    await wait(40);
    assert.equal(list.querySelector(".skeleton"), null);
});

test("deux chargements à la fois : le squelette reste jusqu'au dernier", () => {
    const first = showSkeleton(list, build, 1);
    const second = showSkeleton(list, build, 1);
    first();
    assert.equal(list.getAttribute("aria-busy"), "true");
    second();
    assert.equal(list.hasAttribute("aria-busy"), false);
});

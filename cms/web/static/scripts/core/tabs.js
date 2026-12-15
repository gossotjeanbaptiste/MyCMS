// MyCMS - onglets : chaque onglet peut charger son contenu à l'ouverture

import { $ } from "./dom.js";

const loaders = {};

// Fonction appelée à chaque ouverture de l'onglet (plusieurs modules peuvent s'inscrire sur le même)
export function onTabOpen(name, loader) {
    (loaders[name] ??= []).push(loader);
}

// La barre glisse sous l'onglet actif (transition dans transitions.css)
function moveBar() {
    const bar = $("tab-bar");
    const tab = document.querySelector(".tab.active");
    if (bar && tab) bar.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth / 100})`;
    return bar;
}

export function initTabs() {
    const bar = moveBar();
    void bar?.offsetWidth; // Première position prise en compte avant d'activer la transition
    bar?.classList.add("ready");
    window.addEventListener("resize", moveBar);
    document.querySelectorAll(".tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
            document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab.dataset.tab}`));
            moveBar();
            loaders[tab.dataset.tab]?.forEach((loader) => loader());
        });
    });
}

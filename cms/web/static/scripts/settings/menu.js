// MyCMS - Paramètres : menu des catégories à gauche, catégorie choisie à droite, recherche dans toutes les catégories

import { $ } from "../core/dom.js";
import { onTabOpen } from "../core/tabs.js";
import { fold } from "../editor/search.js";

const menu = { current: "site" };

const buttons = () => [...document.querySelectorAll("#settings-menu [data-category]")];
const sections = () => [...document.querySelectorAll("#tab-settings .settings-section")];

// L'encadré glisse sous la catégorie active (transition dans settings.css) ; effacé pendant une recherche
function moveMarker() {
    const marker = $("settings-marker");
    const active = document.querySelector('#settings-menu [aria-current="true"]');
    marker.classList.toggle("opacity-0", !active);
    if (!active) return;
    marker.style.transform = `translateY(${active.offsetTop}px)`;
    marker.style.height = `${active.offsetHeight}px`;
}

function showCategory(category) {
    menu.current = category;
    $("settings-search").value = "";
    $("settings-empty").hidden = true;
    buttons().forEach((b) => b.setAttribute("aria-current", String(b.dataset.category === category)));
    sections().forEach((section) => {
        section.hidden = section.dataset.category !== category;
        section.querySelectorAll(".card").forEach((card) => { card.hidden = false; });
    });
    moveMarker();
}

// Recherche : les cartes de toutes les catégories qui contiennent le texte
function searchSettings() {
    const query = fold($("settings-search").value.trim()).folded;
    if (!query) return showCategory(menu.current);
    buttons().forEach((b) => b.setAttribute("aria-current", "false"));
    sections().forEach((section) => {
        const title = section.querySelector("h2").textContent;
        const cards = [...section.querySelectorAll(".card")];
        cards.forEach((card) => { card.hidden = !fold(`${title} ${card.textContent}`).folded.includes(query); });
        section.hidden = cards.every((card) => card.hidden);
    });
    // Une catégorie réservée aux administrateurs reste masquée (classe « hidden », voir users.js)
    $("settings-empty").hidden = sections().some((s) => !s.hidden && !s.classList.contains("hidden"));
    moveMarker();
}

export function initSettingsMenu() {
    buttons().forEach((b) => b.addEventListener("click", () => showCategory(b.dataset.category)));
    $("settings-search").addEventListener("input", searchSettings);
    // Masqué, le menu n'a pas de dimensions : l'encadré se place à l'ouverture de l'onglet
    onTabOpen("settings", moveMarker);
    window.addEventListener("resize", moveMarker);
}

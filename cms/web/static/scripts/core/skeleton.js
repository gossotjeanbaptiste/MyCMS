// MyCMS - squelettes de chargement : barres grises à la place du contenu attendu

import { element } from "./dom.js";

// Barres d'un squelette. Formes : "title", "long", "short", "block-bar" ou "" (voir skeleton.css)
export function skeletonBars(...shapes) {
    return shapes.map((shape) => element("span", `skeleton-bar ${shape}`.trim()));
}

// Affiche count squelettes à la place du contenu de box, et renvoie la fonction qui les retire (à appeler même après
// une erreur). delay : un chargement plus court (en ms) n'affiche rien, pour ne pas clignoter.
export function showSkeleton(box, build, count, delay = 0) {
    const items = Array.from({ length: count }, () => {
        const item = build();
        item.classList.add("skeleton");
        item.setAttribute("aria-hidden", "true");
        return item;
    });
    const show = () => {
        box.prepend(...items);
        box.setAttribute("aria-busy", "true");
        box.scrollTop = 0;
    };
    const timer = delay ? setTimeout(show, delay) : show();
    return () => {
        clearTimeout(timer);
        items.forEach((item) => item.remove());
        if (!box.querySelector(":scope > .skeleton")) box.removeAttribute("aria-busy");
    };
}

// Démarrage interrompu par une erreur : les squelettes écrits dans les modèles HTML ne seront pas remplacés
export function clearSkeletons() {
    document.querySelectorAll(".skeleton").forEach((item) => item.remove());
}

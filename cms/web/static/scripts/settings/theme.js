// MyCMS - Paramètres : thème clair, sombre ou celui de Windows, gardé dans le navigateur
// (appliqué avant l'affichage par templates/theme.html, y compris sur la page de connexion)

const KEY = "mycms-theme";
const buttons = () => document.querySelectorAll("#theme-choice button");

function showTheme(theme) {
    document.documentElement.dataset.theme = theme;
    buttons().forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeChoice === theme)));
}

function savedTheme() {
    try {
        return localStorage.getItem(KEY) || "auto";
    } catch {
        return "auto";
    }
}

export function initTheme() {
    showTheme(savedTheme());
    buttons().forEach((b) => b.addEventListener("click", () => {
        showTheme(b.dataset.themeChoice);
        try {
            localStorage.setItem(KEY, b.dataset.themeChoice);
        } catch {} // Stockage bloqué : le thème vaut jusqu'au rechargement
    }));
}

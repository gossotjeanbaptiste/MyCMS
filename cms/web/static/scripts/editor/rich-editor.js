// MyCMS - éditeur de texte enrichi d'un élément : HTML source -> éditeur -> HTML envoyé au serveur

export const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const LOCK_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';

// Éléments qui exécuteraient du code, quitteraient la page ou changeraient le style de MyCMS
const ACTIVE = "iframe, object, embed, applet, script, style, link, meta, base";
// Le navigateur ignore les espaces et caractères de contrôle d'une adresse : « java\nscript: » s'exécute aussi
const runsCode = ({ name, value }) => name.startsWith("on") || /^javascript:/i.test(value.replace(/[\u0000-\u0020]/g, ""));

// HTML du site rendu inoffensif : il s'affiche avec la session de l'utilisateur. Les éléments actifs deviennent
// des blocs fixes qui gardent leur source, les attributs dangereux sont mis de côté (serializeRich les remet)
function neutralize(root) {
    root.querySelectorAll(ACTIVE).forEach((node) => {
        if (!root.contains(node)) return; // Déjà dans un bloc remplacé
        const block = document.createElement("span");
        block.className = "lock";
        block.contentEditable = "false";
        block.dataset.mycmsSource = node.outerHTML;
        block.title = "Contenu intégré à la page : non modifiable ici, conservé tel quel";
        block.textContent = `<${node.localName}>`;
        node.replaceWith(block);
    });
    root.querySelectorAll("*").forEach((node) => {
        for (const attr of [...node.attributes]) {
            if (!runsCode(attr)) continue;
            node.setAttribute(`data-mycms-${attr.name}`, attr.value);
            node.removeAttribute(attr.name);
        }
    });
}

// HTML gardé dans le navigateur (brouillon) -> contenu inoffensif pour un éditeur
export function safeContent(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    neutralize(template.content);
    return template.content;
}

// Contenu source de l'élément -> éditeur. Les éléments éditables imbriqués deviennent des blocs verrouillés
export function buildRichEditor(elem) {
    const template = document.createElement("template");
    template.innerHTML = elem.html;

    const nestedNodes = [...template.content.querySelectorAll(".editable")];
    if (nestedNodes.length !== elem.nested.length) return null;
    nestedNodes.forEach((node, k) => {
        if (!template.content.contains(node)) return; // Déjà dans un bloc verrouillé
        const lock = document.createElement("span");
        lock.className = "lock";
        lock.contentEditable = "false";
        lock.dataset.locked = elem.nested[k];
        lock.title = `Élément éditable imbriqué : modifiez-le dans la carte [${elem.nested[k]}]`;
        const label = node.textContent.trim().replace(/\s+/g, " ");
        lock.innerHTML = LOCK_ICON;
        lock.append(label.length > 40 ? label.slice(0, 40) + "…" : label || `[${elem.nested[k]}]`);
        node.replaceWith(lock);
    });
    neutralize(template.content);

    const editor = document.createElement("div");
    editor.className = "rich";
    editor.contentEditable = "true";
    editor.dataset.index = elem.index;
    editor.dataset.tag = elem.tag;
    // Gras seulement si le CSS du site le dit ou si l'élément est un <strong>/<b> (calculé par le serveur)
    editor.style.fontWeight = elem.bold ? "700" : "400";
    editor.append(template.content);
    return { editor, locks: editor.querySelectorAll("[data-locked]").length };
}

// Sélecteurs simples (balise, .classe) que le CSS du site met en gras, appliqués au contenu des éditeurs
export function applySiteBoldRules(selectors) {
    let style = document.getElementById("site-bold-rules");
    if (!style) {
        style = document.createElement("style");
        style.id = "site-bold-rules";
        document.head.append(style);
    }
    const safe = selectors.filter((s) => /^[A-Za-z0-9_.-]+$/.test(s));
    style.textContent = safe.length ? `.rich :is(${safe.join(", ")}) { font-weight: 700; }` : "";
}

// Éditeur -> HTML envoyé au serveur : source d'origine remise, blocs verrouillés remplacés par un marqueur.
// Dans un document inerte : sur une copie de la page, un onerror remis s'exécuterait (l'image s'y charge)
export function serializeRich(editor) {
    const inert = document.implementation.createHTMLDocument("");
    const clone = inert.importNode(editor, true);
    clone.querySelectorAll("*").forEach((node) => {
        for (const attr of [...node.attributes]) {
            if (attr.name.startsWith("data-mycms-") && attr.name !== "data-mycms-source") {
                node.setAttribute(attr.name.slice("data-mycms-".length), attr.value);
                node.removeAttribute(attr.name);
            }
        }
    });
    clone.querySelectorAll("[data-mycms-source]").forEach((block) => {
        const template = inert.createElement("template");
        template.innerHTML = block.dataset.mycmsSource;
        block.replaceWith(template.content);
    });
    clone.querySelectorAll("[data-locked]").forEach((lock) => {
        const marker = inert.createElement("mycms-lock");
        marker.setAttribute("data-index", lock.dataset.locked);
        lock.replaceWith(marker);
    });
    return clone.innerHTML;
}

export function fieldValue(field) {
    return field.kind === "rich" ? serializeRich(field.el) : field.el.value;
}

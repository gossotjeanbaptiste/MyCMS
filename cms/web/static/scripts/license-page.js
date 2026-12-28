// MyCMS - page affichée à la place de l'interface quand ce poste n'a pas de licence valable

import { $, api, element, withButton } from "./core/dom.js";
import { initLicense } from "./settings/license.js";

initLicense(() => location.replace("/"));

$("license-quit").addEventListener("click", (e) => withButton(e.currentTarget, async () => {
    await api("POST", "/api/quit");
    $("license-page").replaceChildren(element("h1", "text-center text-lg font-bold", "MyCMS est fermé"),
        element("p", "text-center", "Vous pouvez fermer cet onglet."));
}));

// MyCMS - licence du poste : état, code à envoyer, enregistrement d'une licence, bandeau avant l'expiration

import { $, api, plural, toast, withButton } from "../core/dom.js";

const WARNING_DAYS = 30;

const frenchDate = (iso) => iso.split("-").reverse().join("/");

function describe(info) {
    if (!info.holder) return `${info.error}.`;
    const end = info.end ? `jusqu'au ${frenchDate(info.end)} inclus` : "sans date de fin";
    const text = `Licence ${info.type} : ${info.holder}, ${plural(info.machines, "poste")}, ${end}.`;
    return info.valid ? text : `${info.error}. ${text}`;
}

function render(info) {
    $("license-status").textContent = describe(info);
    $("license-status").classList.toggle("text-err", !info.valid);
    $("license-code").textContent = info.code || "illisible sur ce poste";
    $("license-copy").disabled = !info.code;
    $("license-import").classList.toggle("hidden", !info.admin);
    $("license-import").classList.toggle("flex", info.admin);
    $("license-ask-admin").classList.toggle("hidden", info.admin);

    const banner = $("license-banner"); // Absent de la page de blocage
    if (!banner) return;
    const ending = info.valid && info.days_left !== null && info.days_left <= WARNING_DAYS;
    banner.classList.toggle("hidden", !ending);
    if (ending) {
        banner.textContent = `La licence de MyCMS se termine le ${frenchDate(info.end)}. Après cette date, MyCMS sera ` +
            "bloqué : demandez son renouvellement (Paramètres > Application).";
    }
}

// onSaved : la page de blocage ouvre l'interface une fois la licence enregistrée
export function initLicense(onSaved = render) {
    api("GET", "/api/license").then(render).catch((e) => toast(e.message, true));

    $("license-copy").addEventListener("click", (e) => withButton(e.currentTarget, async () => {
        await navigator.clipboard.writeText($("license-code").textContent);
        toast("Code copié");
    }));
    $("license-save").addEventListener("click", (e) => withButton(e.currentTarget, async () => {
        const result = await api("POST", "/api/license", { license: $("license-text").value });
        $("license-text").value = "";
        toast(result.message);
        onSaved(result);
    }));
}

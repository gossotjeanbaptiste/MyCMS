// MyCMS - interface web : initialisation des modules, puis démarrage

import { initAccount } from "./settings/account.js";
import { initBrowse } from "./git/browse.js";
import { initCategories } from "./editor/categories.js";
import { toast } from "./core/dom.js";
import { initEditorInput } from "./editor/input.js";
import { initDraft } from "./editor/draft.js";
import { initEditor, loadFiles } from "./editor/editor.js";
import { initFormatBar } from "./editor/format-bar.js";
import { initBranches } from "./git/branches.js";
import { initGit, refreshGitStatus } from "./git/git.js";
import { initHeader, openGuide } from "./settings/header.js";
import { initLicense } from "./settings/license.js";
import { initLogs } from "./settings/logs.js";
import { initPane, setPaneMode } from "./preview/pane.js";
import { initPreview, refreshPreview } from "./preview/preview.js";
import { initQuit, openQuitDialog } from "./quit/quit.js";
import { initSearch } from "./editor/search.js";
import { initSettingsMenu } from "./settings/menu.js";
import { initSettings, loadConfig } from "./settings/settings.js";
import { initStructure } from "./editor/structure.js";
import { initTheme } from "./settings/theme.js";
import { initUsers, loadUser } from "./settings/users.js";
import { clearSkeletons } from "./core/skeleton.js";
import { state } from "./core/state.js";
import { initTabs } from "./core/tabs.js";
import { checkForUpdate } from "./settings/update.js";

function savedPaneMode() {
    try {
        return localStorage.getItem("mycms-pane") || "";
    } catch {
        return "";
    }
}

async function start() {
    await loadUser();
    await loadConfig();
    // Ouvert par « Quitter MyCMS… » de l'icône de notification : fenêtre Quitter plutôt que le guide
    const quitRequested = location.hash === "#quit";
    if (quitRequested) history.replaceState(null, "", "/");
    else if (state.config.show_guide !== false) openGuide();
    await loadFiles();
    await refreshPreview();
    await refreshGitStatus();
    // Aperçu laissé ouvert à la dernière visite
    const pane = savedPaneMode();
    if (pane === "page" || pane === "code") setPaneMode(pane);
    if (quitRequested) await openQuitDialog();
    // En dernier : interroge GitHub, l'interface ne l'attend pas
    checkForUpdate();
}

[initTabs, initSettings, initSettingsMenu, initTheme, initAccount, initUsers, initEditor, initDraft, initEditorInput, initSearch, initCategories, initStructure, initPane, initFormatBar,
    initGit, initBranches, initBrowse, initPreview, initLogs, initLicense, initHeader, initQuit].forEach((init) => {
    // Un module en panne n'empêche pas les suivants de marcher, « Quitter » compris
    try {
        init();
    } catch (e) {
        console.error(e);
        toast("Une partie de l'interface n'a pas démarré : fermez MyCMS et relancez-le.", true);
    }
});

start().catch((e) => {
    clearSkeletons();
    toast(e.message, true);
});

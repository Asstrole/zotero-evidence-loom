/* Evidence Loom Preferences Pane Controller */
/* global Zotero, window, document */
"use strict";

window.EvidenceLoomPrefs = {
  init() {
    const api = Zotero.EvidenceLoom;
    if (!api) return;
    const pgz =
      (typeof Zotero !== "undefined" && Zotero ? Zotero.AporiaPipelineGuideZotero : null) ||
      window.AporiaPipelineGuideZotero ||
      (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
    if (pgz && typeof pgz.enhancePreferenceBrandRow === "function") {
      pgz.enhancePreferenceBrandRow(document, {
        rowSelector: ".zel-brand-row",
        textMarkId: "zel-pref-aa-btn",
        sealId: "zel-pref-aa-seal",
        stageId: "l35",
        guideId: "evidence-loom",
        sourcePluginId: "zotero-evidence-loom@asstrole",
        sourcePluginName: "Evidence Loom Preferences (Zotero)",
      });
    }

    this.renderSuitePills(api);

    const bindVal = (id, prefKey, isNum) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = String(api.getPref(prefKey, "") ?? "");
      if (el._zelBound) return;
      el._zelBound = true;
      el.addEventListener("change", () => {
        const v = isNum ? Math.max(0, Math.min(100, parseInt(el.value, 10) || 80)) : String(el.value || "");
        if (isNum) el.value = String(v);
        api.setPref(prefKey, v);
      });
    };

    const bindCheck = (id, prefKey) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.checked = Boolean(api.getPref(prefKey, false));
      if (el._zelBound) return;
      el._zelBound = true;
      el.addEventListener("change", () => api.setPref(prefKey, Boolean(el.checked)));
    };

    bindVal("zel-pref-style", "citationStyle", false);
    bindCheck("zel-pref-zot-fields", "zoteroFieldCodes");
    bindCheck("zel-pref-comments", "includeMarginComments");
    bindVal("zel-pref-gate-score", "minGateScore", true);
    bindVal("zel-pref-note-tag", "draftNoteTag", false);
    bindCheck("zel-pref-consolidate", "consolidateMenus");

    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el && !el._zelBound) {
        el._zelBound = true;
        el.addEventListener("command", fn);
        el.addEventListener("click", fn);
      }
    };
    bindClick("zel-pref-open-studio", () => api.openWindow({ parentWin: window }));
    bindClick("zel-pref-open-demo", () => api.openWindow({ parentWin: window, loadDemo: true }));
    bindClick("zel-pref-aa-btn", () => api.openCommandCenterOrLoom(window));
  },

  renderSuitePills(api) {
    const host = document.getElementById("zel-suite-pills");
    if (!host) return;
    host.textContent = "";
    const peers = api.getSuiteCompanions ? api.getSuiteCompanions() : [];
    for (let i = 0; i < peers.length; i++) {
      const p = peers[i];
      const pill = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
      pill.setAttribute("class", "zel-suite-pill" + (p.active ? " is-active" : ""));
      const dot = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
      dot.setAttribute("class", "zel-suite-dot");
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode(`${p.layer} · ${p.name}`));
      host.appendChild(pill);
    }
  },
};

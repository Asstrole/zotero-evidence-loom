/* Evidence Loom Preferences Pane Controller */
/* global Zotero, window, document, AporiaPipelineGuideZotero */
"use strict";

window.EvidenceLoomPrefs = {
  PREF_PREFIX: "extensions.zotero.evidence-loom.",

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
    } else if (pgz && typeof pgz.mountZoteroAvionicsSlots === "function") {
      pgz.mountZoteroAvionicsSlots(document);
    }

    this.renderSuitePills(api);

    const bindVal = (id, prefKey, isNum, fallbackVal) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = String(api.getPref(prefKey, fallbackVal) ?? fallbackVal ?? "");
      if (el._zelBound) return;
      el._zelBound = true;
      el.addEventListener("change", () => {
        const v = isNum ? Math.max(0, Math.min(100, parseInt(el.value, 10) || 80)) : String(el.value || "");
        if (isNum) el.value = String(v);
        api.setPref(prefKey, v);
      });
    };

    const mountRocker = (slotId, rockerId, prefKey, defaultVal, label, title) => {
      const slot = document.getElementById(slotId);
      if (!slot) return;
      const existing = document.getElementById(rockerId);
      if (existing) {
        existing.checked = Boolean(api.getPref(prefKey, defaultVal));
        return;
      }
      slot.textContent = "";
      if (pgz && typeof pgz.createZoteroAvionicsRocker === "function") {
        pgz.createZoteroAvionicsRocker(document, {
          id: rockerId,
          parent: slot,
          compact: true,
          label,
          title,
          prefKey: this.PREF_PREFIX + prefKey,
          value: Boolean(api.getPref(prefKey, defaultVal)),
          onChange: (isOn) => api.setPref(prefKey, Boolean(isOn)),
        });
      }
    };

    bindVal("zel-pref-style", "citationStyle", false, "apa7");
    mountRocker(
      "zel-pref-zot-fields-slot",
      "zel-pref-zot-fields",
      "zoteroFieldCodes",
      true,
      "Live Zotero Word Fields",
      "Embed live Zotero Word plugin fields (ADDIN ZOTERO_ITEM CSL_CITATION) in .docx exports"
    );
    mountRocker(
      "zel-pref-comments-slot",
      "zel-pref-comments",
      "includeMarginComments",
      true,
      "Word Margin Comments",
      "Include inline annotations & gate summary as Word margin comments (word/comments.xml)"
    );
    bindVal("zel-pref-gate-score", "minGateScore", true, 80);
    bindVal("zel-pref-note-tag", "draftNoteTag", false, "#evidence-loom-draft");
    mountRocker(
      "zel-pref-consolidate-slot",
      "zel-pref-consolidate",
      "consolidateMenus",
      true,
      "Suite Menu Consolidation",
      "Consolidate context-menu items under Aporia Atelier Suite when Taxonomy Triage is active"
    );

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
    const z = typeof Zotero !== "undefined" && Zotero ? Zotero : {};
    const peers =
      api.getSuiteCompanions && Array.isArray(api.getSuiteCompanions()) && api.getSuiteCompanions().length >= 8
        ? api.getSuiteCompanions()
        : [
            { layer: "L0", name: "Library Sentinel", active: Boolean(z.LibrarySentinel) },
            { layer: "L1", name: "Taxonomy Note-Taker", active: Boolean(z.TaxonomyNotetaker) },
            { layer: "L1.5", name: "Qualitative Studio", active: Boolean(z.QualitativeStudio) },
            { layer: "L2", name: "Taxonomy Triage", active: Boolean(z.TaxonomyTriage) },
            { layer: "L3", name: "Taxonomy Constellation", active: Boolean(z.TaxonomyConstellation) },
            { layer: "L3.5", name: "Evidence Loom", active: true },
            { layer: "L4", name: "Citation Provenance", active: Boolean(z.CitationProvenance) },
            { layer: "L5", name: "Atelier Organon", active: Boolean(z.AtelierOrganon) },
          ];
    for (let i = 0; i < peers.length; i++) {
      const p = peers[i];
      const pill = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
      pill.setAttribute("class", "aa-lcd-readout zel-suite-pill" + (p.active ? " is-active" : ""));
      pill.setAttribute("title", `${p.layer} · ${p.name} (${p.active ? "Active" : "Not installed"})`);
      const dot = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
      dot.setAttribute("class", "zel-suite-dot");
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode(`${p.layer} · ${p.name}`));
      host.appendChild(pill);
    }
  },
};

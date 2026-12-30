/* Evidence Loom Standalone Zotero 7–11 Manuscript, 5-Format Compiler & R&R Studio UI — Pure DOM Builders (MIT) */
/* global window, document, DOMParser, IOUtils, AporiaPipelineGuideZotero */
(function () {
  "use strict";

  const XHTML_NS = "http://www.w3.org/1999/xhtml";

  const TAB_META = {
    outline: {
      id: "outline",
      label: "🧵 Outline Loom",
      guideTab: "outline",
      bannerId: "outline",
      kicker: "LAYER 3.5 · MANUSCRIPT WEAVER",
      title: "Outline Loom and Evidence Cart",
      desc: "Auto-weave or assign Zotero highlights, child notes, Constellation bridges, and Qualitative Studio triangulations into manuscript sections.",
    },
    meters: {
      id: "meters",
      label: "📐 Evidence Meters",
      guideTab: "meters",
      bannerId: "meters",
      kicker: "EPISTEMIC BALANCE & DIVERSITY",
      title: "Readiness Gauge, Shannon/Simpson N_eff & 9-Slot Coverage",
      desc: "Audit single-lab over-reliance, contrasting-stance balance, publication recency, and 9-slot chromatic breadth before drafting.",
    },
    compiler: {
      id: "compiler",
      label: "⚙️ Compiler & Export",
      guideTab: "compiler",
      bannerId: "compiler",
      kicker: "ZERO-CLI PURE-JS EMITTERS",
      title: "5-Format Offline Manuscript Compiler",
      desc: "Compile Word .docx (with live Zotero CSL_CITATION fields & margin comments), LaTeX .tex + .bib, Quarto .qmd, Typst .typ, and Clean Markdown .md.",
    },
    gate: {
      id: "gate",
      label: "🛡️ Pre-Submission Gate",
      guideTab: "gate",
      bannerId: "gate",
      kicker: "INTEGRITY & IRB FIREWALL",
      title: "Pre-Submission Provenance & Retraction Gate",
      desc: "Verify quote integrity, missing references, retraction flags, and IRB Pseudonym Shield readiness before exporting or submitting.",
    },
    rebuttal: {
      id: "rebuttal",
      label: "✉️ R&R Rebuttal",
      guideTab: "rebuttal",
      bannerId: "rebuttal",
      kicker: "PEER REVIEW & COMMITTEE RESPONSE",
      title: "Revise & Resubmit Point-by-Point Rebuttal Studio",
      desc: "Import Advisor or Reviewer .docx comments, track ADDRESSED / VERIFIED responses with Before/After excerpts, and compile Word .docx or Markdown rebuttal packets.",
    },
  };

  function el(doc, tag, cls, text) {
    const node = doc.createElementNS(XHTML_NS, tag);
    if (cls) node.setAttribute("class", cls);
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function appendSafeSvg(doc, host, svgMarkup) {
    if (!host || !svgMarkup || typeof DOMParser !== "function") return;
    try {
      const parser = new DOMParser();
      const parsed = parser.parseFromString(svgMarkup, "image/svg+xml");
      const svgRoot = parsed && parsed.documentElement;
      if (svgRoot && svgRoot.nodeName && svgRoot.nodeName.toLowerCase() === "svg") {
        host.appendChild(doc.importNode(svgRoot, true));
      }
    } catch (_) {}
  }

  function getZotero() {
    try {
      return (window.opener && window.opener.Zotero) || window.Zotero || null;
    } catch (_) {
      return null;
    }
  }

  function getApi() {
    const z = getZotero();
    return z && z.EvidenceLoom ? z.EvidenceLoom : null;
  }

  const core = window.LoomCore || window.EvidenceLoomCore || null;

  function detectInitialTheme() {
    try {
      if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.detectTheme === "function") {
        return AporiaPipelineGuideZotero.detectTheme(document);
      }
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
    } catch (_) {}
    return "dark";
  }

  const state = {
    tab: "outline",
    theme: detectInitialTheme(),
    style: "apa7",
    zoteroFieldCodes: true,
    includeComments: true,
    minGateScore: 80,
    selectedSectionId: "",
    cartSearch: "",
    stanceFilter: "all",
    harvestScope: "notes-highlights",
    ws: {
      manuscriptTitle: "Authenticity & Provenance Synthesis",
      venueName: "Doctoral Dissertation / Peer-Reviewed Journal",
      outline: core ? core.createOutlineState() : { sections: [] },
      items: [],
      rebuttalCards: [],
      overrides: [],
      isDemo: false,
      isSampleRr: false,
    },
    overrideReasonDraft: "",
    activeModal: null,
    docxPreview: null,
    statusMsg: "",
    statusErr: false,
    lastSavedNoteKey: "",
    scrollPos: { secList: 0, cartList: 0 },
    _searchTimer: null,
    _persistTimer: null,
    _wsRev: 0,
    _metersCache: { rev: -1, len: -1, value: null },
  };

  const PROGRESSIVE_BATCH = 60;

  function setStatus(msg, isErr, noteKey) {
    state.statusMsg = String(msg || "");
    state.statusErr = Boolean(isErr);
    state.lastSavedNoteKey = noteKey ? String(noteKey) : "";
  }

  function bumpWsRev() {
    state._wsRev = (state._wsRev || 0) + 1;
  }

  function getCachedMeters() {
    if (!core) return { readinessScore: 0, diversity: {}, stance: { counts: {} }, recency: {} };
    const items = state.ws.items || [];
    if (
      state._metersCache.value &&
      state._metersCache.rev === state._wsRev &&
      state._metersCache.len === items.length
    ) {
      return state._metersCache.value;
    }
    const sample = items.length > 1500 ? items.slice(0, 1500) : items;
    const computed = core.computeEpistemicMeters(sample, { referenceYear: 2026 });
    state._metersCache = { rev: state._wsRev, len: items.length, value: computed };
    return computed;
  }

  async function persistWs() {
    const api = getApi();
    if (!api || state.ws.isDemo) return;
    if (state._persistTimer) window.clearTimeout(state._persistTimer);
    state._persistTimer = window.setTimeout(() => {
      state._persistTimer = null;
      void api.saveWorkspace(state.ws);
    }, 180);
  }

  function mountProgressiveList(doc, listEl, items, buildRowFn, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const batchSize = o.batchSize || PROGRESSIVE_BATCH;
    const total = Array.isArray(items) ? items.length : 0;
    let rendered = 0;
    let moreBtn = null;

    const appendNextBatch = () => {
      if (rendered >= total) {
        if (moreBtn && moreBtn.parentNode) moreBtn.remove();
        moreBtn = null;
        return;
      }
      if (moreBtn && moreBtn.parentNode) moreBtn.remove();
      const end = Math.min(total, rendered + batchSize);
      const frag = doc.createDocumentFragment();
      for (let i = rendered; i < end; i++) {
        const node = buildRowFn(items[i], i);
        if (node) frag.appendChild(node);
      }
      rendered = end;
      if (rendered < total) {
        moreBtn = el(
          doc,
          "button",
          "zel-btn is-sm zel-load-more-btn",
          `Showing ${rendered} of ${total} — Load ${Math.min(batchSize, total - rendered)} more`
        );
        moreBtn.addEventListener("click", () => appendNextBatch());
        frag.appendChild(moreBtn);
      } else {
        moreBtn = null;
      }
      listEl.appendChild(frag);
    };

    appendNextBatch();
    listEl.addEventListener(
      "scroll",
      () => {
        if (o.scrollKey) state.scrollPos[o.scrollKey] = listEl.scrollTop;
        if (rendered < total && listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 320) {
          appendNextBatch();
        }
      },
      { passive: true }
    );
    if (o.scrollKey && state.scrollPos[o.scrollKey] > 0) {
      const saved = state.scrollPos[o.scrollKey];
      window.requestAnimationFrame(() => {
        listEl.scrollTop = saved;
      });
    }
  }

  function appendDualOpenButtons(doc, host, spec) {
    const s = spec && typeof spec === "object" ? spec : {};
    const group = el(doc, "span", "zel-dual-open");
    const mainCls = "zel-btn is-sm" + (s.outline ? " is-outline" : "");
    const mainBtn = el(doc, "button", mainCls, s.label || "NOTE");
    mainBtn.setAttribute("type", "button");
    if (s.tabTip) mainBtn.setAttribute("title", s.tabTip);
    mainBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (typeof s.onOpen === "function") s.onOpen(false);
    });
    const winBtn = el(doc, "button", mainCls + " is-popwin", "⧉");
    winBtn.setAttribute("type", "button");
    winBtn.setAttribute("title", s.winTip || "Open in a standalone New Window (keeps Evidence Loom in view)");
    winBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (typeof s.onOpen === "function") s.onOpen(true);
    });
    group.append(mainBtn, winBtn);
    host.appendChild(group);
    return group;
  }

  function appendEvidenceSourceButtons(doc, host, evItem, api) {
    if (!evItem || state.ws.isDemo || !api) return;
    const targets = typeof api.inspectCardZoteroTargets === "function"
      ? api.inspectCardZoteroTargets(evItem)
      : { noteKey: "", pdfUri: "", itemKey: evItem.zoteroItemKey || "" };
    if (targets.noteKey) {
      appendDualOpenButtons(doc, host, {
        label: "NOTE",
        tabTip: "Open Zotero Note in a Tab and highlight this excerpt",
        winTip: "Open Zotero Note in a standalone New Window (keeps Evidence Loom in view)",
        onOpen: (inWin) => {
          if (typeof api.openZoteroNote === "function") {
            void api.openZoteroNote(evItem, { openInWindow: inWin, excerptText: evItem.text || "" });
          }
        },
      });
    }
    if (targets.pdfUri) {
      appendDualOpenButtons(doc, host, {
        label: evItem.page ? `PDF p.${evItem.page}` : "PDF",
        outline: true,
        tabTip: "Open PDF at this page and highlight in a Zotero Reader Tab",
        winTip: "Open PDF at this page and highlight in a standalone Zotero Reader Window",
        onOpen: (inWin) => {
          if (typeof api.openZoteroUri === "function") {
            api.openZoteroUri(targets.pdfUri, { openInWindow: inWin });
          }
        },
      });
    }
    if (!targets.noteKey && !targets.pdfUri && targets.itemKey && typeof api.openZoteroUri === "function") {
      const itemBtn = el(doc, "button", "zel-btn is-sm", "ITEM ↗");
      itemBtn.setAttribute("type", "button");
      itemBtn.setAttribute("title", "Select bibliographic item in Zotero Library");
      itemBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        api.openZoteroUri(`zotero://select/library/items/${targets.itemKey}`);
      });
      host.appendChild(itemBtn);
    }
  }

  function getEvidenceMap() {
    return new Map((state.ws.items || []).map((it) => [it.id, it]));
  }

  function computeCurrentGate() {
    if (!core) return { status: "pass", score: 100, blockers: [], warnings: [], canExportWithoutOverride: true };
    const items = state.ws.items || [];
    const retracted = items.filter((x) => x.auditStatus === "retracted").length;
    const concern = items.filter((x) => x.auditStatus === "concern").length;
    const unverified = items.filter((x) => x.auditStatus === "unverified").length;
    const score = Math.max(40, 100 - retracted * 35 - concern * 12 - unverified * 5);
    return core.evaluateProvenanceGate(
      {
        summary: { score, unverified, wrongPage: 0, variance: 0, missingReferences: 0 },
        shield: { summary: { retracted, concern, erratum: 0, preprintSuperseded: 0 } },
      },
      items,
      { minGateScore: state.minGateScore, layer4Connected: Boolean(getZotero() && getZotero().CitationProvenance) }
    );
  }

  function toggleDemoWorkspace() {
    if (!core) return;
    if (state.ws.isDemo) {
      state.ws = {
        manuscriptTitle: "Untitled Scholarly Manuscript",
        venueName: "Doctoral Dissertation / Peer-Reviewed Journal",
        outline: core.createOutlineState(),
        items: [],
        rebuttalCards: [],
        overrides: [],
        isDemo: false,
        isSampleRr: false,
      };
      setStatus("Cleared synthetic demo workspace.", false);
    } else {
      const demo = core.buildDemoWorkspace();
      state.ws = {
        manuscriptTitle: "Provenance Adjuvants & Epistemic Synthesis (Demo)",
        venueName: "Journal of Scholarly Systems",
        outline: demo.outline,
        items: demo.items,
        rebuttalCards: core.buildSampleRebuttalCards ? core.buildSampleRebuttalCards() : [],
        overrides: [],
        isDemo: true,
        isSampleRr: true,
      };
      state.selectedSectionId = (demo.outline.sections[0] && demo.outline.sections[0].id) || "";
      setStatus(`Loaded synthetic demo workspace (${demo.items.length} evidence cards across ${demo.outline.sections.length} sections).`, false);
    }
    state.scrollPos = { secList: 0, cartList: 0 };
    bumpWsRev();
    render();
  }

  function openGuideForTab(guideTabId) {
    if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.openStudioGuideDialog === "function") {
      AporiaPipelineGuideZotero.openStudioGuideDialog(document, "evidence-loom", {
        initialTab: guideTabId || (TAB_META[state.tab] && TAB_META[state.tab].guideTab) || "outline",
        actions: [
          {
            label: state.ws.isDemo ? "Clear Demo" : "🧪 Load Synthetic Demo ($0.00)",
            accent: true,
            closeOnClick: true,
            onClick: () => toggleDemoWorkspace(),
          },
        ],
      });
    }
  }

  // ── Overlay Modals (.docx Advisor & Reviewer Importers with [?] -> rebuttal) ──

  function renderActiveModal(doc, root) {
    if (!state.activeModal || !core) return;
    const mSpec = state.activeModal;
    const api = getApi();
    const closeModal = () => {
      state.activeModal = null;
      state.docxPreview = null;
      render();
    };

    const backdrop = el(doc, "div", "zel-modal-backdrop");
    const modal = el(doc, "div", "zel-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    const head = el(doc, "div", "zel-modal-head aa-uhead is-modal");
    head.setAttribute("data-aa-tone", "loom");
    const left = el(doc, "div", "zel-brand");
    const logoHost = el(doc, "span", "zel-logo aa-uhead-bento");
    appendSafeSvg(doc, logoHost, core.renderLoomLogoBentoSVG(state.theme));
    left.appendChild(logoHost);
    const tStack = el(doc, "div", "");
    tStack.appendChild(
      el(doc, "h3", "zel-title", mSpec.kind === "advisor-docx" ? "Import Advisor .docx Margin Comments" : "Import Reviewer .docx Critique Cards")
    );
    if (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero.appendStagePill) {
      AporiaPipelineGuideZotero.appendStagePill(doc, tStack, "l35", { tone: "loom" });
    }
    left.appendChild(tStack);
    head.appendChild(left);

    const right = el(doc, "div", "zel-brand-right");
    if (typeof AporiaPipelineGuideZotero !== "undefined") {
      if (AporiaPipelineGuideZotero.createBetaBadge) {
        right.appendChild(AporiaPipelineGuideZotero.createBetaBadge(doc, {
          stageId: "l35",
          sourcePluginId: "zotero-evidence-loom@asstrole",
          sourcePluginName: "Evidence Loom (Zotero)",
        }));
      }
      if (AporiaPipelineGuideZotero.createCaptureCartButton) {
        right.appendChild(AporiaPipelineGuideZotero.createCaptureCartButton(doc));
      }
      if (AporiaPipelineGuideZotero.createDoctorIconButton) {
        right.appendChild(AporiaPipelineGuideZotero.createDoctorIconButton(doc, {
          stageId: "l35",
          sourcePluginId: "zotero-evidence-loom@asstrole",
          sourcePluginName: "Evidence Loom (Zotero)",
        }));
      }
      if (AporiaPipelineGuideZotero.createGuideIconButton) {
        right.appendChild(AporiaPipelineGuideZotero.createGuideIconButton(doc, {
          title: "Open Evidence Loom R&R Rebuttal Visual Guide",
          onClick: () => openGuideForTab("rebuttal"),
        }));
      }
    }
    const orbBtn = el(doc, "button", "zel-aa-corner-seal");
    orbBtn.setAttribute("type", "button");
    const orbImg = el(doc, "img", "");
    orbImg.setAttribute("src", "chrome://evidence-loom/content/icons/aporia-atelier.svg");
    orbImg.setAttribute("width", "22");
    orbImg.setAttribute("height", "22");
    orbImg.setAttribute("alt", "");
    orbBtn.appendChild(orbImg);
    right.appendChild(orbBtn);

    const closeBtn = el(doc, "button", "zel-btn is-sm", "✕");
    closeBtn.addEventListener("click", closeModal);
    right.appendChild(closeBtn);
    head.appendChild(right);
    modal.appendChild(head);

    modal.appendChild(
      el(doc, "div", "zel-banner-desc", "Select an annotated Word .docx file from disk. Built-in pre-flight validation rejects non-OOXML files and previews extracted margin comments before importing.")
    );

    const pickBtn = el(doc, "button", "zel-btn is-outline", "📂 Choose Annotated Word (.docx)…");
    pickBtn.addEventListener("click", async () => {
      if (typeof AporiaPipelineGuideZotero === "undefined" || !AporiaPipelineGuideZotero.initZoteroFilePicker) return;
      const fp = AporiaPipelineGuideZotero.initZoteroFilePicker(window, "Select Annotated Word (.docx)", "open", [["Word Document (*.docx)", "*.docx"]]);
      if (!fp) return;
      const rv = await new Promise((r) => fp.open(r));
      if (rv !== 0 || !fp.file) return;
      const bytes = await IOUtils.read(fp.file.path);
      const check = api ? api.validateDocxBytes(bytes) : { valid: true };
      if (!check.valid) {
        state.docxPreview = { error: check.error };
        render();
        return;
      }
      try {
        const parsed = core.importDocxCommentsToMarkdown(bytes);
        const cards = core.critiqueCardsFromDocxComments ? core.critiqueCardsFromDocxComments(bytes) : [];
        state.docxPreview = { fileName: fp.file.leafName, comments: parsed.comments || [], cards };
      } catch (e) {
        state.docxPreview = { error: String((e && e.message) || e) };
      }
      render();
    });
    modal.appendChild(pickBtn);

    if (state.docxPreview) {
      if (state.docxPreview.error) {
        modal.appendChild(el(doc, "div", "zel-status is-err", state.docxPreview.error));
      } else {
        modal.appendChild(
          el(doc, "div", "zel-card", `Dry-Run Preview (${state.docxPreview.fileName}): ${state.docxPreview.comments.length} Word margin comment(s) → ${state.docxPreview.cards.length} R&R Critique Card(s).`)
        );
      }
    }

    const foot = el(doc, "div", "zel-row");
    foot.style.justifyContent = "flex-end";
    const cancelBtn = el(doc, "button", "zel-btn", "Cancel");
    cancelBtn.addEventListener("click", closeModal);
    const applyBtn = el(doc, "button", "zel-btn is-primary", "Import into R&R Rebuttal");
    if (!state.docxPreview || state.docxPreview.error || !state.docxPreview.cards || !state.docxPreview.cards.length) {
      applyBtn.disabled = true;
    }
    applyBtn.addEventListener("click", async () => {
      if (!state.docxPreview || !state.docxPreview.cards) return;
      state.ws.rebuttalCards = [...(state.ws.rebuttalCards || []), ...state.docxPreview.cards];
      await persistWs();
      setStatus(`Imported ${state.docxPreview.cards.length} critique card(s) into R&R Rebuttal Studio.`, false);
      closeModal();
    });
    foot.append(cancelBtn, applyBtn);
    modal.appendChild(foot);

    backdrop.appendChild(modal);
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) closeModal();
    });
    root.appendChild(backdrop);
  }

  // ── Tab 1: Outline Loom & Evidence Cart ───────────────────────────────────

  function renderOutlineTab(doc, body) {
    if (!core) return;
    const sections = (state.ws.outline && state.ws.outline.sections) || [];
    if (!state.selectedSectionId && sections[0]) state.selectedSectionId = sections[0].id;
    const activeSec = sections.find((s) => s.id === state.selectedSectionId) || sections[0] || null;
    const byId = getEvidenceMap();

    const toolbar = el(doc, "div", "zel-toolbar-card");
    const left = el(doc, "div", "zel-row");
    const addSecBtn = el(doc, "button", "zel-btn", "+ Add Section");
    addSecBtn.addEventListener("click", async () => {
      const idx = sections.length + 1;
      const newId = `sec-custom-${Date.now()}`;
      state.ws.outline = core.addSection(state.ws.outline, {
        id: newId,
        code: `§${idx}`,
        heading: `New Manuscript Section ${idx}`,
      });
      state.selectedSectionId = newId;
      await persistWs();
      render();
    });
    left.appendChild(addSecBtn);

    const weaveBtn = el(doc, "button", "zel-btn is-primary", "✨ Auto-Weave");
    weaveBtn.addEventListener("click", async () => {
      const res = core.autoWeaveEvidenceIntoOutline(state.ws.outline, state.ws.items, { reassignAll: false });
      state.ws.outline = res.outline;
      await persistWs();
      setStatus(`Auto-wove ${res.assignedCount} unassigned evidence card(s) across ${sections.length} section(s).`, false);
      render();
    });
    left.appendChild(weaveBtn);
    toolbar.appendChild(left);

    const right = el(doc, "div", "zel-row");
    const searchInp = el(doc, "input", "zel-input");
    searchInp.setAttribute("type", "search");
    searchInp.setAttribute("placeholder", "Search Evidence Cart…");
    searchInp.value = state.cartSearch;
    let populateCartList = null;
    searchInp.addEventListener("input", () => {
      state.cartSearch = searchInp.value;
      state.scrollPos.cartList = 0;
      if (state._searchTimer) window.clearTimeout(state._searchTimer);
      state._searchTimer = window.setTimeout(() => {
        state._searchTimer = null;
        if (typeof populateCartList === "function" && searchInp.isConnected) {
          populateCartList();
        }
      }, 90);
    });
    right.appendChild(searchInp);

    const stanceSel = el(doc, "select", "zel-select");
    for (const [val, lbl] of [
      ["all", "All Stances"],
      ["supporting", "Supporting"],
      ["contrasting", "Contrasting"],
      ["methodological", "Methodological"],
    ]) {
      const opt = el(doc, "option", "", lbl);
      opt.value = val;
      if (state.stanceFilter === val) opt.selected = true;
      stanceSel.appendChild(opt);
    }
    stanceSel.addEventListener("change", () => {
      state.stanceFilter = stanceSel.value;
      state.scrollPos.cartList = 0;
      if (typeof populateCartList === "function") populateCartList();
      else render();
    });
    right.appendChild(stanceSel);
    toolbar.appendChild(right);
    body.appendChild(toolbar);

    const api = getApi();
    const split = el(doc, "div", "zel-split-grid");

    // Left: Outline Sections
    const outPane = el(doc, "div", "zel-pane");
    outPane.appendChild(el(doc, "div", "zel-pane-head", `Manuscript Outline (${sections.length} Sections)`));
    const secList = el(doc, "div", "zel-scroll-list");
    mountProgressiveList(
      doc,
      secList,
      sections,
      (sec, i) => {
        const card = el(doc, "div", "zel-card" + (activeSec && activeSec.id === sec.id ? " is-selected" : ""));
        const meta = el(doc, "div", "zel-card-meta");
        const titleBtn = el(doc, "strong", "", `${sec.code || `§${i + 1}`} · ${sec.heading}`);
        titleBtn.style.cursor = "pointer";
        titleBtn.addEventListener("click", () => {
          state.scrollPos.secList = secList.scrollTop;
          state.scrollPos.cartList = cartList.scrollTop;
          state.selectedSectionId = sec.id;
          render();
        });
        meta.appendChild(titleBtn);

        const ctrls = el(doc, "div", "zel-row");
        ctrls.appendChild(el(doc, "span", "zel-chip", `${(sec.itemIds || []).length} card(s)`));
        if (i > 0) {
          const upB = el(doc, "button", "zel-btn is-sm", "▲");
          upB.addEventListener("click", async () => {
            state.scrollPos.secList = secList.scrollTop;
            state.scrollPos.cartList = cartList.scrollTop;
            state.ws.outline = core.reorderSection(state.ws.outline, sec.id, i - 1);
            await persistWs();
            render();
          });
          ctrls.appendChild(upB);
        }
        if (sections.length > 1) {
          const delB = el(doc, "button", "zel-btn is-sm", "✕");
          delB.addEventListener("click", async () => {
            state.scrollPos.secList = secList.scrollTop;
            state.scrollPos.cartList = cartList.scrollTop;
            state.ws.outline = core.removeSection(state.ws.outline, sec.id);
            if (state.selectedSectionId === sec.id) state.selectedSectionId = "";
            await persistWs();
            render();
          });
          ctrls.appendChild(delB);
        }
        meta.appendChild(ctrls);
        card.appendChild(meta);

        const headInp = el(doc, "input", "zel-input");
        headInp.value = sec.heading || "";
        headInp.addEventListener("change", async () => {
          state.scrollPos.secList = secList.scrollTop;
          state.scrollPos.cartList = cartList.scrollTop;
          sec.heading = headInp.value.trim() || sec.heading;
          await persistWs();
          render();
        });
        card.appendChild(headInp);

        for (const itemId of sec.itemIds || []) {
          const ev = byId.get(itemId);
          if (!ev) continue;
          const wovenRow = el(doc, "div", "zel-card-meta");
          wovenRow.appendChild(
            el(doc, "span", "", `• [@${ev.citekey}${ev.page ? `, p. ${ev.page}` : ""}] ${String(ev.text || "").slice(0, 82)}…`)
          );
          const wActs = el(doc, "div", "zel-row");
          appendEvidenceSourceButtons(doc, wActs, ev, api);
          const unBtn = el(doc, "button", "zel-btn is-sm", "Unassign");
          unBtn.addEventListener("click", async () => {
            state.scrollPos.secList = secList.scrollTop;
            state.scrollPos.cartList = cartList.scrollTop;
            state.ws.outline = core.unassignEvidenceFromSection(state.ws.outline, itemId, sec.id);
            await persistWs();
            render();
          });
          wActs.appendChild(unBtn);
          wovenRow.appendChild(wActs);
          card.appendChild(wovenRow);
        }
        return card;
      },
      { batchSize: 40, scrollKey: "secList" }
    );
    outPane.appendChild(secList);
    split.appendChild(outPane);

    // Right: Evidence Cart with progressive batching, Dual-Open Note/PDF & bidirectional + Assign / Assigned pills
    const cartPane = el(doc, "div", "zel-pane");
    const cartHeadSpan = el(doc, "span", "");
    const cartHead = el(doc, "div", "zel-pane-head");
    cartHead.appendChild(cartHeadSpan);
    cartPane.appendChild(cartHead);
    const cartList = el(doc, "div", "zel-scroll-list");
    cartPane.appendChild(cartList);
    split.appendChild(cartPane);
    body.appendChild(split);

    populateCartList = () => {
      cartList.textContent = "";
      const q = state.cartSearch.trim().toLowerCase();
      const allItems = state.ws.items || [];
      const filteredItems = allItems.filter((it) => {
        if (state.stanceFilter !== "all" && it.stance !== state.stanceFilter) return false;
        if (q && !`${it.citekey} ${it.workTitle} ${it.text} ${it.pivot || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });
      cartHeadSpan.textContent = `Evidence Cart (${filteredItems.length} / ${allItems.length})`;
      if (!filteredItems.length) {
        cartList.appendChild(
          el(
            doc,
            "div",
            "zel-banner-desc",
            allItems.length
              ? "No evidence cards match your current search or stance filter."
              : "No evidence cards yet. Choose a Scope above and click ↻ Harvest Zotero or 🧪 Demo (or Send to Evidence Loom from Qualitative Studio)."
          )
        );
        return;
      }
      mountProgressiveList(
        doc,
        cartList,
        filteredItems,
        (it) => {
          const card = el(doc, "div", "zel-card");
          const meta = el(doc, "div", "zel-card-meta");
          const leftInfo = el(doc, "div", "zel-row");
          leftInfo.append(
            el(doc, "strong", "", `@${it.citekey}${it.year ? ` (${it.year})` : ""}${it.page ? ` · p. ${it.page}` : ""}`),
            el(doc, "span", "zel-chip", `Slot ${it.slot || 4} · ${it.stance}`)
          );
          meta.appendChild(leftInfo);

          const rightActs = el(doc, "div", "zel-row");
          appendEvidenceSourceButtons(doc, rightActs, it, api);
          if (activeSec) {
            const isAssignedHere = Array.isArray(activeSec.itemIds) && activeSec.itemIds.includes(it.id);
            const assignBtn = el(
              doc,
              "button",
              "zel-btn is-sm " + (isAssignedHere ? "is-assigned" : "is-outline"),
              isAssignedHere ? "✓ Assigned" : `+ Assign → ${activeSec.code || "Section"}`
            );
            assignBtn.setAttribute("aria-pressed", isAssignedHere ? "true" : "false");
            assignBtn.setAttribute(
              "title",
              isAssignedHere
                ? `Assigned to "${activeSec.heading}" — click to unassign`
                : `Assign card to "${activeSec.heading}"`
            );
            assignBtn.addEventListener("click", async () => {
              state.scrollPos.secList = secList.scrollTop;
              state.scrollPos.cartList = cartList.scrollTop;
              if (isAssignedHere) {
                state.ws.outline = core.unassignEvidenceFromSection(state.ws.outline, it.id, activeSec.id);
              } else {
                state.ws.outline = core.assignEvidenceToSection(state.ws.outline, it.id, activeSec.id);
              }
              await persistWs();
              render();
            });
            rightActs.appendChild(assignBtn);
          }
          meta.appendChild(rightActs);
          card.appendChild(meta);
          if (it.pivot) card.appendChild(el(doc, "div", "zel-chip", `Bridge: ${it.pivot}`));
          card.appendChild(el(doc, "div", "", `"${String(it.text || "").slice(0, 240)}"`));
          return card;
        },
        { batchSize: PROGRESSIVE_BATCH, scrollKey: "cartList" }
      );
    };

    populateCartList();
  }

  // ── Tab 2: Evidence Meters ────────────────────────────────────────────────

  function renderMetersTab(doc, body) {
    if (!core) return;
    const meters = getCachedMeters();
    const gaugePane = el(doc, "div", "zel-pane");
    gaugePane.appendChild(el(doc, "div", "zel-pane-head", "Epistemic Readiness & 9-Slot Chromatic Balance"));
    const svgBox = el(doc, "div", "zel-svg-box");
    appendSafeSvg(doc, svgBox, core.renderEpistemicReadinessGaugeSVG(meters, { theme: state.theme }));
    if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.enhanceZoteroChartStage === "function") {
      AporiaPipelineGuideZotero.enhanceZoteroChartStage(doc, svgBox, {
        title: "Epistemic Readiness & 9-Slot Chromatic Balance",
        stageId: "l35",
        getSvgForTheme: (th) =>
          core.renderEpistemicReadinessGaugeSVG(meters, {
            theme: th === "light" ? "light" : "dark",
          }),
      });
    }
    gaugePane.appendChild(svgBox);
    body.appendChild(gaugePane);

    const grid = el(doc, "div", "zel-two-col");
    const divCard = el(doc, "div", "zel-pane");
    divCard.appendChild(el(doc, "div", "zel-pane-head", "Voice & Lab Diversity (Shannon / Simpson N_eff)"));
    divCard.appendChild(
      el(doc, "div", "zel-card", `Unique Research Groups: ${meters.diversity.uniqueEntities} · Shannon N_eff: ${Number(meters.diversity.shannonNeff || 0).toFixed(2)} · Simpson N_eff: ${Number(meters.diversity.simpsonNeff || 0).toFixed(2)}`)
    );
    divCard.appendChild(
      el(doc, "div", "zel-banner-desc", meters.diversity.overReliance ? "⚠️ Single-group concentration detected — weave independent replication or contrasting lab evidence." : "✓ Balanced multi-group evidence representation across your cart.")
    );
    grid.appendChild(divCard);

    const stCard = el(doc, "div", "zel-pane");
    stCard.appendChild(el(doc, "div", "zel-pane-head", "Dialectical Stance & Recency Telemetry"));
    stCard.appendChild(
      el(doc, "div", "zel-card", `Supporting: ${meters.stance.counts.supporting} · Contrasting: ${meters.stance.counts.contrasting} · Methodological: ${meters.stance.counts.methodological} · Median Age: ${meters.recency.medianAge ?? 0} yr`)
    );
    stCard.appendChild(
      el(doc, "div", "zel-banner-desc", meters.stance.echoChamber ? "⚠️ Echo-chamber alert: 0 contrasting/boundary cards present." : "✓ Healthy dialectical tension represented.")
    );
    grid.appendChild(stCard);
    body.appendChild(grid);
  }

  // ── Tab 3: 5-Format Pure-JS Compiler & Export ─────────────────────────────

  function renderCompilerTab(doc, body) {
    if (!core) return;
    const api = getApi();
    const toolbar = el(doc, "div", "zel-toolbar-card");
    const left = el(doc, "div", "zel-row");
    const styleSel = el(doc, "select", "zel-select");
    for (const [val, lbl] of [
      ["apa7", "Style: APA 7th Edition"],
      ["chicago", "Style: Chicago Author-Date"],
      ["mla9", "Style: MLA 9th Edition"],
      ["ieee", "Style: IEEE Numbered"],
    ]) {
      const opt = el(doc, "option", "", lbl);
      opt.value = val;
      if (state.style === val) opt.selected = true;
      styleSel.appendChild(opt);
    }
    styleSel.addEventListener("change", () => {
      state.style = styleSel.value;
      if (api) api.setPref("citationStyle", state.style);
      render();
    });
    left.appendChild(styleSel);

    const zfBtn = el(doc, "button", "zel-btn " + (state.zoteroFieldCodes ? "is-assigned" : ""), state.zoteroFieldCodes ? "● Live Zotero Word Fields: ON" : "○ Live Zotero Word Fields: OFF");
    zfBtn.addEventListener("click", () => {
      state.zoteroFieldCodes = !state.zoteroFieldCodes;
      if (api) api.setPref("zoteroFieldCodes", state.zoteroFieldCodes);
      render();
    });
    left.appendChild(zfBtn);
    toolbar.appendChild(left);

    const noteBtn = el(doc, "button", "zel-btn", "💾 Save Draft to Zotero Note");
    noteBtn.addEventListener("click", async () => {
      if (!api) return;
      const md = core.emitOutlineMarkdown(state.ws.outline, getEvidenceMap(), { style: state.style, includeReferences: true });
      const res = await api.saveDraftAsZoteroNote(md, state.ws.manuscriptTitle);
      setStatus(
        res.ok ? `Saved IRB-scrubbed manuscript draft as Zotero note (${res.key}).` : res.error,
        !res.ok,
        res.ok ? res.key : ""
      );
      render();
    });
    toolbar.appendChild(noteBtn);
    body.appendChild(toolbar);

    const gate = computeCurrentGate();
    const auditMetadata = { status: gate.status, score: gate.score };
    const scrubbedItems = (state.ws.items || []).map((it) =>
      core.normalizeEvidenceItem(Object.assign({}, it, {
        text: api ? api.scrubIrbTextSync(it.text) : it.text,
        comment: api ? api.scrubIrbTextSync(it.comment || "") : (it.comment || ""),
      }))
    );
    const scrubbedMap = new Map(scrubbedItems.map((it) => [it.id, it]));
    const compileInput = { outline: state.ws.outline, evidenceById: scrubbedMap };

    const formats = [
      {
        id: "docx",
        badge: ".DOCX",
        title: "Microsoft Word / LibreOffice (.docx)",
        desc: "Pure-JS OOXML package with word/comments.xml and live ADDIN ZOTERO_ITEM CSL_CITATION fields.",
        ext: ".docx",
        filter: ["Word Document (*.docx)", "*.docx"],
        build: () => {
          const out = core.compileDocx(compileInput, {
            style: state.style,
            includeComments: state.includeComments,
            zoteroFieldCodes: state.zoteroFieldCodes,
            commentAuthor: "Aporia Atelier",
            auditMetadata,
          });
          return { bytes: out.bytes, fileName: "Manuscript_Draft.docx" };
        },
      },
      {
        id: "latex",
        badge: ".TEX + .BIB",
        title: "LaTeX Article & BibTeX",
        desc: "Submission-ready article class with \\citep locators, quote environments, and escaped references.bib.",
        ext: ".tex",
        filter: ["LaTeX Document (*.tex)", "*.tex"],
        build: () => {
          const out = core.compileLatex(compileInput, { style: state.style, auditMetadata });
          return { text: out.tex, bib: out.bib, fileName: "Manuscript_Draft.tex" };
        },
      },
      {
        id: "quarto",
        badge: ".QMD + .BIB",
        title: "Quarto Scholarly Markdown",
        desc: "YAML header with provenance status, Pandoc [@citekey, p. X] citations, and companion references.bib.",
        ext: ".qmd",
        filter: ["Quarto Document (*.qmd)", "*.qmd"],
        build: () => {
          const out = core.compileQuarto(compileInput, { style: state.style, auditMetadata });
          return { text: out.qmd, bib: out.bib, fileName: "Manuscript_Draft.qmd" };
        },
      },
      {
        id: "typst",
        badge: ".TYP + .BIB",
        title: "Typst Modern Typesetting",
        desc: "Native #quote(block: true) blocks, #cite(<key>) locators, and #bibliography(\"references.bib\").",
        ext: ".typ",
        filter: ["Typst Document (*.typ)", "*.typ"],
        build: () => {
          const out = core.compileTypst(compileInput, { style: state.style, auditMetadata });
          return { text: out.typ, bib: out.bib, fileName: "Manuscript_Draft.typ" };
        },
      },
      {
        id: "clean",
        badge: ".MD",
        title: "Clean Formatted Markdown",
        desc: "Flattened callouts, stripped wikilinks, and fully formatted inline citations + Reference list.",
        ext: ".md",
        filter: ["Markdown (*.md)", "*.md"],
        build: () => {
          const out = core.compileCleanMarkdown(compileInput, { style: state.style, auditMetadata });
          return { text: typeof out === "string" ? out : out.markdown, fileName: "Manuscript_Draft.md" };
        },
      },
    ];

    const grid = el(doc, "div", "zel-format-grid");
    for (const fmt of formats) {
      const card = el(doc, "div", "zel-card");
      card.appendChild(el(doc, "span", "zel-chip", fmt.badge));
      card.appendChild(el(doc, "strong", "", fmt.title));
      card.appendChild(el(doc, "div", "zel-banner-desc", fmt.desc));
      const acts = el(doc, "div", "zel-row");

      const expBtn = el(doc, "button", "zel-btn is-primary is-sm", `Export ${fmt.ext}`);
      expBtn.addEventListener("click", async () => {
        if (typeof AporiaPipelineGuideZotero === "undefined" || !AporiaPipelineGuideZotero.initZoteroFilePicker) return;
        const built = fmt.build();
        const fp = AporiaPipelineGuideZotero.initZoteroFilePicker(window, `Export ${fmt.title}`, "save", [fmt.filter], built.fileName);
        if (!fp) return;
        const rv = await new Promise((r) => fp.open(r));
        if ((rv === 0 || rv === 2) && fp.file) {
          if (built.bytes) await IOUtils.write(fp.file.path, built.bytes);
          else await IOUtils.writeUTF8(fp.file.path, built.text || "");
          if (built.bib) {
            const bibPath = fp.file.path.replace(/[^/\\]+$/, "references.bib");
            await IOUtils.writeUTF8(bibPath, built.bib);
          }
          setStatus(`Exported ${fp.file.leafName}${built.bib ? " + references.bib" : ""}.`, false);
          render();
        }
      });
      acts.appendChild(expBtn);

      const skBtn = el(doc, "button", "zel-btn is-sm", "🎁 + Share Kit");
      skBtn.addEventListener("click", async () => {
        if (!api) return;
        const built = fmt.build();
        const payload = [{
          id: `zel_${fmt.id}`,
          title: built.fileName,
          fileName: built.fileName,
          ext: fmt.ext,
          collection: "L3.5 Evidence Loom",
          bytes: built.bytes,
          content: built.text,
        }];
        if (built.bib) {
          payload.push({
            id: `zel_${fmt.id}_bib`,
            title: "references.bib",
            fileName: "references.bib",
            ext: ".bib",
            collection: "L3.5 Evidence Loom",
            content: built.bib,
          });
        }
        const res = await api.stageInShareKit(payload, window.opener || window);
        setStatus(res.ok ? `Staged ${built.fileName} into Colleague Share Kit.` : res.error, !res.ok);
        render();
      });
      acts.appendChild(skBtn);
      card.appendChild(acts);
      grid.appendChild(card);
    }
    body.appendChild(grid);
  }

  // ── Tab 4: Pre-Submission Gate ────────────────────────────────────────────

  function renderGateTab(doc, body) {
    if (!core) return;
    const api = getApi();
    const gate = computeCurrentGate();
    const pane = el(doc, "div", "zel-pane");
    const head = el(doc, "div", "zel-pane-head");
    const chipCls = gate.status === "pass" ? "is-emerald" : gate.status === "warn" ? "is-amber" : "is-crimson";
    head.append(
      el(doc, "span", "", "Pre-Submission Provenance & Retraction Verdict"),
      el(doc, "span", `zel-chip ${chipCls}`, `${String(gate.status).toUpperCase()} · ${gate.score ?? 95}/100`)
    );
    pane.appendChild(head);

    if (gate.blockers && gate.blockers.length) {
      for (const b of gate.blockers) {
        pane.appendChild(el(doc, "div", "zel-status is-err", `Blocker: ${b.message || b}`));
      }
    } else {
      pane.appendChild(el(doc, "div", "zel-card", "✓ Zero retracted sources or provenance gate blockers detected across current Evidence Cart."));
    }

    const row = el(doc, "div", "zel-row");
    const l4Btn = el(doc, "button", "zel-btn is-primary", "🛡️ Audit Draft in Citation Provenance (L4)");
    l4Btn.addEventListener("click", () => {
      if (!api) return;
      const md = core.emitOutlineMarkdown(state.ws.outline, getEvidenceMap(), { style: state.style, includeReferences: true });
      const res = api.openDraftInCitationProvenance(md, window.opener || window);
      setStatus(res.ok ? "Opened compiled draft inside Citation Provenance (L4)." : res.error, !res.ok);
      render();
    });
    row.appendChild(l4Btn);
    pane.appendChild(row);
    body.appendChild(pane);
  }

  // ── Tab 5: R&R Point-by-Point Rebuttal Studio ─────────────────────────────

  function renderRebuttalTab(doc, body) {
    if (!core) return;
    const api = getApi();
    const cards = state.ws.rebuttalCards || [];

    const toolbar = el(doc, "div", "zel-toolbar-card");
    const left = el(doc, "div", "zel-row");
    const addBtn = el(doc, "button", "zel-btn is-primary", "+ Add Critique Card");
    addBtn.addEventListener("click", async () => {
      const nextNum = cards.length + 1;
      cards.push(
        core.normalizeRebuttalCard({
          id: `rr-${Date.now()}`,
          reviewer: "Reviewer 1",
          code: `R1.${nextNum}`,
          status: "open",
          sectionRef: "§2.1",
          critique: "",
          response: "",
        })
      );
      state.ws.rebuttalCards = cards;
      await persistWs();
      render();
    });
    left.appendChild(addBtn);

    const advBtn = el(doc, "button", "zel-btn", "📥 Import Advisor .docx");
    advBtn.addEventListener("click", () => {
      state.activeModal = { kind: "advisor-docx" };
      render();
    });
    left.appendChild(advBtn);

    const revBtn = el(doc, "button", "zel-btn", "📥 Import Reviewer .docx");
    revBtn.addEventListener("click", () => {
      state.activeModal = { kind: "reviewer-docx" };
      render();
    });
    left.appendChild(revBtn);

    const sampleBtn = el(doc, "button", "zel-btn is-outline", state.ws.isSampleRr ? "Clear Sample R&R" : "Load Sample R&R");
    sampleBtn.addEventListener("click", async () => {
      if (state.ws.isSampleRr) {
        state.ws.rebuttalCards = [];
        state.ws.isSampleRr = false;
      } else {
        state.ws.rebuttalCards = core.buildSampleRebuttalCards ? core.buildSampleRebuttalCards() : [];
        state.ws.isSampleRr = true;
      }
      await persistWs();
      render();
    });
    left.appendChild(sampleBtn);
    toolbar.appendChild(left);

    const right = el(doc, "div", "zel-row");
    const expDocxBtn = el(doc, "button", "zel-btn is-primary", "Export Rebuttal (.docx)");
    expDocxBtn.addEventListener("click", async () => {
      if (typeof AporiaPipelineGuideZotero === "undefined" || !AporiaPipelineGuideZotero.initZoteroFilePicker) return;
      const scrubbedCards = cards.map((c) => Object.assign({}, c, {
        response: api ? api.scrubIrbTextSync(c.response || "") : (c.response || ""),
        afterExcerpt: api ? api.scrubIrbTextSync(c.afterExcerpt || "") : (c.afterExcerpt || ""),
      }));
      const out = core.compileRebuttalDocx(scrubbedCards, state.ws.items || [], {
        title: state.ws.manuscriptTitle,
        venue: state.ws.venueName,
        style: state.style,
      });
      const fp = AporiaPipelineGuideZotero.initZoteroFilePicker(window, "Export R&R Rebuttal (.docx)", "save", [["Word Document (*.docx)", "*.docx"]], "Manuscript-response-to-reviewers.docx");
      if (fp) {
        const rv = await new Promise((r) => fp.open(r));
        if ((rv === 0 || rv === 2) && fp.file) {
          await IOUtils.write(fp.file.path, out.bytes);
          setStatus(`Exported ${fp.file.leafName} (${out.stats.tables} tables).`, false);
          render();
        }
      }
    });
    right.appendChild(expDocxBtn);

    const skBtn = el(doc, "button", "zel-btn", "🎁 + Share Kit");
    skBtn.addEventListener("click", async () => {
      if (!api) return;
      const md = core.compileRebuttalMarkdown(cards, state.ws.items || [], {
        title: state.ws.manuscriptTitle,
        venue: state.ws.venueName,
        style: state.style,
      });
      const res = await api.stageInShareKit([
        {
          id: "zel_rebuttal_md",
          title: "Response to Reviewers (.md)",
          fileName: "Manuscript-response-to-reviewers.md",
          ext: ".md",
          collection: "L3.5 Evidence Loom",
          content: typeof md === "string" ? md : md.markdown,
        },
      ], window.opener || window);
      setStatus(res.ok ? "Staged R&R Rebuttal Matrix into Colleague Share Kit." : res.error, !res.ok);
      render();
    });
    right.appendChild(skBtn);
    toolbar.appendChild(right);
    body.appendChild(toolbar);

    // Manuscript & Venue Header Fields (Copper left accent)
    const metaGrid = el(doc, "div", "zel-two-col");
    const tField = el(doc, "div", "zel-rr-field");
    tField.appendChild(el(doc, "span", "zel-rr-kicker", "MANUSCRIPT TITLE"));
    const tInp = el(doc, "input", "zel-input");
    tInp.value = state.ws.manuscriptTitle || "";
    tInp.addEventListener("change", async () => {
      state.ws.manuscriptTitle = tInp.value;
      await persistWs();
    });
    tField.appendChild(tInp);
    metaGrid.appendChild(tField);

    const vField = el(doc, "div", "zel-rr-field");
    vField.appendChild(el(doc, "span", "zel-rr-kicker", "JOURNAL / COMMITTEE VENUE"));
    const vInp = el(doc, "input", "zel-input");
    vInp.value = state.ws.venueName || "";
    vInp.addEventListener("change", async () => {
      state.ws.venueName = vInp.value;
      await persistWs();
    });
    vField.appendChild(vInp);
    metaGrid.appendChild(vField);
    body.appendChild(metaGrid);

    if (!cards.length) {
      const empty = el(doc, "div", "zel-pane");
      empty.appendChild(el(doc, "div", "zel-banner-desc", "No R&R critique cards yet. Click Load Sample R&R, + Add Critique Card, or Import Reviewer .docx above."));
      body.appendChild(empty);
      return;
    }

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const pane = el(doc, "div", "zel-pane");
      const head = el(doc, "div", "zel-pane-head");
      head.appendChild(el(doc, "strong", "", `${c.code || `R1.${i + 1}`} · ${c.reviewer || "Reviewer 1"} (${c.sectionRef || "§1"})`));
      const stSel = el(doc, "select", "zel-select");
      for (const st of ["open", "drafted", "addressed", "verified"]) {
        const opt = el(doc, "option", "", st.toUpperCase());
        opt.value = st;
        if (c.status === st) opt.selected = true;
        stSel.appendChild(opt);
      }
      stSel.addEventListener("change", async () => {
        c.status = stSel.value;
        await persistWs();
        render();
      });
      head.appendChild(stSel);
      pane.appendChild(head);

      const mkField = (kicker, cls, prop) => {
        const box = el(doc, "div", `zel-rr-field ${cls}`);
        box.appendChild(el(doc, "span", "zel-rr-kicker", kicker));
        const ta = el(doc, "textarea", "zel-textarea");
        ta.value = c[prop] || "";
        ta.addEventListener("change", async () => {
          c[prop] = ta.value;
          await persistWs();
        });
        box.appendChild(ta);
        return box;
      };

      pane.appendChild(mkField("REVIEWER COMMENT", "is-amber", "critique"));
      pane.appendChild(mkField("AUTHOR POINT-BY-POINT RESPONSE", "is-emerald", "response"));
      const baGrid = el(doc, "div", "zel-two-col");
      baGrid.append(
        mkField("ORIGINAL MANUSCRIPT EXCERPT (BEFORE)", "is-violet", "beforeExcerpt"),
        mkField("REVISED MANUSCRIPT PASSAGE (AFTER)", "is-emerald", "afterExcerpt")
      );
      pane.appendChild(baGrid);
      body.appendChild(pane);
    }
  }

  // ── Top-Level Render ──────────────────────────────────────────────────────

  function render() {
    const doc = document;
    const root = doc.getElementById("zel-root");
    if (!root || !core) return;
    root.setAttribute("data-theme", state.theme);
    root.textContent = "";

    const api = getApi();
    const pgz = window.AporiaPipelineGuideZotero || null;
    const meters = getCachedMeters();

    // Unified Header
    const header = el(doc, "div", "zel-header");
    const brand = el(doc, "div", "zel-brand aa-uhead is-workspace");
    brand.setAttribute("data-aa-tone", "loom");
    const logoHost = el(doc, "span", "zel-logo aa-uhead-bento");
    appendSafeSvg(doc, logoHost, core.renderLoomLogoBentoSVG(state.theme));
    brand.appendChild(logoHost);
    const titleEl = el(doc, "h2", "zel-title aa-zws-title aa-uhead-title", "Evidence Loom");
    brand.appendChild(titleEl);
    if (pgz) {
      if (typeof pgz.recordZoteroWorkspaceNav === "function") {
        const curTab = state.tab;
        pgz.recordZoteroWorkspaceNav(doc, `tab:${curTab}`, () => {
          state.tab = curTab;
          render();
        });
      }
      if (typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
        pgz.stackWorkspaceTitleAndStagePill(doc, titleEl, "l35", {
          tone: "loom",
          selfTarget: "evidence-loom",
          showWorkspaceRow: true,
        });
      }
    }
    header.appendChild(brand);

    const hRight = el(doc, "div", "zel-brand-right");
    hRight.appendChild(
      el(doc, "span", "zel-stat-pill", `${(state.ws.items || []).length} cards · Readiness ${meters.readinessScore || 0}/100`)
    );

    const scopeSel = el(doc, "select", "zel-select");
    scopeSel.style.padding = "3px 7px";
    scopeSel.style.fontSize = "11px";
    scopeSel.setAttribute("title", "Choose Zotero harvest scope");
    for (const [val, lbl] of [
      ["notes-highlights", "Notes & PDF Highlights"],
      ["collection", "Selected Collection"],
      ["selection", "Selected Item(s)"],
      ["full-library", "Full Library (+ Abstracts)"],
    ]) {
      const opt = el(doc, "option", "", lbl);
      opt.value = val;
      if (state.harvestScope === val) opt.selected = true;
      scopeSel.appendChild(opt);
    }
    scopeSel.addEventListener("change", () => {
      state.harvestScope = scopeSel.value;
    });
    hRight.appendChild(scopeSel);

    const harvBtn = el(doc, "button", "zel-btn is-sm", "↻ Harvest Zotero");
    harvBtn.addEventListener("click", async () => {
      if (!api) return;
      state.ws.isDemo = false;
      const added = await api.harvestLibraryEvidence({ scopeMode: state.harvestScope });
      state.ws = await api.loadWorkspace();
      state.scrollPos.cartList = 0;
      bumpWsRev();
      setStatus(`Harvested ${added.length} evidence card(s) from Zotero (${scopeSel.options[scopeSel.selectedIndex].textContent}).`, false);
      render();
    });
    hRight.appendChild(harvBtn);

    const demoBtn = el(doc, "button", "zel-btn is-sm is-outline", state.ws.isDemo ? "Clear Demo" : "🧪 Demo");
    demoBtn.addEventListener("click", () => toggleDemoWorkspace());
    hRight.appendChild(demoBtn);

    const themeBtn = el(doc, "button", "zel-btn is-sm", state.theme === "dark" ? "Light" : "Dark");
    themeBtn.addEventListener("click", () => {
      state._userToggledTheme = true;
      state.theme = state.theme === "dark" ? "light" : "dark";
      if (doc.documentElement) doc.documentElement.setAttribute("data-user-theme", state.theme);
      if (api) api.setPref("themeMode", "user:" + state.theme);
      render();
    });
    hRight.appendChild(themeBtn);

    if (pgz) {
      if (pgz.createBetaBadge) {
        hRight.appendChild(pgz.createBetaBadge(doc, {
          stageId: "l35",
          sourcePluginId: "zotero-evidence-loom@asstrole",
          sourcePluginName: "Evidence Loom (Zotero)",
        }));
      }
      if (pgz.createCaptureCartButton) {
        hRight.appendChild(pgz.createCaptureCartButton(doc));
      }
      if (pgz.createDoctorIconButton) {
        hRight.appendChild(pgz.createDoctorIconButton(doc, {
          stageId: "l35",
          sourcePluginId: "zotero-evidence-loom@asstrole",
          sourcePluginName: "Evidence Loom (Zotero)",
        }));
      }
      if (pgz.createGuideIconButton) {
        hRight.appendChild(pgz.createGuideIconButton(doc, {
          title: "Open Evidence Loom 6-Tab Visual Studio Guide",
          onClick: () => openGuideForTab(),
        }));
      }
    }

    const aaSeal = el(doc, "button", "zel-aa-corner-seal");
    aaSeal.setAttribute("type", "button");
    aaSeal.setAttribute("title", "Aporia Atelier — Suite Menu or Command Center");
    const aaImg = el(doc, "img", "");
    aaImg.setAttribute("src", "chrome://evidence-loom/content/icons/aporia-atelier.svg");
    aaImg.setAttribute("width", "22");
    aaImg.setAttribute("height", "22");
    aaImg.setAttribute("alt", "");
    aaSeal.appendChild(aaImg);
    aaSeal.addEventListener("click", () => api && api.openCommandCenterOrLoom(window));
    hRight.appendChild(aaSeal);

    header.appendChild(hRight);
    root.appendChild(header);

    // 5-Tab Strip
    const tabsBar = el(doc, "div", "zel-tabs");
    const tRow = el(doc, "div", "zel-tab-row");
    for (const tKey of Object.keys(TAB_META)) {
      const tm = TAB_META[tKey];
      const btn = el(doc, "button", "zel-tab-btn" + (state.tab === tKey ? " is-active" : ""), tm.label);
      btn.addEventListener("click", () => {
        state.tab = tKey;
        render();
      });
      tRow.appendChild(btn);
    }
    tabsBar.appendChild(tRow);
    root.appendChild(tabsBar);

    if (state.statusMsg) {
      const stBox = el(doc, "div", "zel-status" + (state.statusErr ? " is-err" : ""));
      stBox.appendChild(el(doc, "span", "", state.statusMsg));
      if (state.lastSavedNoteKey && api && typeof api.openZoteroNote === "function") {
        const noteActs = el(doc, "div", "zel-row");
        appendDualOpenButtons(doc, noteActs, {
          label: "NOTE",
          tabTip: "Open saved Manuscript Draft Note in a Zotero Tab",
          winTip: "Open saved Manuscript Draft Note in a standalone Zotero New Window",
          onOpen: (inWin) => {
            void api.openZoteroNote(state.lastSavedNoteKey, { openInWindow: inWin });
          },
        });
        stBox.appendChild(noteActs);
      }
      root.appendChild(stBox);
    }

    const body = el(doc, "div", "zel-body" + (state.tab === "outline" ? " is-fill-body" : ""));
    const meta = TAB_META[state.tab] || TAB_META.outline;
    const banner = el(doc, "div", "zel-banner");
    const bSvg = el(doc, "div", "zel-banner-svg");
    if (typeof core.renderLoomTabBannerSVG === "function") {
      appendSafeSvg(doc, bSvg, core.renderLoomTabBannerSVG(meta.bannerId, state.theme));
    }
    banner.appendChild(bSvg);
    const bCopy = el(doc, "div", "");
    bCopy.append(
      el(doc, "span", "zel-banner-kicker", meta.kicker),
      el(doc, "h3", "zel-banner-title", meta.title),
      el(doc, "p", "zel-banner-desc", meta.desc)
    );
    banner.appendChild(bCopy);
    body.appendChild(banner);

    if (state.tab === "meters") renderMetersTab(doc, body);
    else if (state.tab === "compiler") renderCompilerTab(doc, body);
    else if (state.tab === "gate") renderGateTab(doc, body);
    else if (state.tab === "rebuttal") renderRebuttalTab(doc, body);
    else renderOutlineTab(doc, body);

    root.appendChild(body);
    renderActiveModal(doc, root);

    if (pgz && typeof pgz.bindUnifiedZoteroOrbsInDoc === "function") {
      pgz.bindUnifiedZoteroOrbsInDoc(doc, window);
    }
  }

  async function applyLaunchRequest(opts) {
    const req = opts && typeof opts === "object" ? opts : {};
    const api = getApi();
    const rawTab = String(req.tab || req.initialTab || "").toLowerCase();
    if (rawTab && TAB_META[rawTab]) state.tab = rawTab;
    if (req.loadDemo) {
      if (!state.ws.isDemo) toggleDemoWorkspace();
      return;
    }
    if (api) {
      state.ws = await api.loadWorkspace();
      if (req.harvestScope) {
        state.harvestScope = req.harvestScope;
        await api.harvestLibraryEvidence({ scopeMode: req.harvestScope });
        state.ws = await api.loadWorkspace();
      }
      bumpWsRev();
    }
    render();
    if (req.showGuide) openGuideForTab(req.guideTab);
  }

  window.EvidenceLoomUI = {
    async init() {
      const api = getApi();
      const pgz = window.AporiaPipelineGuideZotero || null;
      if (pgz && typeof pgz.bindF4DoctorShortcut === "function") {
        pgz.bindF4DoctorShortcut(document, {
          stageId: "l35",
          sourcePluginId: "zotero-evidence-loom@asstrole",
          sourcePluginName: "Evidence Loom (Zotero)",
        });
      }
      if (api) {
        const savedTheme = String(api.getPref("themeMode", "auto") || "auto");
        state.theme =
          savedTheme === "user:light"
            ? "light"
            : savedTheme === "user:dark"
            ? "dark"
            : detectInitialTheme();
        state.style = String(api.getPref("citationStyle", "apa7") || "apa7");
        state.zoteroFieldCodes = Boolean(api.getPref("zoteroFieldCodes", true));
        state.includeComments = Boolean(api.getPref("includeMarginComments", true));
        state.minGateScore = Number(api.getPref("minGateScore", 80)) || 80;
      }
      try {
        if (window.matchMedia) {
          const mq = window.matchMedia("(prefers-color-scheme: light)");
          if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", () => {
              if (!state._userToggledTheme) {
                state.theme = detectInitialTheme();
                render();
              }
            });
          }
        }
      } catch (_) {}
      const args = window.arguments && window.arguments[0] ? window.arguments[0] : {};
      await applyLaunchRequest(args);
    },
    applyLaunchRequest,
  };
})();

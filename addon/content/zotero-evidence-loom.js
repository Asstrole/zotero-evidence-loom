/* Evidence Loom for Zotero 7–11 — Host Adapter, Zotero Harvester & Suite Integration (MIT)
 * Dual-mode: exports pure helpers via module.exports for Node tests, and initializes
 * Zotero.EvidenceLoom when loaded by addon/bootstrap.js.
 */
/* global Zotero, Services, Components, PathUtils, IOUtils, rootURI, addonID, addonVersion, LoomCore, AporiaIrbShieldCore, AporiaPipelineGuideCore, AporiaPipelineGuideZotero */
(function (root) {
  "use strict";

  const PREF_PREFIX = "extensions.zotero.evidence-loom.";
  const PLUGIN_ID = "zotero-evidence-loom";
  const DEFAULT_VERSION = "1.0.6";
  const MENU_CLASS = "zel-injected-menu";
  const WORKSPACE_FILENAME = "aporia-evidence-loom-workspace.json";
  const IRB_LOCAL_FILENAME = "aporia-irb-shield-local-only.json";

  const loomCore = (function () {
    if (typeof LoomCore !== "undefined" && LoomCore) return LoomCore;
    if (typeof globalThis !== "undefined" && globalThis.EvidenceLoomCore) return globalThis.EvidenceLoomCore;
    if (typeof require === "function") {
      try { return require("./loom-core.js"); } catch (_) {}
    }
    return null;
  })();

  const irbCore = (function () {
    if (typeof AporiaIrbShieldCore !== "undefined" && AporiaIrbShieldCore) return AporiaIrbShieldCore;
    if (typeof require === "function") {
      try { return require("./irb-shield-core.js"); } catch (_) {}
    }
    return null;
  })();

  // ── 1. Pure Host Helpers (unit-testable outside Zotero) ──────────────────

  function safeGetField(item, fieldName) {
    if (!item) return "";
    if (typeof item.getField === "function") {
      try {
        const v = item.getField(fieldName, false, true);
        if (v !== undefined && v !== null) return String(v);
      } catch (_) {
        try {
          const v2 = item.getField(fieldName);
          if (v2 !== undefined && v2 !== null) return String(v2);
        } catch (__) {
          return "";
        }
      }
    }
    if (item[fieldName] !== undefined && item[fieldName] !== null) return String(item[fieldName]);
    return "";
  }

  function extractCitekeyFromItem(item) {
    if (!item) return "";
    const direct = safeGetField(item, "citationKey");
    if (direct) return direct.replace(/^@+/, "");
    const extra = safeGetField(item, "extra");
    const m = /^\s*(?:Citation Key|tex\.ids)\s*:\s*([^\s,;]+)/im.exec(extra);
    if (m) return m[1].replace(/^@+/, "");
    const creators = typeof item.getCreators === "function" ? (item.getCreators() || []) : (item.creators || []);
    const first = creators[0];
    const fam = String((first && (first.lastName || first.name)) || "item").replace(/[^A-Za-z0-9]+/g, "").toLowerCase() || "item";
    const yrM = /\b(1[5-9]\d{2}|20\d{2})\b/.exec(safeGetField(item, "date"));
    return `${fam}${yrM ? yrM[1] : ""}${String(item.key || "").slice(0, 4).toLowerCase()}`;
  }

  function extractAuthorsFromItem(item) {
    if (!item) return [];
    const raw = typeof item.getCreators === "function" ? (item.getCreators() || []) : (item.creators || []);
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (!c) continue;
      if (typeof c === "string") {
        if (loomCore && typeof loomCore.parseAuthorName === "function") out.push(loomCore.parseAuthorName(c));
        else out.push({ family: c, given: "" });
      } else {
        out.push({
          family: String(c.lastName || c.family || c.name || "").trim(),
          given: String(c.firstName || c.given || "").trim(),
        });
      }
    }
    return out.filter((a) => a.family || a.given);
  }

  function mapHexToSlot(hex) {
    const h = String(hex || "").trim().toUpperCase();
    const map = {
      "#FFD400": 1,
      "#F19837": 2,
      "#FF6666": 3,
      "#5FB236": 4,
      "#2EA8E5": 5,
      "#A28AE5": 6,
      "#E56EEE": 7,
      "#AAAAAA": 9,
    };
    return map[h] || 4;
  }

  function mapSlotToStance(slot) {
    const n = Number(slot) || 4;
    if (n === 2 || n === 3) return "contrasting";
    if (n === 6) return "methodological";
    if (n === 1 || n === 4 || n === 5) return "supporting";
    return "neutral";
  }

  function stripNoteHtml(html) {
    return String(html || "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|li|h[1-6]|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractReferencedNoteKey(input) {
    const parts = Array.isArray(input) ? input : [input];
    const patterns = [
      /^znote-([A-Z0-9]{8})$/i,
      /(?:^|[#/\s])zotero\/note\/(?:u|\d+)\/([A-Z0-9]{8})(?:$|[^A-Z0-9])/i,
      /zotero:\/\/note\/(?:u|library|groups\/\d+)\/(?:items\/)?([A-Z0-9]{8})(?:$|[^A-Z0-9])/i,
      /[?&]note=([A-Z0-9]{8})(?:$|[^A-Z0-9])/i,
    ];
    for (let i = 0; i < parts.length; i++) {
      const s = String(parts[i] || "");
      if (!s) continue;
      for (let p = 0; p < patterns.length; p++) {
        const m = patterns[p].exec(s);
        if (m && m[1]) return m[1].toUpperCase();
      }
    }
    return "";
  }

  function validateDocxBytes(bytes) {
    if (!loomCore || typeof loomCore.parseZipEntries !== "function") {
      return { valid: false, error: "LoomCore ZIP reader unavailable." };
    }
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    if (arr.byteLength < 64 || arr[0] !== 0x50 || arr[1] !== 0x4b) {
      return { valid: false, error: "Selected file is not a valid Word .docx ZIP archive." };
    }
    try {
      const entries = loomCore.parseZipEntries(arr);
      const hasWordDoc = entries.some((e) => e && e.name === "word/document.xml");
      if (!hasWordDoc) {
        return { valid: false, error: "Archive does not contain word/document.xml (not a Word .docx document)." };
      }
      return { valid: true, entries };
    } catch (e) {
      return { valid: false, error: "Could not read .docx archive: " + String((e && e.message) || e) };
    }
  }

  /**
   * Harvests normalized Evidence Loom cards directly from an array of Zotero items
   * (PDF annotations, child synthesis notes, and bibliographic abstracts).
   */
  function harvestEvidenceFromZoteroItems(rawItems, opts) {
    if (!loomCore) return [];
    const o = opts && typeof opts === "object" ? opts : {};
    const includeAbstractFallback = o.includeAbstractFallback !== false;
    const list = Array.isArray(rawItems) ? rawItems : [];
    const cards = [];
    const seenNoteKeys = new Set();

    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || it.deleted) continue;
      const isNote = (typeof it.isNote === "function" && it.isNote()) || it.itemType === "note";
      const isAtt = (typeof it.isAttachment === "function" && it.isAttachment()) || it.itemType === "attachment";
      if (isAtt) continue;
      if (isNote) {
        if (it.parentID) continue;
        const nKey = String(it.key || i);
        if (seenNoteKeys.has(nKey)) continue;
        seenNoteKeys.add(nKey);
        const rawHtml = typeof it.getNote === "function" ? it.getNote() : String(it.html || it.note || "");
        const plain = stripNoteHtml(rawHtml);
        if (plain.length < 24) continue;
        const noteTitle = (typeof it.getNoteTitle === "function" && it.getNoteTitle()) || "Standalone Zotero Note";
        cards.push(
          loomCore.normalizeEvidenceItem({
            id: `znote-${nKey}`,
            kind: "note-claim",
            citekey: `note_${String(nKey).toLowerCase()}`,
            authors: [{ family: "Zotero Note", given: "" }],
            year: new Date().getFullYear(),
            workTitle: noteTitle,
            slot: 5,
            stance: "supporting",
            page: "",
            text: plain.slice(0, 420),
            auditStatus: "pass",
            zoteroItemKey: it.key || "",
            sourcePath: `zotero://note/library/items/${nKey}`,
          })
        );
        continue;
      }

      const citekey = extractCitekeyFromItem(it);
      const authors = extractAuthorsFromItem(it);
      const yrM = /\b(1[5-9]\d{2}|20\d{2})\b/.exec(safeGetField(it, "date"));
      const year = yrM ? Number(yrM[1]) : null;
      const workTitle = safeGetField(it, "title") || citekey;
      const containerTitle = safeGetField(it, "publicationTitle") || safeGetField(it, "bookTitle") || "";
      const volume = safeGetField(it, "volume");
      const issue = safeGetField(it, "issue");
      const pages = safeGetField(it, "pages");
      const doi = safeGetField(it, "DOI") || safeGetField(it, "doi");
      const lab = (authors[0] && authors[0].family) ? `${authors[0].family} Lab` : citekey;

      let itemProducedCard = false;

      // Collect Child Notes & Attachments up front so both PDF cards & Note cards cross-link
      const noteList = [];
      if (typeof it.getNotes === "function" && typeof Zotero !== "undefined" && Zotero.Items) {
        try {
          const nIds = it.getNotes() || [];
          for (let n = 0; n < nIds.length; n++) {
            const nObj = typeof nIds[n] === "object" ? nIds[n] : Zotero.Items.get(nIds[n]);
            if (nObj && !nObj.deleted) noteList.push(nObj);
          }
        } catch (_) {}
      } else if (Array.isArray(it.childNotes)) {
        noteList.push(...it.childNotes.filter((n) => n && !n.deleted));
      }
      const primaryNoteKey = (noteList[0] && noteList[0].key) || "";

      // 1. PDF Annotations
      const attList = [];
      if (typeof it.getAttachments === "function" && typeof Zotero !== "undefined" && Zotero.Items) {
        try {
          const attIds = it.getAttachments() || [];
          for (let a = 0; a < attIds.length; a++) {
            const att = typeof attIds[a] === "object" ? attIds[a] : Zotero.Items.get(attIds[a]);
            if (att && !att.deleted) attList.push(att);
          }
        } catch (_) {}
      } else if (Array.isArray(it.attachments)) {
        attList.push(...it.attachments.filter((a) => a && !a.deleted));
      }
      let firstPdfKey = "";
      for (let a = 0; a < attList.length; a++) {
        const cand = attList[a];
        const ct = String(cand.attachmentContentType || safeGetField(cand, "contentType") || "").toLowerCase();
        if (!firstPdfKey && cand.key && (ct.includes("pdf") || typeof cand.getAnnotations === "function")) {
          firstPdfKey = cand.key;
        }
      }

      for (let a = 0; a < attList.length; a++) {
        const att = attList[a];
        if (typeof att.getAnnotations !== "function") continue;
        try {
          const anns = att.getAnnotations() || [];
          for (let k = 0; k < anns.length; k++) {
            const ann = anns[k];
            if (!ann || ann.deleted) continue;
            const text = String(ann.annotationText || "").trim();
            if (!text) continue;
            const slot = mapHexToSlot(ann.annotationColor);
            const page = String(ann.annotationPageLabel || "1");
            const cmt = String(ann.annotationComment || "").trim();
            const linkedNoteKey = extractReferencedNoteKey(cmt) || primaryNoteKey;
            const noteParam = linkedNoteKey ? `&note=${encodeURIComponent(linkedNoteKey)}` : "";
            cards.push(
              loomCore.normalizeEvidenceItem({
                id: `zann-${ann.key || `${it.key || i}-${k}`}`,
                kind: "quote",
                citekey,
                authors,
                year,
                workTitle,
                containerTitle,
                volume,
                issue,
                pages,
                doi,
                lab,
                slot,
                stance: mapSlotToStance(slot),
                page,
                text,
                comment: cmt,
                auditStatus: "pass",
                zoteroItemKey: it.key || "",
                sourcePath: `zotero://open-pdf/library/items/${att.key || "PDF"}?page=${encodeURIComponent(page)}&annotation=${encodeURIComponent(ann.key || "")}${noteParam}`,
              })
            );
            itemProducedCard = true;
          }
        } catch (_) {}
      }

      // 2. Child Notes
      for (let n = 0; n < noteList.length; n++) {
        const nObj = noteList[n];
        if (nObj.key) seenNoteKeys.add(String(nObj.key));
        const rawHtml = typeof nObj.getNote === "function" ? nObj.getNote() : String(nObj.html || nObj.note || "");
        const plain = stripNoteHtml(rawHtml);
        if (plain.length < 24) continue;
        const nKey = nObj.key || `${it.key || i}-${n}`;
        const pdfQuery = firstPdfKey ? `?pdf=${encodeURIComponent(firstPdfKey)}` : "";
        cards.push(
          loomCore.normalizeEvidenceItem({
            id: `znote-${nKey}`,
            kind: "quote",
            citekey,
            authors,
            year,
            workTitle,
            containerTitle,
            volume,
            issue,
            pages,
            doi,
            lab,
            slot: 5,
            stance: "supporting",
            page: "",
            text: plain.slice(0, 420),
            auditStatus: "pass",
            zoteroItemKey: it.key || "",
            sourcePath: `zotero://note/library/items/${nKey}${pdfQuery}`,
          })
        );
        itemProducedCard = true;
      }

      // 3. Fallback to Item Abstract (when enabled for scoped collections / selections / explicit full-library opt-in)
      const abs = safeGetField(it, "abstractNote") || safeGetField(it, "abstract");
      if (includeAbstractFallback && !itemProducedCard && abs.trim().length >= 24) {
        const pdfQuery = firstPdfKey ? `?pdf=${encodeURIComponent(firstPdfKey)}` : "";
        cards.push(
          loomCore.normalizeEvidenceItem({
            id: `zabs-${it.key || i}`,
            kind: "quote",
            citekey,
            authors,
            year,
            workTitle,
            containerTitle,
            volume,
            issue,
            pages,
            doi,
            lab,
            slot: 1,
            stance: "supporting",
            page: "",
            text: abs.trim().slice(0, 420),
            auditStatus: "pass",
            zoteroItemKey: it.key || "",
            sourcePath: `zotero://select/library/items/${it.key || i}${pdfQuery}`,
          })
        );
      }
    }

    return cards;
  }

  // ── 2. Runtime Workspace Persistence & Fail-Closed IRB Scrubbing ─────────

  let _loomWin = null;
  let _prefPaneID = null;
  let _usingMenuManager = false;
  let _menusConsolidated = false;
  let _unsubSuiteRegistry = null;
  const _registeredMenuIds = [];
  const _registeredMenus = [];

  let _workspaceCache = null;
  let _irbFallbackCache = { enabled: false, entries: [] };

  function isDeadWin(w) {
    if (!w) return true;
    try {
      if (Components && Components.utils && typeof Components.utils.isDeadWrapper === "function" && Components.utils.isDeadWrapper(w)) {
        return true;
      }
      return Boolean(w.closed);
    } catch (_) {
      return true;
    }
  }

  function getPref(key, fallback) {
    try {
      if (typeof Zotero !== "undefined" && Zotero.Prefs && typeof Zotero.Prefs.get === "function") {
        const v = Zotero.Prefs.get(PREF_PREFIX + key, true);
        if (v !== undefined && v !== null) return v;
      }
    } catch (_) {}
    return fallback;
  }

  function setPref(key, val) {
    try {
      if (typeof Zotero !== "undefined" && Zotero.Prefs && typeof Zotero.Prefs.set === "function") {
        Zotero.Prefs.set(PREF_PREFIX + key, val, true);
      }
    } catch (_) {}
  }

  function getProfileFilePath(fileName) {
    try {
      if (typeof Zotero !== "undefined" && Zotero.Profile && Zotero.Profile.dir) {
        if (typeof PathUtils !== "undefined" && typeof PathUtils.join === "function") {
          return PathUtils.join(Zotero.Profile.dir, fileName);
        }
        return String(Zotero.Profile.dir).replace(/[\\/]+$/, "") + "/" + fileName;
      }
    } catch (_) {}
    return "";
  }

  let _irbStoreCorruptError = "";

  async function refreshIrbFallbackCache() {
    const fp = getProfileFilePath(IRB_LOCAL_FILENAME);
    if (fp && typeof IOUtils !== "undefined" && typeof IOUtils.readUTF8 === "function") {
      let exists = false;
      try {
        exists = typeof IOUtils.exists === "function" ? await IOUtils.exists(fp) : true;
      } catch (_) {
        exists = false;
      }
      if (exists) {
        let raw = "";
        try {
          raw = await IOUtils.readUTF8(fp);
        } catch (readErr) {
          _irbStoreCorruptError = `Could not read ${IRB_LOCAL_FILENAME}: ${String((readErr && readErr.message) || readErr)}`;
          throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
        }
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch (parseErr) {
          _irbStoreCorruptError = `Malformed JSON in ${IRB_LOCAL_FILENAME} (${String((parseErr && parseErr.message) || parseErr)}).`;
          throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
        }
        if (!parsed || typeof parsed !== "object") {
          _irbStoreCorruptError = `Local IRB Shield file (${IRB_LOCAL_FILENAME}) must contain a JSON object or array.`;
          throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
        }
        if (!Array.isArray(parsed)) {
          if (parsed.enabled !== undefined && typeof parsed.enabled !== "boolean") {
            _irbStoreCorruptError = `Local IRB Shield file (${IRB_LOCAL_FILENAME}) has a non-boolean "enabled" field.`;
            throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
          }
          for (const arrKey of ["entries", "participants", "pseudonyms"]) {
            if (parsed[arrKey] !== undefined && !Array.isArray(parsed[arrKey])) {
              _irbStoreCorruptError = `Local IRB Shield file (${IRB_LOCAL_FILENAME}) has invalid "${arrKey}" structure.`;
              throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
            }
          }
          for (const mapKey of ["realToPseudo", "pseudoToReal"]) {
            if (parsed[mapKey] !== undefined && (!parsed[mapKey] || typeof parsed[mapKey] !== "object" || Array.isArray(parsed[mapKey]))) {
              _irbStoreCorruptError = `Local IRB Shield file (${IRB_LOCAL_FILENAME}) has invalid "${mapKey}" map structure.`;
              throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
            }
          }
        }
        const norm = irbCore && typeof irbCore.normalizePseudonymStore === "function"
          ? irbCore.normalizePseudonymStore(parsed)
          : {
              enabled: Array.isArray(parsed) ? parsed.length > 0 : Boolean(parsed.enabled),
              entries: Array.isArray(parsed) ? parsed : (Array.isArray(parsed.entries) ? parsed.entries : []),
            };
        let rawCount = Array.isArray(parsed) ? parsed.length : 0;
        if (!Array.isArray(parsed)) {
          for (const k of ["entries", "participants", "pseudonyms"]) {
            if (Array.isArray(parsed[k])) rawCount += parsed[k].length;
          }
          for (const k of ["rules", "mappings", "realToPseudo", "pseudoToReal"]) {
            const v = parsed[k];
            if (Array.isArray(v)) rawCount += v.length;
            else if (v && typeof v === "object") rawCount += Object.keys(v).length;
          }
        }
        const explicitlyDisabled = !Array.isArray(parsed) && parsed.enabled === false;
        if (!explicitlyDisabled && rawCount > 0 && (!Array.isArray(norm.entries) || norm.entries.length === 0)) {
          _irbStoreCorruptError = `Local IRB Shield file (${IRB_LOCAL_FILENAME}) defines ${rawCount} mapping(s) with 0 valid pseudonym rules.`;
          throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
        }
        _irbFallbackCache = {
          enabled: explicitlyDisabled ? false : Boolean(norm.enabled || (Array.isArray(norm.entries) && norm.entries.length > 0)),
          entries: Array.isArray(norm.entries) ? norm.entries : [],
        };
        _irbStoreCorruptError = "";
      } else {
        _irbStoreCorruptError = "";
      }
    }
    return _irbFallbackCache;
  }

  function scrubIrbTextSync(text) {
    if (_irbStoreCorruptError) {
      throw new Error("IRB Shield fail-closed: " + _irbStoreCorruptError);
    }
    if (typeof Zotero !== "undefined" && Zotero.QualitativeStudio && typeof Zotero.QualitativeStudio.scrubIrbTextSync === "function") {
      // Also invokes QualitativeStudio's fail-closed check even when text is empty
      const resQs = Zotero.QualitativeStudio.scrubIrbTextSync(String(text ?? ""));
      if (!text) return String(text ?? "");
      return resQs;
    }
    const raw = String(text ?? "");
    if (!raw) return raw;
    if (_irbFallbackCache && (_irbFallbackCache.enabled || (_irbFallbackCache.entries && _irbFallbackCache.entries.length))) {
      if (!irbCore || typeof irbCore.scrubTextWithShield !== "function") {
        throw new Error("IRB Shield is armed in local profile but irb-shield-core.js is unavailable (fail-closed).");
      }
      const res = irbCore.scrubTextWithShield(raw, _irbFallbackCache);
      return typeof res === "string" ? res : String((res && res.text) ?? raw);
    }
    return raw;
  }

  function createEmptyWorkspace() {
    return {
      manuscriptTitle: "Untitled Scholarly Manuscript",
      venueName: "Doctoral Dissertation / Peer-Reviewed Journal",
      outline: loomCore ? loomCore.createOutlineState() : { sections: [] },
      items: [],
      rebuttalCards: [],
      overrides: [],
      isDemo: false,
    };
  }

  let _cachedLoomChronicleReport = null;

  function buildChronicleReportFromWorkspace(ws) {
    const safeWs = ws && typeof ws === "object" ? ws : {};
    const items = Array.isArray(safeWs.items) ? safeWs.items : [];
    const sections = (safeWs.outline && Array.isArray(safeWs.outline.sections)) ? safeWs.outline.sections : [];
    const wovenCount = sections.reduce((acc, s) => acc + ((s.itemIds && s.itemIds.length) || 0), 0);
    const meters = loomCore ? loomCore.computeEpistemicMeters(items, {}) : { readinessScore: 0 };
    const hasActivity = items.length > 0 || wovenCount > 0 || Boolean(safeWs.rebuttalCards && safeWs.rebuttalCards.length > 0);
    const report = {
      level: "L3.5",
      pluginId: PLUGIN_ID,
      pluginName: "Evidence Loom (Zotero)",
      hasRun: hasActivity,
      hasActivity,
      headline: `${sections.length} sections · ${wovenCount}/${items.length} cards woven · Readiness ${meters.readinessScore || 0}/100`,
      summary: `${sections.length} sections · ${wovenCount}/${items.length} cards woven · Readiness ${meters.readinessScore || 0}/100`,
      metrics: {
        sectionCount: sections.length,
        evidenceCards: items.length,
        wovenCards: wovenCount,
        readinessScore: meters.readinessScore || 0,
        rebuttalCards: (safeWs.rebuttalCards || []).length,
      },
    };
    _cachedLoomChronicleReport = report;
    try {
      setPref("chronicleReportJson", JSON.stringify(report));
    } catch (_) {}
    return report;
  }

  async function loadWorkspace() {
    await refreshIrbFallbackCache();
    if (_workspaceCache) return _workspaceCache;
    const fp = getProfileFilePath(WORKSPACE_FILENAME);
    if (fp && typeof IOUtils !== "undefined" && typeof IOUtils.readUTF8 === "function") {
      try {
        const exists = typeof IOUtils.exists === "function" ? await IOUtils.exists(fp) : true;
        if (exists) {
          const parsed = JSON.parse(await IOUtils.readUTF8(fp));
          if (parsed && typeof parsed === "object") {
            _workspaceCache = Object.assign(createEmptyWorkspace(), parsed);
            if (Array.isArray(_workspaceCache.items) && loomCore) {
              _workspaceCache.items = _workspaceCache.items.map((x) => loomCore.normalizeEvidenceItem(x));
            }
            buildChronicleReportFromWorkspace(_workspaceCache);
            return _workspaceCache;
          }
        }
      } catch (_) {}
    }
    _workspaceCache = createEmptyWorkspace();
    buildChronicleReportFromWorkspace(_workspaceCache);
    return _workspaceCache;
  }

  async function saveWorkspace(ws) {
    _workspaceCache = Object.assign(createEmptyWorkspace(), ws || {});
    buildChronicleReportFromWorkspace(_workspaceCache);
    const fp = getProfileFilePath(WORKSPACE_FILENAME);
    if (fp && typeof IOUtils !== "undefined" && typeof IOUtils.writeUTF8 === "function") {
      try {
        const itemCount = Array.isArray(_workspaceCache.items) ? _workspaceCache.items.length : 0;
        const payload = itemCount > 400 ? JSON.stringify(_workspaceCache) : JSON.stringify(_workspaceCache, null, 2);
        await IOUtils.writeUTF8(fp, payload);
      } catch (_) {}
    }
    return _workspaceCache;
  }

  async function harvestLibraryEvidence(opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    if (typeof Zotero === "undefined" || !Zotero.Items) return [];
    const scopeMode = String(o.scopeMode || "notes-highlights");
    const zp = typeof Zotero.getActiveZoteroPane === "function" ? Zotero.getActiveZoteroPane() : null;
    let rawItems = [];
    if (scopeMode === "selection" && zp && typeof zp.getSelectedItems === "function") {
      rawItems = zp.getSelectedItems() || [];
    } else if (scopeMode === "collection" && zp && typeof zp.getSelectedCollection === "function") {
      const col = zp.getSelectedCollection();
      if (col && typeof col.getChildItems === "function") rawItems = col.getChildItems(false) || [];
    }
    if (!rawItems.length && typeof Zotero.Items.getAll === "function") {
      let libID = (Zotero.Libraries && Zotero.Libraries.userLibraryID) || 1;
      try {
        if (zp && typeof zp.getSelectedLibraryIDs === "function") {
          const ids = zp.getSelectedLibraryIDs();
          if (Array.isArray(ids) && ids[0]) libID = ids[0];
        } else if (zp && typeof zp.getSelectedLibraryID === "function") {
          const singleId = zp.getSelectedLibraryID();
          if (singleId) libID = singleId;
        }
      } catch (_) {}
      try {
        rawItems = (await Zotero.Items.getAll(libID, false, false)) || [];
      } catch (_) {}
    }
    const includeAbstractFallback =
      o.includeAbstractFallback !== undefined
        ? Boolean(o.includeAbstractFallback)
        : scopeMode === "selection" || scopeMode === "collection" || scopeMode === "full-library";
    const harvested = harvestEvidenceFromZoteroItems(rawItems, { includeAbstractFallback });
    const ws = await loadWorkspace();
    const assignedIds = new Set();
    for (const sec of (ws.outline && ws.outline.sections) || []) {
      for (const id of sec.itemIds || []) assignedIds.add(id);
    }
    const existingList = (ws.items || []).filter((it) => {
      if (!includeAbstractFallback && String(it.id || "").startsWith("zabs-") && !assignedIds.has(it.id)) {
        return false;
      }
      return true;
    });
    const byId = new Map(existingList.map((it) => [it.id, it]));
    for (let i = 0; i < harvested.length; i++) {
      byId.set(harvested[i].id, harvested[i]);
    }
    ws.items = [...byId.values()];
    await saveWorkspace(ws);
    return harvested;
  }

  async function ingestTriangulatedBlock(blockSpec, opts) {
    const b = blockSpec && typeof blockSpec === "object" ? blockSpec : {};
    const o = opts && typeof opts === "object" ? opts : {};
    if (!loomCore) return { ok: false, error: "LoomCore unavailable." };
    const ws = await loadWorkspace();
    const cks = Array.isArray(b.citekeys) ? b.citekeys : [];
    const primaryCk = cks[0] || String(b.codePath || "triangulation").replace(/[^A-Za-z0-9]+/g, "").toLowerCase() || "triangulation";
    const card = loomCore.normalizeEvidenceItem({
      id: String(b.id || `tri-${Date.now()}`),
      kind: "constellation-bridge",
      citekey: primaryCk,
      authors: [{ family: "Empirical Triangulation", given: "" }],
      year: new Date().getFullYear(),
      workTitle: String(b.title || `Triangulated Synthesis — #${b.codePath || "theme"}`),
      pivot: `#${b.codePath || "theme"} (${b.empiricalCount || 0} quote(s) × ${b.literatureCount || 0} source(s))`,
      slot: 7,
      stance: "supporting",
      text: scrubIrbTextSync(String(b.markdown || "").trim()),
      auditStatus: "pass",
    });
    ws.items = [card, ...(ws.items || []).filter((x) => x.id !== card.id)];
    if (ws.outline && Array.isArray(ws.outline.sections) && ws.outline.sections.length > 0) {
      ws.outline = loomCore.assignEvidenceToSection(ws.outline, card.id, ws.outline.sections[0].id);
    }
    await saveWorkspace(ws);
    if (o.openWindow) {
      openWindow({ parentWin: o.parentWin, initialTab: "outline" });
    }
    return { ok: true, cardId: card.id };
  }

  async function saveDraftAsZoteroNote(markdown, title) {
    if (typeof Zotero === "undefined" || typeof Zotero.Item !== "function") {
      return { ok: false, error: "Zotero runtime unavailable." };
    }
    const cleanMd = scrubIrbTextSync(markdown);
    const esc = cleanMd
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const html = `<div data-schema-version="9"><h1>${String(title || "Evidence Loom Draft").replace(/[<>&]/g, "")}</h1><pre>${esc}</pre></div>`;
    const note = new Zotero.Item("note");
    note.setNote(html);
    const tag = String(getPref("draftNoteTag", "#evidence-loom-draft") || "#evidence-loom-draft");
    note.addTag(tag);
    await note.saveTx();
    return { ok: true, id: note.id, key: note.key };
  }

  async function stageInShareKit(assets, parentWin) {
    const list = Array.isArray(assets) ? assets : [];
    const scrubbed = list.map((a) => Object.assign({}, a, {
      stageId: a.stageId || "l3_5",
      sourceLabel: a.sourceLabel || "Evidence Loom",
      content: typeof a.content === "string" ? scrubIrbTextSync(a.content) : a.content,
    }));
    const targetWin = parentWin || (typeof Zotero !== "undefined" && Zotero.getMainWindow && Zotero.getMainWindow());
    const pgz =
      (targetWin && targetWin.AporiaPipelineGuideZotero) ||
      (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
      (typeof Zotero !== "undefined" && Zotero.AporiaPipelineGuideZotero);
    if (pgz && typeof pgz.stageZoteroShareKitAssets === "function") {
      await pgz.stageZoteroShareKitAssets(targetWin, scrubbed, {
        stageId: "l3_5",
        sourceLabel: "Evidence Loom",
        openShareTab: false,
      });
      return { ok: true, staged: scrubbed.length };
    }
    if (typeof Zotero !== "undefined" && Zotero.TaxonomyTriage && Zotero.TaxonomyTriage.api && typeof Zotero.TaxonomyTriage.api.stageAssetsInShareKit === "function") {
      await Zotero.TaxonomyTriage.api.stageAssetsInShareKit(scrubbed, {
        parentWin: targetWin,
        openShareTab: false,
      });
      return { ok: true, staged: scrubbed.length };
    }
    return { ok: false, error: "Share Kit Cart runtime unavailable." };
  }

  function openDraftInCitationProvenance(draftMarkdown, parentWin, draftLabel) {
    const scrubbed = scrubIrbTextSync(draftMarkdown);
    if (typeof Zotero !== "undefined" && Zotero.CitationProvenance) {
      const cp = Zotero.CitationProvenance;
      const openFn = cp.openAuditWindow || (cp.api && cp.api.openAuditWindow) || cp.openWindow;
      if (typeof openFn === "function") {
        openFn.call(cp.api || cp, {
          parentWin: parentWin || Zotero.getMainWindow?.(),
          draftText: scrubbed,
          draftLabel: String(draftLabel || "Evidence Loom Draft"),
        });
        return { ok: true, routedTo: "zotero-citation-provenance" };
      }
    }
    return { ok: false, error: "Install or enable Citation Provenance (L4) in Zotero to run live quote verification." };
  }

  function getChronicleLevelReport() {
    if (_workspaceCache) return buildChronicleReportFromWorkspace(_workspaceCache);
    if (_cachedLoomChronicleReport) return _cachedLoomChronicleReport;
    try {
      const raw = String(getPref("chronicleReportJson", "") || "");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          _cachedLoomChronicleReport = parsed;
          return parsed;
        }
      }
    } catch (_) {}
    return {
      level: "L3.5",
      pluginId: PLUGIN_ID,
      pluginName: "Evidence Loom (Zotero)",
      hasRun: false,
      hasActivity: false,
      headline: "Open Evidence Loom in Zotero to weave cited evidence cards",
      summary: "Open Evidence Loom in Zotero to weave cited evidence cards",
      metrics: {},
    };
  }

  // ── 3. Window, Preferences, Menus & ResearcherSuiteRegistry ──────────────

  function getSuiteCompanions() {
    const z = typeof Zotero !== "undefined" ? Zotero : {};
    return [
      { layer: "L0", name: "Library Sentinel", active: Boolean(z.LibrarySentinel) },
      { layer: "L1", name: "Taxonomy Note-Taker", active: Boolean(z.TaxonomyNotetaker) },
      { layer: "L1.5", name: "Qualitative Studio", active: Boolean(z.QualitativeStudio) },
      { layer: "L2", name: "Taxonomy Triage", active: Boolean(z.TaxonomyTriage) },
      { layer: "L3", name: "Taxonomy Constellation", active: Boolean(z.TaxonomyConstellation) },
      { layer: "L3.5", name: "Evidence Loom", active: true },
      { layer: "L4", name: "Citation Provenance", active: Boolean(z.CitationProvenance) },
      { layer: "L5", name: "Atelier Organon", active: Boolean(z.AtelierOrganon) },
    ];
  }

  function openWindow(opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    if (_loomWin && !isDeadWin(_loomWin)) {
      try {
        _loomWin.focus();
        if (_loomWin.EvidenceLoomUI && typeof _loomWin.EvidenceLoomUI.applyLaunchRequest === "function") {
          _loomWin.EvidenceLoomUI.applyLaunchRequest(o);
        }
        return _loomWin;
      } catch (_) {
        _loomWin = null;
      }
    }
    if (typeof Services !== "undefined" && Services.wm && typeof Services.wm.getMostRecentWindow === "function") {
      const existing = Services.wm.getMostRecentWindow("zel-loom-window");
      if (existing && !isDeadWin(existing)) {
        _loomWin = existing;
        try {
          existing.focus();
          if (existing.EvidenceLoomUI && typeof existing.EvidenceLoomUI.applyLaunchRequest === "function") {
            existing.EvidenceLoomUI.applyLaunchRequest(o);
          }
          return existing;
        } catch (_) {
          _loomWin = null;
        }
      }
    }
    const hostWin = o.parentWin || (typeof Zotero !== "undefined" && Zotero.getMainWindow && Zotero.getMainWindow()) || null;
    if (!hostWin || typeof hostWin.openDialog !== "function") return null;
    _loomWin = hostWin.openDialog(
      "chrome://evidence-loom/content/loom-window.xhtml",
      "zel-loom-window",
      "chrome,dialog=no,resizable=yes,centerscreen,width=1200,height=800",
      o
    );
    return _loomWin;
  }

  function openCommandCenterOrLoom(win) {
    if (typeof Zotero !== "undefined" && Zotero.TaxonomyTriage && Zotero.TaxonomyTriage.api && typeof Zotero.TaxonomyTriage.api.openCommandCenterWindow === "function") {
      Zotero.TaxonomyTriage.api.openCommandCenterWindow({ parentWin: win || Zotero.getMainWindow?.(), tab: "cockpit" });
      return;
    }
    openWindow({ parentWin: win });
  }

  function openPreferencesPane() {
    try {
      if (typeof Zotero !== "undefined" && Zotero.Utilities && Zotero.Utilities.Internal && typeof Zotero.Utilities.Internal.openPreferences === "function") {
        Zotero.Utilities.Internal.openPreferences(_prefPaneID || (addonID || "zotero-evidence-loom@asstrole"));
      }
    } catch (_) {}
  }

  function resolveZoteroItemByKeyOrId(keyOrId) {
    if (!keyOrId || typeof Zotero === "undefined" || !Zotero.Items) return null;
    if (typeof keyOrId === "number" && Number.isFinite(keyOrId)) {
      try {
        const direct = Zotero.Items.get(keyOrId);
        if (direct && !direct.deleted) return direct;
      } catch (_) {}
    }
    const raw = String(keyOrId || "").trim();
    if (/^\d+$/.test(raw)) {
      try {
        const byNum = Zotero.Items.get(Number(raw));
        if (byNum && !byNum.deleted) return byNum;
      } catch (_) {}
    }
    const km =
      /^znote-([A-Z0-9]{8})$/i.exec(raw) ||
      /^zabs-([A-Z0-9]{8})$/i.exec(raw) ||
      /^([A-Z0-9]{8})$/i.exec(raw) ||
      /items\/([A-Z0-9]{8})/i.exec(raw);
    if (!km || typeof Zotero.Items.getIDFromLibraryAndKey !== "function") return null;
    const key = km[1].toUpperCase();
    const zp = Zotero.getActiveZoteroPane && Zotero.getActiveZoteroPane();
    const candidateLibs = [];
    let activeLib = (Zotero.Libraries && Zotero.Libraries.userLibraryID) || 1;
    try {
      if (zp && typeof zp.getSelectedLibraryIDs === "function") {
        const ids = zp.getSelectedLibraryIDs();
        if (Array.isArray(ids) && ids[0]) activeLib = ids[0];
      } else if (zp && typeof zp.getSelectedLibraryID === "function") {
        const singleId = zp.getSelectedLibraryID();
        if (singleId) activeLib = singleId;
      }
    } catch (_) {}
    candidateLibs.push(activeLib);
    if (Zotero.Libraries && Zotero.Libraries.userLibraryID && !candidateLibs.includes(Zotero.Libraries.userLibraryID)) {
      candidateLibs.push(Zotero.Libraries.userLibraryID);
    }
    if (Zotero.Libraries && typeof Zotero.Libraries.getAll === "function") {
      try {
        for (const lib of Zotero.Libraries.getAll() || []) {
          const lid = lib && (lib.libraryID || lib.id);
          if (lid && !candidateLibs.includes(lid)) candidateLibs.push(lid);
        }
      } catch (_) {}
    }
    for (let i = 0; i < candidateLibs.length; i++) {
      try {
        const id = Zotero.Items.getIDFromLibraryAndKey(candidateLibs[i], key);
        if (id) {
          const item = Zotero.Items.get(id);
          if (item && !item.deleted) return item;
        }
      } catch (_) {}
    }
    return null;
  }

  function extractNoteBlockCandidates(noteItem, excerptText) {
    const candidateSet = new Set();
    const pushCand = (s) => {
      const clean = String(s || "").replace(/\s+/g, " ").trim();
      if (clean.length >= 6) candidateSet.add(clean);
    };
    const rawInput = String(excerptText || "");
    const flat = rawInput.replace(/\s+/g, " ").trim();
    if (noteItem && typeof noteItem.getNote === "function") {
      try {
        const rawHtml = String(noteItem.getNote() || "");
        const blocks = rawHtml
          .replace(/<!--[\s\S]*?-->/g, "")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)>/gi, "\n")
          .replace(/<[^>]+>/g, "")
          .replace(/&nbsp;/gi, " ")
          .replace(/&quot;/gi, '"')
          .replace(/&#39;|&apos;/gi, "'")
          .replace(/&lt;/gi, "<")
          .replace(/&gt;/gi, ">")
          .replace(/&amp;/gi, "&")
          .split(/\r?\n+/)
          .map((ln) => ln.replace(/\s+/g, " ").trim())
          .filter((ln) => ln.length >= 10);
        const lowFlat = flat.toLowerCase();
        for (let i = 0; i < blocks.length; i++) {
          const blk = blocks[i];
          // Prefer the first non-heading block line that appears inside the card's flattened excerpt
          if (i > 0 && lowFlat.includes(blk.slice(0, 24).toLowerCase())) {
            pushCand(blk.slice(0, 64));
            pushCand(blk.split(/[.!?;—–]/)[0].trim().slice(0, 48));
            break;
          }
        }
        if (blocks[0]) pushCand(blocks[0].slice(0, 64));
        if (blocks[1]) pushCand(blocks[1].slice(0, 64));
      } catch (_) {}
    }
    const splitLines = rawInput
      .split(/\r?\n+/)
      .map((ln) => ln.replace(/^#+\s+|^[-*>]\s+/, "").replace(/\s+/g, " ").trim())
      .filter((ln) => ln.length >= 6);
    if (splitLines[1] && splitLines[1].length >= 10) pushCand(splitLines[1].slice(0, 64));
    if (splitLines[0]) pushCand(splitLines[0].slice(0, 64));
    pushCand(flat.slice(0, 64));
    pushCand(flat.slice(0, 36));
    pushCand(flat.split(/[.!?;—–]/)[0].trim().slice(0, 48));
    return Array.from(candidateSet);
  }

  function highlightExcerptInNoteEditor(editorInstance, excerptText, noteItem) {
    if (!editorInstance) return;
    const candidates = extractNoteBlockCandidates(noteItem, excerptText);
    if (!candidates.length) return;
    const attempt = () => {
      try {
        const iw = editorInstance._iframeWindow;
        if (!iw || typeof iw.find !== "function" || !iw.document || !iw.document.body) return false;
        const sel = iw.getSelection && iw.getSelection();
        if (sel && sel.removeAllRanges) sel.removeAllRanges();
        for (let i = 0; i < candidates.length; i++) {
          if (iw.find(candidates[i], false, false, true, false, false, false)) {
            const s2 = iw.getSelection && iw.getSelection();
            const anchorEl = s2 && s2.anchorNode && (s2.anchorNode.nodeType === 1 ? s2.anchorNode : s2.anchorNode.parentElement);
            if (anchorEl && typeof anchorEl.scrollIntoView === "function") {
              anchorEl.scrollIntoView({ block: "center", behavior: "auto" });
            }
            return true;
          }
        }
      } catch (_) {}
      return false;
    };
    const p = editorInstance._initPromise ? Promise.resolve(editorInstance._initPromise) : Promise.resolve();
    p.then(() => {
      if (!attempt()) {
        const hostWin = editorInstance._window || (typeof Zotero !== "undefined" && Zotero.getMainWindow && Zotero.getMainWindow());
        if (hostWin && typeof hostWin.setTimeout === "function") {
          const retryDelays = [120, 320, 650];
          const runRetry = (idx) => {
            if (idx >= retryDelays.length) return;
            hostWin.setTimeout(() => {
              if (!attempt()) runRetry(idx + 1);
            }, retryDelays[idx]);
          };
          runRetry(0);
        }
      }
    }).catch(() => {});
  }

  /**
   * Resolves available Zotero Note & PDF targets for an Evidence Loom card (works on both
   * newly harvested cards and legacy workspace cards without re-harvesting).
   */
  function inspectCardZoteroTargets(card) {
    const out = { noteKey: "", pdfUri: "", itemKey: "" };
    if (!card || typeof card !== "object") return out;
    const sp = String(card.sourcePath || "").trim();
    const cid = String(card.id || "").trim();
    out.noteKey = extractReferencedNoteKey([cid, sp, card.comment]);

    if (sp.startsWith("zotero://open-pdf/")) {
      out.pdfUri = sp;
    } else {
      const pdfM = /[?&]pdf=([A-Z0-9]{8})/i.exec(sp);
      if (pdfM) {
        out.pdfUri = `zotero://open-pdf/library/items/${pdfM[1].toUpperCase()}${card.page ? `?page=${encodeURIComponent(card.page)}` : ""}`;
      }
    }
    if (card.zoteroItemKey) out.itemKey = String(card.zoteroItemKey).toUpperCase();

    if (typeof Zotero !== "undefined" && Zotero.Items) {
      const probe = resolveZoteroItemByKeyOrId(out.noteKey || sp || card.zoteroItemKey || cid);
      if (probe) {
        if (typeof probe.isNote === "function" && probe.isNote()) {
          out.noteKey = out.noteKey || probe.key || "";
          if (!out.pdfUri && probe.parentID) {
            const par = resolveZoteroItemByKeyOrId(probe.parentID);
            if (par) {
              out.itemKey = out.itemKey || par.key || "";
              const attIds = typeof par.getAttachments === "function" ? (par.getAttachments() || []) : [];
              for (let a = 0; a < attIds.length; a++) {
                const att = resolveZoteroItemByKeyOrId(attIds[a]);
                if (att && att.key && String(att.attachmentContentType || "").toLowerCase().includes("pdf")) {
                  out.pdfUri = `zotero://open-pdf/library/items/${att.key}${card.page ? `?page=${encodeURIComponent(card.page)}` : ""}`;
                  break;
                }
              }
            }
          }
        } else {
          const par = (typeof probe.isAttachment === "function" && probe.isAttachment() && probe.parentID)
            ? resolveZoteroItemByKeyOrId(probe.parentID)
            : probe;
          if (par) {
            out.itemKey = out.itemKey || par.key || "";
            if (!out.noteKey && typeof par.getNotes === "function") {
              const nIds = par.getNotes() || [];
              for (let n = 0; n < nIds.length; n++) {
                const nObj = resolveZoteroItemByKeyOrId(nIds[n]);
                if (nObj && (typeof nObj.isNote !== "function" || nObj.isNote())) {
                  out.noteKey = nObj.key || "";
                  break;
                }
              }
            }
            if (!out.pdfUri && typeof par.getAttachments === "function") {
              const attIds = par.getAttachments() || [];
              for (let a = 0; a < attIds.length; a++) {
                const att = resolveZoteroItemByKeyOrId(attIds[a]);
                if (att && att.key && String(att.attachmentContentType || "").toLowerCase().includes("pdf")) {
                  out.pdfUri = `zotero://open-pdf/library/items/${att.key}${card.page ? `?page=${encodeURIComponent(card.page)}` : ""}`;
                  break;
                }
              }
            }
          }
        }
      }
    }
    return out;
  }

  async function openZoteroNote(target, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    if (typeof Zotero === "undefined") return false;
    const openInWindow = Boolean(o.openInWindow);
    const excerptText = String(o.excerptText || (typeof target === "object" && target.text) || "");

    let noteItem = null;
    if (typeof target === "object") {
      const info = inspectCardZoteroTargets(target);
      if (info.noteKey) noteItem = resolveZoteroItemByKeyOrId(info.noteKey);
      if (!noteItem && target.key) noteItem = resolveZoteroItemByKeyOrId(target.key);
    } else {
      const cand = resolveZoteroItemByKeyOrId(extractReferencedNoteKey(target) || target);
      if (cand && typeof cand.isNote === "function" && cand.isNote()) noteItem = cand;
      else if (cand && typeof cand.getNotes === "function") {
        const nIds = cand.getNotes() || [];
        if (nIds.length) noteItem = resolveZoteroItemByKeyOrId(nIds[0]);
      }
    }

    const mainWin = Zotero.getMainWindow && Zotero.getMainWindow();
    const zp = Zotero.getActiveZoteroPane && Zotero.getActiveZoteroPane();
    if (!noteItem || (typeof noteItem.isNote === "function" && !noteItem.isNote())) {
      const fallback = typeof target === "object"
        ? resolveZoteroItemByKeyOrId(target.zoteroItemKey || target.sourcePath || target.id)
        : resolveZoteroItemByKeyOrId(target);
      if (fallback && zp && typeof zp.selectItem === "function") {
        await zp.selectItem(fallback.id);
        if (mainWin && typeof mainWin.focus === "function") mainWin.focus();
        return true;
      }
      return false;
    }

    try {
      if (openInWindow) {
        if (Zotero.Notes && Array.isArray(Zotero.Notes._editorInstances)) {
          const existingSecondary = Zotero.Notes._editorInstances.find(
            (r) => r && r.itemID === noteItem.id && r._window && r._window !== mainWin && !r._window.closed
          );
          if (existingSecondary) {
            if (existingSecondary._window.Zotero_Tabs && existingSecondary.tabID) {
              existingSecondary._window.Zotero_Tabs.select(existingSecondary.tabID, true);
            }
            existingSecondary._window.focus();
            highlightExcerptInNoteEditor(existingSecondary, excerptText, noteItem);
            return true;
          }
        }
        if (zp && typeof zp.findNoteWindow === "function") {
          const legacyWin = zp.findNoteWindow(noteItem.id);
          if (legacyWin && !legacyWin.closed) {
            legacyWin.focus();
            return true;
          }
        }
        if (typeof Zotero.openMainWindow === "function") {
          const noteTitle = typeof noteItem.getNoteTitle === "function" ? noteItem.getNoteTitle() : "";
          const newWin = Zotero.openMainWindow({
            noteTabState: { itemID: noteItem.id, title: noteTitle },
          });
          if (newWin) {
            Promise.resolve()
              .then(async () => {
                if (newWin.document && newWin.document.readyState !== "complete") {
                  await new Promise((res) => newWin.addEventListener("load", res, { once: true }));
                }
                if (newWin.ZoteroPane && newWin.ZoteroPane.loadedPromise) {
                  await newWin.ZoteroPane.loadedPromise;
                }
                if (newWin.Zotero_Tabs && newWin.Zotero_Tabs.getLoadPromise && newWin.Zotero_Tabs.selectedID) {
                  await newWin.Zotero_Tabs.getLoadPromise(newWin.Zotero_Tabs.selectedID);
                }
                const ed = Zotero.Notes && Array.isArray(Zotero.Notes._editorInstances)
                  ? Zotero.Notes._editorInstances.find((r) => r && r.itemID === noteItem.id && r._window === newWin)
                  : null;
                if (ed) highlightExcerptInNoteEditor(ed, excerptText, noteItem);
                if (typeof newWin.focus === "function") newWin.focus();
              })
              .catch(() => {});
            return true;
          }
        }
        if (Zotero.Notes && typeof Zotero.Notes.open === "function") {
          const ed = await Zotero.Notes.open(noteItem.id, undefined, { openInWindow: true });
          highlightExcerptInNoteEditor(ed, excerptText);
          return true;
        }
        if (zp && typeof zp.openNoteWindow === "function") {
          zp.openNoteWindow(noteItem.id);
          return true;
        }
      }

      if (Zotero.Notes && typeof Zotero.Notes.open === "function") {
        const ed = await Zotero.Notes.open(noteItem.id, undefined, {
          openInWindow: false,
          window: mainWin || undefined,
        });
        if (mainWin && typeof mainWin.focus === "function") mainWin.focus();
        highlightExcerptInNoteEditor(ed, excerptText);
        return true;
      }
      if (zp && typeof zp.openNote === "function") {
        await zp.openNote(noteItem.id, { openInWindow: false });
        if (mainWin && typeof mainWin.focus === "function") mainWin.focus();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function openZoteroUri(uri, opts) {
    const s = String(uri || "").trim();
    const o = opts && typeof opts === "object" ? opts : {};
    const openInWindow = Boolean(o.openInWindow);
    if (!s || typeof Zotero === "undefined") return false;
    try {
      if (s.startsWith("zotero://note/")) {
        void openZoteroNote(s, o);
        return true;
      }
      if (s.startsWith("zotero://select/")) {
        const item = resolveZoteroItemByKeyOrId(s);
        if (item) {
          if ((typeof item.isNote === "function" && item.isNote()) || o.preferNote) {
            void openZoteroNote(item, o);
            return true;
          }
          const zp = Zotero.getActiveZoteroPane && Zotero.getActiveZoteroPane();
          if (zp && typeof zp.selectItem === "function") {
            zp.selectItem(item.id);
            const mainWin = Zotero.getMainWindow && Zotero.getMainWindow();
            if (mainWin && typeof mainWin.focus === "function") mainWin.focus();
            return true;
          }
        }
      }
      if (s.startsWith("zotero://open-pdf/") && Zotero.Reader && typeof Zotero.Reader.open === "function") {
        const attItem = resolveZoteroItemByKeyOrId(s);
        const pm = /[?&]page=([^&]+)/i.exec(s);
        const am = /[?&]annotation=([^&]+)/i.exec(s);
        if (attItem && attItem.id) {
          const location = {};
          if (pm) location.pageIndex = Math.max(0, (parseInt(decodeURIComponent(pm[1]), 10) || 1) - 1);
          if (am) location.annotationID = decodeURIComponent(am[1]);
          const hasLoc = Object.keys(location).length > 0;
          const mainWin = Zotero.getMainWindow && Zotero.getMainWindow();
          if (openInWindow && typeof Zotero.Reader._openInNewWindow === "function") {
            void Zotero.Reader._openInNewWindow(attItem, {
              location: hasLoc ? location : undefined,
            });
            return true;
          }
          void Zotero.Reader.open(
            attItem.id,
            hasLoc ? location : undefined,
            {
              openInWindow,
              window: !openInWindow && mainWin ? mainWin : undefined,
              annotationKey: am ? decodeURIComponent(am[1]) : undefined,
            }
          );
          if (!openInWindow && mainWin && typeof mainWin.focus === "function") mainWin.focus();
          return true;
        }
      }
      if (typeof Zotero.launchURL === "function") {
        Zotero.launchURL(s);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function isMenuConsolidated() {
    return Boolean(
      getPref("consolidateMenus", true) &&
      typeof Zotero !== "undefined" &&
      Zotero.TaxonomyTriage
    );
  }

  function unregisterMenusViaManager() {
    if (typeof Zotero !== "undefined" && Zotero.MenuManager && typeof Zotero.MenuManager.unregisterMenu === "function") {
      while (_registeredMenuIds.length) {
        const id = _registeredMenuIds.pop();
        try { Zotero.MenuManager.unregisterMenu(id); } catch (_) {}
      }
    }
    _usingMenuManager = false;
  }

  function registerMenusViaManager() {
    if (typeof Zotero === "undefined" || !Zotero.MenuManager || typeof Zotero.MenuManager.registerMenu !== "function") {
      return false;
    }
    unregisterMenusViaManager();
    const pid = typeof addonID !== "undefined" ? addonID : "zotero-evidence-loom@asstrole";
    const iconUrl = (typeof rootURI === "string" ? rootURI : "chrome://evidence-loom/") + "content/icons/icon.svg";
    try {
      const m1 = Zotero.MenuManager.registerMenu({
        menuID: "zel-tools-menu",
        pluginID: pid,
        target: "main/menubar/tools",
        menus: [
          {
            menuType: "menuitem",
            l10nID: "evidence-loom-tools-open",
            icon: iconUrl,
            onCommand: () => openWindow({ parentWin: Zotero.getMainWindow?.() }),
          },
          {
            menuType: "menuitem",
            l10nID: "evidence-loom-tools-demo",
            icon: iconUrl,
            onCommand: () => openWindow({ parentWin: Zotero.getMainWindow?.(), loadDemo: true }),
          },
          {
            menuType: "menuitem",
            l10nID: "evidence-loom-tools-settings",
            onCommand: () => openPreferencesPane(),
          },
        ],
      });
      if (m1) _registeredMenuIds.push(m1);

      if (!isMenuConsolidated()) {
        const m2 = Zotero.MenuManager.registerMenu({
          menuID: "zel-item-menu",
          pluginID: pid,
          target: "main/library/item",
          menus: [
            {
              menuType: "menuitem",
              l10nID: "evidence-loom-item-open",
              icon: iconUrl,
              onCommand: () => openWindow({ parentWin: Zotero.getMainWindow?.(), harvestScope: "selection" }),
            },
          ],
        });
        if (m2) _registeredMenuIds.push(m2);

        const m3 = Zotero.MenuManager.registerMenu({
          menuID: "zel-collection-menu",
          pluginID: pid,
          target: "main/library/collection",
          menus: [
            {
              menuType: "menuitem",
              l10nID: "evidence-loom-collection-open",
              icon: iconUrl,
              onCommand: () => openWindow({ parentWin: Zotero.getMainWindow?.(), harvestScope: "collection" }),
            },
          ],
        });
        if (m3) _registeredMenuIds.push(m3);
      }

      _usingMenuManager = _registeredMenuIds.length > 0;
      return _usingMenuManager;
    } catch (_) {
      unregisterMenusViaManager();
      return false;
    }
  }

  function addXulMenu(doc, popupId, menuId, label, onCommand) {
    const popup = doc && typeof doc.getElementById === "function" ? doc.getElementById(popupId) : null;
    if (!popup || typeof doc.createXULElement !== "function") return;
    const mi = doc.createXULElement("menuitem");
    mi.setAttribute("id", menuId);
    mi.setAttribute("class", MENU_CLASS);
    mi.setAttribute("label", label);
    mi.addEventListener("command", onCommand);
    popup.appendChild(mi);
    _registeredMenus.push({ doc, el: mi });
  }

  function registerMenusOnWindow(win) {
    const doc = win && win.document;
    if (!doc) return;
    addXulMenu(doc, "menu_ToolsPopup", "zel-xul-tools-open", "Evidence Loom: Open Manuscript & R&R Studio…", () => openWindow({ parentWin: win }));
    if (!isMenuConsolidated()) {
      addXulMenu(doc, "zotero-itemmenu", "zel-xul-item-open", "Evidence Loom: Weave Selected Item(s) into Manuscript…", () =>
        openWindow({ parentWin: win, harvestScope: "selection" })
      );
      addXulMenu(doc, "zotero-collectionmenu", "zel-xul-col-open", "Evidence Loom: Open Manuscript Loom on Collection…", () =>
        openWindow({ parentWin: win, harvestScope: "collection" })
      );
    }
  }

  async function registerPrefPane() {
    if (typeof Zotero === "undefined" || !Zotero.PreferencePanes || typeof Zotero.PreferencePanes.register !== "function") return;
    try {
      const base = typeof rootURI === "string" ? rootURI : "chrome://evidence-loom/";
      _prefPaneID = await Zotero.PreferencePanes.register({
        pluginID: typeof addonID !== "undefined" ? addonID : "zotero-evidence-loom@asstrole",
        src: base + "content/preferences.xhtml",
        scripts: [
          base + "content/pipeline-guide-core.js",
          base + "content/pipeline-guide-zotero.js",
          base + "content/preferences.js",
        ],
        stylesheets: [
          base + "content/preferences.css",
          base + "content/pipeline-guide-zotero.css",
        ],
        label: "Evidence Loom",
        image: base + "content/icons/icon.svg",
      });
    } catch (e) {
      try { Zotero.logError(e); } catch (_) {}
    }
  }

  function ensureResearcherSuiteRegistry(host) {
    if (!host) return null;
    if (!host.ResearcherSuiteRegistry) {
      const plugins = new Map();
      const subs = new Set();
      host.ResearcherSuiteRegistry = {
        registerPlugin(spec) {
          if (!spec || !spec.id) return;
          plugins.set(spec.id, spec);
          subs.forEach((fn) => { try { fn("register", spec); } catch (_) {} });
        },
        unregisterPlugin(id) {
          plugins.delete(id);
          subs.forEach((fn) => { try { fn("unregister", { id }); } catch (_) {} });
        },
        getPlugin(id) { return plugins.get(id) || null; },
        listPlugins() { return [...plugins.values()]; },
        subscribe(fn) {
          if (typeof fn !== "function") return () => {};
          subs.add(fn);
          return () => subs.delete(fn);
        },
      };
    }
    return host.ResearcherSuiteRegistry;
  }

  function syncConsolidatedMenus() {
    const next = isMenuConsolidated();
    if (next === _menusConsolidated && (_usingMenuManager || _registeredMenus.length > 0)) return;
    _menusConsolidated = next;
    unregisterMenusViaManager();
    for (let i = 0; i < _registeredMenus.length; i++) {
      try { _registeredMenus[i].el.remove(); } catch (_) {}
    }
    _registeredMenus.length = 0;
    if (!registerMenusViaManager()) {
      for (const w of (typeof Zotero !== "undefined" && Zotero.getMainWindows?.()) || []) {
        registerMenusOnWindow(w);
      }
    }
  }

  function registerWithSuiteRegistry() {
    if (typeof Zotero === "undefined") return;
    const reg = ensureResearcherSuiteRegistry(Zotero);
    if (reg && typeof reg.registerPlugin === "function") {
      reg.registerPlugin({
        id: PLUGIN_ID,
        name: "Evidence Loom",
        layer: 3.5,
        version: typeof addonVersion !== "undefined" ? addonVersion : DEFAULT_VERSION,
        getHealth: () => ({
          id: PLUGIN_ID,
          active: true,
          version: typeof addonVersion !== "undefined" ? addonVersion : DEFAULT_VERSION,
          citationStyle: getPref("citationStyle", "apa7"),
        }),
        openWindow,
        ingestTriangulatedBlock,
        getChronicleLevelReport,
        getActions: () => [
          {
            id: "open-evidence-loom",
            label: "Open Evidence Loom (Manuscript & R&R Studio)…",
            run: (win) => openWindow({ parentWin: win || Zotero.getMainWindow?.() }),
          },
          {
            id: "open-evidence-loom-rebuttal",
            label: "Open R&R Point-by-Point Rebuttal Studio…",
            run: (win) => openWindow({ parentWin: win || Zotero.getMainWindow?.(), initialTab: "rebuttal" }),
          },
        ],
      });
    }
    if (reg && typeof reg.subscribe === "function" && !_unsubSuiteRegistry) {
      _unsubSuiteRegistry = reg.subscribe((_ev, detail) => {
        if (!detail || detail.id !== PLUGIN_ID) syncConsolidatedMenus();
      });
    }
  }

  const publicApi = {
    PLUGIN_ID,
    DEFAULT_VERSION,
    version: typeof addonVersion !== "undefined" ? addonVersion : DEFAULT_VERSION,
    loomCore,
    irbCore,
    extractCitekeyFromItem,
    extractAuthorsFromItem,
    validateDocxBytes,
    harvestEvidenceFromZoteroItems,
    harvestLibraryEvidence,
    getPref,
    setPref,
    loadWorkspace,
    saveWorkspace,
    ingestTriangulatedBlock,
    scrubIrbTextSync,
    refreshIrbFallbackCache,
    getIrbStoreError: () => _irbStoreCorruptError,
    saveDraftAsZoteroNote,
    stageInShareKit,
    openDraftInCitationProvenance,
    getChronicleLevelReport,
    getSuiteCompanions,
    openWindow,
    openCommandCenterOrLoom,
    openPreferencesPane,
    extractReferencedNoteKey,
    inspectCardZoteroTargets,
    openZoteroNote,
    openZoteroUri,
    hooks: {
      async onStartup() {
        try {
          await refreshIrbFallbackCache();
        } catch (e) {
          try { Zotero.logError(e); } catch (_) {}
        }
        await registerPrefPane();
        for (const win of Zotero.getMainWindows()) {
          win?.MozXULElement?.insertFTLIfNeeded?.("evidence-loom.ftl");
        }
        _menusConsolidated = isMenuConsolidated();
        if (!registerMenusViaManager()) {
          for (const win of Zotero.getMainWindows()) {
            registerMenusOnWindow(win);
          }
        }
        registerWithSuiteRegistry();
        try {
          const pgz = (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero;
          pgz?.registerAporiaLocalBridgeOwner?.(Zotero, {
            ownerId: typeof addonID !== "undefined" ? addonID : "zotero-evidence-loom@asstrole",
            addonVersion: typeof addonVersion !== "undefined" ? addonVersion : DEFAULT_VERSION,
          });
        } catch (_) {}
      },
      async onMainWindowLoad(win) {
        win?.MozXULElement?.insertFTLIfNeeded?.("evidence-loom.ftl");
        if (!_usingMenuManager) registerMenusOnWindow(win);
        try {
          const pgz =
            win?.AporiaPipelineGuideZotero ||
            (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null) ||
            Zotero?.AporiaPipelineGuideZotero;
          if (pgz && typeof pgz.bindF4DoctorShortcut === "function" && win?.document) {
            pgz.bindF4DoctorShortcut(win, win.document, {
              cssUri: "chrome://evidence-loom/content/pipeline-guide-zotero.css",
              stageId: "l35",
              sourcePluginId: "zotero-evidence-loom@asstrole",
              sourcePluginName: "Evidence Loom (Zotero)",
            });
          }
          if (pgz && typeof pgz.ensureZoteroSuiteStatusBar === "function" && win?.document) {
            pgz.ensureZoteroSuiteStatusBar(win, win.document);
          }
        } catch (_) {}
      },
      async onMainWindowUnload(win) {
        try {
          const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
          pg?.teardownZoteroWindowOverlays?.(win);
        } catch (_) {}
        for (let i = _registeredMenus.length - 1; i >= 0; i--) {
          if (_registeredMenus[i].doc === win.document) {
            try { _registeredMenus[i].el.remove(); } catch (_) {}
            _registeredMenus.splice(i, 1);
          }
        }
      },
      async onShutdown() {
        _menusConsolidated = false;
        if (typeof _unsubSuiteRegistry === "function") {
          try { _unsubSuiteRegistry(); } catch (_) {}
          _unsubSuiteRegistry = null;
        }
        unregisterMenusViaManager();
        for (let i = 0; i < _registeredMenus.length; i++) {
          try { _registeredMenus[i].el.remove(); } catch (_) {}
        }
        _registeredMenus.length = 0;
        if (_loomWin && !isDeadWin(_loomWin)) {
          try { _loomWin.close(); } catch (_) {}
          _loomWin = null;
        }
        for (const win of Zotero.getMainWindows?.() || []) {
          try {
            const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
            pg?.teardownZoteroWindowOverlays?.(win);
          } catch (_) {}
        }
        if (_prefPaneID && Zotero.PreferencePanes && typeof Zotero.PreferencePanes.unregister === "function") {
          try { Zotero.PreferencePanes.unregister(_prefPaneID); } catch (_) {}
          _prefPaneID = null;
        }
        try {
          const pgz = (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero;
          pgz?.unregisterAporiaLocalBridgeOwner?.(Zotero, typeof addonID !== "undefined" ? addonID : "zotero-evidence-loom@asstrole");
        } catch (_) {}
        if (Zotero.ResearcherSuiteRegistry && typeof Zotero.ResearcherSuiteRegistry.unregisterPlugin === "function") {
          try { Zotero.ResearcherSuiteRegistry.unregisterPlugin(PLUGIN_ID); } catch (_) {}
        }
      },
    },
  };

  publicApi.api = publicApi;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = publicApi;
  }
  if (typeof Zotero !== "undefined" && Zotero) {
    Zotero.EvidenceLoom = publicApi;
  } else if (root) {
    root.ZoteroEvidenceLoom = publicApi;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);

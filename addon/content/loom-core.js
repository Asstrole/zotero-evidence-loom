/* Evidence Loom Core Engine (MIT) — pure JS, zero DOM, zero Node built-ins, zero lookbehinds. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EvidenceLoomCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function () {
  "use strict";

  const _AA_FM_FALLBACK_DEFAULTS = {
    citekey: ["citekey", "citationKey", "citation-key", "citation_key", "aporia_citekey"],
    zoteroKey: ["zotero-key", "zotero_key", "aporia_zotero_key"],
    readingTier: ["reading_tier", "aporia_reading_tier", "tpt_reading_tier"],
    thesis: ["thesis", "aporia_thesis", "tpt_thesis"],
    methods: ["methods", "aporia_methods", "tpt_methods"],
    findingsCount: ["findings_count", "aporia_findings_count", "tpt_findings_count"],
    verifiedCount: ["verified_count", "aporia_verified_count", "tpt_verified_count"],
    slotsUsed: ["slots_used", "aporia_slots_used", "tpt_slots_used", "tpt_slots_covered"],
    lensAlignment: ["lens_alignment", "aporia_lens_alignment", "tpt_lens_alignment"],
    openGaps: ["open_gaps", "aporia_open_gaps", "tpt_open_gaps", "tct_open_gaps"],
    visualBook: ["visual_book", "aporia_visual_book", "tpt_visual_book"],
    slideDeck: ["slide_deck", "aporia_slide_deck", "tpt_slide_deck"],
    cluster: ["cluster", "aporia_cluster", "tct_cluster"],
    studyDesign: ["study_design", "aporia_study_design", "tct_design"],
    sampleN: ["sample_n", "aporia_sample_n", "tct_sample_n"],
    maverick: ["maverick", "aporia_maverick", "tct_maverick"],
    stance: ["stance", "aporia_stance", "tct_stance"],
    auditStatus: ["audit_status", "aporia_audit_status", "tct_audit", "tpt_audit_health", "audit_health"],
    auditScore: ["audit_score", "aporia_audit_score", "tct_audit_score"],
    auditDate: ["audit_date", "aporia_audit_date", "tct_audit_date"],
  };

  function _aaResolveFmKey(fieldId, overrideMap) {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.AporiaPipelineGuideCore && typeof g.AporiaPipelineGuideCore.resolveFrontmatterKey === "function") {
      return g.AporiaPipelineGuideCore.resolveFrontmatterKey(fieldId, overrideMap);
    }
    const mapSrc = overrideMap || (g && g.__aporiaFrontmatterPropertyMap);
    const keysObj = mapSrc && typeof mapSrc === "object" ? (mapSrc.keys && typeof mapSrc.keys === "object" ? mapSrc.keys : mapSrc) : null;
    if (keysObj && typeof keysObj[fieldId] === "string" && keysObj[fieldId].trim()) {
      return keysObj[fieldId].trim();
    }
    const list = _AA_FM_FALLBACK_DEFAULTS[fieldId];
    return (list && list[0]) || fieldId;
  }

  function _aaListFmKeys(fieldId, overrideMap) {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.AporiaPipelineGuideCore && typeof g.AporiaPipelineGuideCore.listFrontmatterCandidateKeys === "function") {
      return g.AporiaPipelineGuideCore.listFrontmatterCandidateKeys(fieldId, overrideMap);
    }
    const active = _aaResolveFmKey(fieldId, overrideMap);
    const base = _AA_FM_FALLBACK_DEFAULTS[fieldId] || [fieldId];
    const out = [active];
    for (let i = 0; i < base.length; i++) {
      if (out.indexOf(base[i]) === -1) out.push(base[i]);
    }
    return out;
  }

  function _aaReadFm(fmObj, fieldId, overrideMap) {
    if (!fmObj || typeof fmObj !== "object") return undefined;
    const cands = _aaListFmKeys(fieldId, overrideMap);
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i];
      if (Object.prototype.hasOwnProperty.call(fmObj, k)) {
        const v = fmObj[k];
        if (v !== undefined && v !== null && v !== "") return v;
      }
    }
    return undefined;
  }


  // ── Constants & Canonical Defaults ───────────────────────────────────────────

  const SENTINEL_CMT_START = "\uE001LOOMCMT:";
  const SENTINEL_CMT_END = "\uE002";
  const SENTINEL_CITE_START = "\uE003LOOMCITE:";
  const SENTINEL_CITE_END = "\uE004";
  const SENTINEL_CODE_START = "\uE005LOOMCODE:";
  const SENTINEL_CODE_END = "\uE006";

  const DEFAULT_TAXONOMY_SLOTS = [
    { num: 1, id: "yellow", hex: "#FFD400", name: "Yellow", label: "Noteworthy, Emphasis, Directives", dot: "\u25CF" },
    { num: 2, id: "orange", hex: "#F19837", name: "Orange", label: "Questions, Ethics, Conflict, Doubt", dot: "\u25CF" },
    { num: 3, id: "red", hex: "#FF6666", name: "Red", label: "Consequential Emphasis, Imperatives", dot: "\u25CF" },
    { num: 4, id: "green", hex: "#5FB236", name: "Green", label: "Results, Findings, Outcomes", dot: "\u25CF" },
    { num: 5, id: "blue", hex: "#2EA8E5", name: "Blue", label: "Framework, Theories, Concepts", dot: "\u25CF" },
    { num: 6, id: "violet", hex: "#9956BE", name: "Deep Violet", label: "Purpose, Methods, Procedures", dot: "\u25CF" },
    { num: 7, id: "magenta", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research", dot: "\u25CF" },
    { num: 8, id: "gray", hex: "#7E8386", name: "Slate Gray", label: "Literature Context, Abstracts", dot: "\u25CF" },
    { num: 9, id: "white", hex: "#FFFFFF", name: "Pure White", label: "Standout Emphasis", dot: "\u25CF" },
  ];

  const DEFAULT_OUTLINE_SECTIONS = [
    {
      id: "sec-2-1",
      code: "\u00A72.1",
      heading: "Theoretical Foundations & Scope",
      description: "Anchor conceptual definitions, core frameworks, and analytical boundaries.",
      objectiveId: "OBJ-1",
      slotNum: 5,
      prose: "",
      itemIds: [],
    },
    {
      id: "sec-2-2",
      code: "\u00A72.2",
      heading: "Empirical Evidence & Convergent Findings",
      description: "Synthesize replicated empirical outcomes and primary evidentiary claims.",
      objectiveId: "OBJ-2",
      slotNum: 4,
      prose: "",
      itemIds: [],
    },
    {
      id: "sec-2-3",
      code: "\u00A72.3",
      heading: "Dialectical Tensions & Competing Views",
      description: "Juxtapose contradictory findings, normative debates, and boundary failures.",
      objectiveId: "OBJ-3",
      slotNum: 2,
      prose: "",
      itemIds: [],
    },
    {
      id: "sec-2-4",
      code: "\u00A72.4",
      heading: "Methodological Traditions & Limitations",
      description: "Compare study designs, sampling protocols, and instrument limitations.",
      objectiveId: "OBJ-4",
      slotNum: 6,
      prose: "",
      itemIds: [],
    },
    {
      id: "sec-2-5",
      code: "\u00A72.5",
      heading: "Open Gaps & Synthesis Bridges",
      description: "Highlight unresolved questions and structural bridges motivating this study.",
      objectiveId: "OBJ-5",
      slotNum: 7,
      prose: "",
      itemIds: [],
    },
  ];

  const AUDIT_SEVERITY = {
    retracted: 4,
    concern: 3,
    "preprint-upgraded": 2,
    warn: 1,
    pass: 0,
    unknown: -1,
  };

  const VALID_STANCES = ["supporting", "contrasting", "methodological", "neutral"];
  const VALID_KINDS = ["quote", "dialectical-pair", "constellation-bridge", "note-claim"];

  // ── Pure-JS Utilities ────────────────────────────────────────────────────────

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function roundTo(num, decimals) {
    const d = decimals == null ? 2 : decimals;
    const f = Math.pow(10, d);
    return Math.round(num * f) / f;
  }

  function cleanStr(val) {
    return val == null ? "" : String(val).replace(/\s+/g, " ").trim();
  }

  function normalizeCitekey(raw) {
    return String(raw || "")
      .trim()
      .replace(/^@+/, "")
      .replace(/[,;:\s]+$/g, "")
      .replace(/\s+/g, "_");
  }

  function parseYear(raw) {
    if (raw == null || raw === "") return null;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      const y = Math.floor(raw);
      return y >= 1400 && y <= 2150 ? y : null;
    }
    const m = /(1[4-9]\d{2}|20\d{2}|21\d{2})/.exec(String(raw));
    return m ? Number(m[1]) : null;
  }

  function parseAuthorName(raw) {
    if (!raw) return null;
    if (typeof raw === "object") {
      if (raw.family || raw.given) {
        return {
          family: cleanStr(raw.family || ""),
          given: cleanStr(raw.given || ""),
          literal: cleanStr(raw.literal || ""),
        };
      }
      if (raw.literal) {
        return { family: "", given: "", literal: cleanStr(raw.literal) };
      }
      if (raw.lastName || raw.firstName) {
        return {
          family: cleanStr(raw.lastName || ""),
          given: cleanStr(raw.firstName || ""),
          literal: "",
        };
      }
      return null;
    }
    const s = cleanStr(raw).replace(/^\[\[/, "").replace(/\]\]$/, "");
    if (!s) return null;
    if (s.includes(",")) {
      const idx = s.indexOf(",");
      const family = cleanStr(s.slice(0, idx));
      const given = cleanStr(s.slice(idx + 1));
      return { family, given, literal: "" };
    }
    const parts = s.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return { family: parts[0], given: "", literal: "" };
    }
    const family = parts[parts.length - 1];
    const given = parts.slice(0, -1).join(" ");
    return { family, given, literal: "" };
  }

  function parseAuthorList(raw) {
    if (!raw) return [];
    let list = [];
    if (Array.isArray(raw)) {
      list = raw;
    } else if (typeof raw === "string") {
      const s = raw.trim();
      if (!s) return [];
      if (s.includes(";")) {
        list = s.split(";");
      } else if (/\s+and\s+/i.test(s) || /\s*&\s*/.test(s)) {
        list = s.split(/\s+and\s+|\s*&\s*/i);
      } else {
        list = [s];
      }
    } else {
      list = [raw];
    }
    const out = [];
    for (const entry of list) {
      const parsed = parseAuthorName(entry);
      if (parsed && (parsed.family || parsed.literal)) out.push(parsed);
    }
    return out;
  }

  function getGivenInitials(given, withPeriods) {
    if (!given) return "";
    const parts = String(given)
      .split(/[\s]+/)
      .filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (p.includes("-")) {
        const sub = p
          .split("-")
          .filter(Boolean)
          .map((seg) => seg[0].toUpperCase() + (withPeriods ? "." : ""));
        out.push(sub.join("-"));
      } else {
        out.push(p[0].toUpperCase() + (withPeriods ? "." : ""));
      }
    }
    return out.join(withPeriods ? " " : "");
  }

  function getAuthorDisplayFamily(author) {
    if (!author) return "Unknown";
    return author.family || author.literal || "Unknown";
  }

  function normalizeAuditStatus(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "unknown";
    if (s === "retracted" || s === "retraction") return "retracted";
    if (s === "concern" || s === "erratum" || s === "expression-of-concern") return "concern";
    if (s === "preprint-upgraded" || s === "preprint-superseded" || s === "preprint") return "preprint-upgraded";
    if (s === "warn" || s === "warning" || s === "variance" || s === "wrong-page" || s === "unverified") return "warn";
    if (s === "pass" || s === "ok" || s === "verified" || s === "safe") return "pass";
    return "unknown";
  }

  function inferStanceFromSlot(slotNum) {
    const n = Number(slotNum);
    if (n === 4) return "supporting";
    if (n === 2 || n === 3) return "contrasting";
    if (n === 6) return "methodological";
    return "neutral";
  }

  function normalizeStance(raw, slotNum) {
    const s = String(raw || "").trim().toLowerCase();
    if (VALID_STANCES.includes(s)) return s;
    if (s === "support" || s === "supports" || s === "converges" || s === "corroborates") return "supporting";
    if (s === "contrast" || s === "contrasts" || s === "contradicts" || s === "friction" || s === "opposes") return "contrasting";
    if (s === "method" || s === "methods" || s === "methodology" || s === "design") return "methodological";
    if (s === "mention" || s === "mentions" || s === "background" || s === "context") return "neutral";
    return inferStanceFromSlot(slotNum);
  }

  function normalizeKind(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (VALID_KINDS.includes(s)) return s;
    if (s === "pair" || s === "dialectical" || s === "dialectical-clash" || s === "clash") return "dialectical-pair";
    if (s === "bridge" || s === "swanson" || s === "swanson-abc" || s === "gap-resolved") return "constellation-bridge";
    if (s === "claim" || s === "note") return "note-claim";
    return "quote";
  }

  function normalizeEvidenceItem(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const slotNum = src.slot != null && src.slot !== "" ? clamp(Math.floor(Number(src.slot)), 1, 9) : null;
    const slot = slotNum && Number.isFinite(slotNum) ? slotNum : null;
    const authors = parseAuthorList(src.authors || src.author || src.creators);
    const citekey = normalizeCitekey(src.citekey || src.citationKey || src.citation_key || src.id || "unknown");
    const counterCitekey = src.counterCitekey ? normalizeCitekey(src.counterCitekey) : "";
    const counterAuthors = src.counterAuthors ? parseAuthorList(src.counterAuthors) : [];
    const year = parseYear(src.year != null ? src.year : src.date);
    const kind = normalizeKind(src.kind);
    const stance = normalizeStance(src.stance, slot);
    const auditStatus = normalizeAuditStatus(src.auditStatus || src.audit_status || src.tct_audit || src.audit);
    const auditScore = src.auditScore != null && Number.isFinite(Number(src.auditScore)) ? clamp(Math.round(Number(src.auditScore)), 0, 100) : null;
    const id = cleanStr(src.id || `${citekey}-${kind}-${String(src.page || "0").replace(/\s+/g, "")}-${Math.abs(hashSimple(String(src.text || ""))) % 9973}`);
    return {
      id,
      kind,
      text: String(src.text || "").trim(),
      counterText: String(src.counterText || "").trim(),
      citekey,
      counterCitekey,
      page: cleanStr(src.page || src.pageLabel || ""),
      counterPage: cleanStr(src.counterPage || ""),
      workTitle: cleanStr(src.workTitle || src.itemTitle || src.sourceTitle || ""),
      authors,
      counterAuthors,
      year,
      counterYear: parseYear(src.counterYear),
      containerTitle: cleanStr(src.containerTitle || src.journal || src.publicationTitle || ""),
      volume: cleanStr(src.volume || ""),
      issue: cleanStr(src.issue || ""),
      pages: cleanStr(src.pages || ""),
      publisher: cleanStr(src.publisher || ""),
      doi: cleanStr(src.doi || "").replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, ""),
      url: cleanStr(src.url || ""),
      type: cleanStr(src.type || (src.containerTitle || src.journal ? "article-journal" : "book")) || "article-journal",
      lab: cleanStr(src.lab || src.affiliation || src.institution || ""),
      stance,
      slot,
      objectiveId: cleanStr(src.objectiveId || src.objective || ""),
      auditStatus,
      auditScore,
      sourcePath: cleanStr(src.sourcePath || ""),
      comment: String(src.comment || "").trim(),
      gloss: cleanStr(src.gloss || ""),
      pivot: cleanStr(src.pivot || ""),
      zoteroItemKey: cleanStr(src.zoteroItemKey || src.zoteroKey || ""),
    };
  }

  function hashSimple(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function unquoteYaml(val) {
    const s = String(val || "").trim();
    if ((s.startsWith("\"") && s.endsWith("\"")) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1).replace(/\\"/g, "\"").replace(/\\\\/g, "\\");
    }
    return s;
  }

  function splitYamlFlowArray(inner) {
    const items = [];
    let cur = "";
    let quote = "";
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (quote) {
        if (ch === "\\" && i + 1 < inner.length) {
          cur += ch + inner[i + 1];
          i++;
          continue;
        }
        if (ch === quote) {
          quote = "";
          cur += ch;
          continue;
        }
        cur += ch;
      } else if (ch === "\"" || ch === "'") {
        quote = ch;
        cur += ch;
      } else if (ch === ",") {
        const trimmed = cur.trim();
        if (trimmed) items.push(unquoteYaml(trimmed));
        cur = "";
      } else {
        cur += ch;
      }
    }
    const tail = cur.trim();
    if (tail) items.push(unquoteYaml(tail));
    return items;
  }

  function parseFrontmatterBlock(markdown) {
    const src = String(markdown || "");
    const cleanSrc = src.charCodeAt(0) === 0xfeff ? src.slice(1) : src;
    if (!cleanSrc.startsWith("---")) return { frontmatter: {}, body: src };
    const lines = cleanSrc.split(/\r?\n/);
    if (lines[0].trim() !== "---") return { frontmatter: {}, body: src };
    let endIdx = -1;
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---" || lines[i].trim() === "...") {
        endIdx = i;
        break;
      }
    }
    if (endIdx < 0) return { frontmatter: {}, body: src };
    const fm = {};
    let currentKey = null;
    for (let i = 1; i < endIdx; i++) {
      const line = lines[i];
      if (!line.trim() || /^\s*#/.test(line)) continue;
      const listMatch = /^\s*-\s+(.*)$/.exec(line);
      if (listMatch && currentKey) {
        if (!Array.isArray(fm[currentKey])) fm[currentKey] = [];
        fm[currentKey].push(unquoteYaml(listMatch[1]));
        continue;
      }
      const kv = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
      if (kv) {
        const key = kv[1];
        const rawVal = kv[2].trim();
        currentKey = key;
        if (!rawVal) {
          fm[key] = [];
        } else if (rawVal.startsWith("[") && rawVal.endsWith("]")) {
          const inner = rawVal.slice(1, -1).trim();
          fm[key] = inner ? splitYamlFlowArray(inner) : [];
        } else if (/^-?\d+(?:\.\d+)?$/.test(rawVal)) {
          fm[key] = Number(rawVal);
        } else if (rawVal === "true" || rawVal === "false") {
          fm[key] = rawVal === "true";
        } else {
          fm[key] = unquoteYaml(rawVal);
        }
      }
    }
    return { frontmatter: fm, body: lines.slice(endIdx + 1).join("\n") };
  }

  function extractInlinePageAndKey(line) {
    const out = { citekey: "", page: "" };
    const s = String(line || "");
    const keyMatch = /\[@([A-Za-z0-9_.:-]+)(?:,\s*pp?\.\s*([0-9ivxlcdmIVXLCDM\-–]+))?\]/.exec(s);
    if (keyMatch) {
      out.citekey = normalizeCitekey(keyMatch[1]);
      out.page = cleanStr(keyMatch[2] || "");
      return out;
    }
    const wikiDisplayPageMatch = /\[\[[^\]|#]+#page=[^|\]]+\|\s*pp?\.\s*([0-9ivxlcdmIVXLCDM]+(?:\s*[-–]\s*[0-9ivxlcdmIVXLCDM]+)?)\s*\]\]/i.exec(s);
    if (wikiDisplayPageMatch) out.page = cleanStr(wikiDisplayPageMatch[1]);
    if (!out.page) {
      const wikiPageMatch = /\[\[[^\]|#]+#page=([0-9ivxlcdmIVXLCDM]+(?:\s*[-–]\s*[0-9ivxlcdmIVXLCDM]+)?)(?:\|[^\]]*)?\]\]/i.exec(s);
      if (wikiPageMatch) out.page = cleanStr(wikiPageMatch[1]);
    }
    if (!out.page) {
      const pageMatch = /\bpp?\.\s*([0-9ivxlcdmIVXLCDM]+(?:\s*[-–]\s*[0-9ivxlcdmIVXLCDM]+)?)/i.exec(s);
      if (pageMatch) out.page = cleanStr(pageMatch[1]);
    }
    const atMatch = /@([A-Za-z][A-Za-z0-9_.:-]*\d{4}[A-Za-z0-9_]*)/.exec(s);
    if (atMatch) out.citekey = normalizeCitekey(atMatch[1]);
    return out;
  }

  const SOURCE_TITLE_STOPWORDS = new Set([
    "from", "the", "a", "an", "on", "in", "of", "to", "for", "with", "by", "at", "as",
    "toward", "towards", "about", "beyond", "between", "through", "into", "over", "under",
    "ai", "nft", "nfts", "art", "paper", "study", "review", "survey", "draft", "note", "notes",
    "summary", "chapter", "section", "demo", "test", "sample", "visual", "book", "matrix",
    "report", "brief", "packet", "literature", "taxonomy", "evidence", "manuscript", "untitled",
  ]);

  function capitalizeNameToken(tok) {
    const s = cleanStr(tok);
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function inferAuthorsAndYearFromSource(fm, sourcePath, citekey) {
    const candidates = [];
    const rawPdf = cleanStr(fm && (fm["source-pdf"] || fm.sourcePdf || fm.pdf || ""));
    if (rawPdf) {
      const cleanedPdf = rawPdf
        .replace(/^\[\[|\]\]$/g, "")
        .split("|")[0]
        .split("#")[0]
        .split("/")
        .pop()
        .replace(/\.pdf$/i, "")
        .trim();
      if (cleanedPdf) candidates.push(cleanedPdf);
    }
    const baseStem = sourcePath
      ? sourcePath
          .split("/")
          .pop()
          .replace(/\.md$/i, "")
          .replace(/\s+AI\s+Taxonomy\s+Summary$/i, "")
          .replace(/\s+Taxonomy\s+Summary$/i, "")
          .trim()
      : "";
    if (baseStem && !candidates.includes(baseStem)) candidates.push(baseStem);
    const ck = cleanStr(citekey);
    if (ck && !candidates.includes(ck)) candidates.push(ck);

    let year = null;
    let authors = [];

    for (const cand of candidates) {
      if (year == null) {
        const ym = /(?:^|[^0-9])((?:19|20)\d{2})(?:$|[^0-9])/.exec(cand);
        if (ym) year = Number(ym[1]);
      }
      if (!authors.length) {
        // Pattern A: Author_et_al_YYYY or Author-et-al-YYYY
        const etAlM = /^([A-Za-z][A-Za-z'\-]{1,28})[\s_-]+et[\s_-]+al\.?(?:[\s_-]+(?:19|20)\d{2}|$)/i.exec(cand);
        if (etAlM && !SOURCE_TITLE_STOPWORDS.has(etAlM[1].toLowerCase())) {
          authors = [{ family: "", given: "", literal: `${capitalizeNameToken(etAlM[1])} et al.` }];
          continue;
        }
        // Pattern B: Author1[_Author2[_Author3]]_YYYY (1-3 surname tokens directly preceding year)
        const preYearM = /^([A-Za-z][A-Za-z'\-]+(?:[\s_-]+[A-Za-z][A-Za-z'\-]+){0,2})[\s_-]+((?:19|20)\d{2})(?:$|[^0-9])/.exec(cand);
        if (preYearM) {
          const toks = preYearM[1].split(/[\s_-]+/).filter(Boolean);
          if (
            toks.length >= 1 &&
            toks.length <= 3 &&
            toks.every((t) => t.length >= 2 && !SOURCE_TITLE_STOPWORDS.has(t.toLowerCase()))
          ) {
            authors = toks.map((t) => ({ family: capitalizeNameToken(t), given: "", literal: "" }));
            if (year == null) year = Number(preYearM[2]);
            continue;
          }
        }
        // Pattern C: camelCase Better BibTeX citekey (e.g. salasespasaAuraSemiauraReframing2025, locher2015)
        const bbtM = /^([a-z]{3,24})(?:[A-Z][A-Za-z]+)?((?:19|20)\d{2})[a-z]?$/.exec(cand);
        if (bbtM && !SOURCE_TITLE_STOPWORDS.has(bbtM[1].toLowerCase())) {
          authors = [{ family: capitalizeNameToken(bbtM[1]), given: "", literal: "" }];
          if (year == null) year = Number(bbtM[2]);
        }
      }
    }

    // Pattern D: Fallback to leading "Author [et al.] (YYYY)" inside thesis when filename is title-first
    const rawThesisVal = fm ? _aaReadFm(fm, "thesis") : "";
    if (!authors.length && typeof rawThesisVal === "string" && rawThesisVal.trim()) {
      const thM = /^([A-Z][A-Za-z'\-]{1,24})(?:\s+et\s+al\.?)?\s*\(((?:19|20)\d{2})\)/.exec(rawThesisVal.trim());
      if (thM && !SOURCE_TITLE_STOPWORDS.has(thM[1].toLowerCase())) {
        const hasEtAl = /\bet\s+al\.?/i.test(thM[0]);
        authors = hasEtAl
          ? [{ family: "", given: "", literal: `${thM[1]} et al.` }]
          : [{ family: thM[1], given: "", literal: "" }];
        if (year == null) year = Number(thM[2]);
      }
    }

    const cleanWorkTitle = baseStem ? baseStem.replace(/_/g, " ").replace(/\s{2,}/g, " ").trim() : "";
    return { authors, year, cleanWorkTitle };
  }

  function extractEvidenceFromMarkdown(markdown, meta) {
    const parsed = parseFrontmatterBlock(markdown);
    const externalFm = meta && meta.frontmatter && typeof meta.frontmatter === "object" ? meta.frontmatter : {};
    const fm = Object.assign({}, parsed.frontmatter, externalFm);
    const sourcePath = cleanStr((meta && meta.sourcePath) || "");
    const baseName = sourcePath ? sourcePath.split("/").pop().replace(/\.md$/i, "") : "source";
    const defaultCitekey = normalizeCitekey(_aaReadFm(fm, "citekey") || fm.citationKey || fm.citekey || fm.citation_key || baseName);
    const explicitAuthors = parseAuthorList(fm.authors || fm.author || fm.creators);
    const explicitYear = parseYear(fm.year != null ? fm.year : fm.date);
    const inferredMeta =
      !explicitAuthors.length || explicitYear == null || !fm.title
        ? inferAuthorsAndYearFromSource(fm, sourcePath, defaultCitekey)
        : { authors: [], year: null, cleanWorkTitle: "" };
    const baseMeta = {
      citekey: defaultCitekey,
      workTitle: cleanStr(fm.workTitle || fm.title || inferredMeta.cleanWorkTitle || baseName),
      authors: explicitAuthors.length ? explicitAuthors : inferredMeta.authors,
      year: explicitYear != null ? explicitYear : inferredMeta.year,
      containerTitle: cleanStr(fm.containerTitle || fm.journal || fm.publicationTitle || ""),
      volume: cleanStr(fm.volume || ""),
      issue: cleanStr(fm.issue || ""),
      pages: cleanStr(fm.pages || ""),
      publisher: cleanStr(fm.publisher || ""),
      doi: cleanStr(fm.doi || fm.DOI || ""),
      url: cleanStr(fm.url || ""),
      type: cleanStr(fm.type || fm.itemType || ""),
      lab: cleanStr(fm.lab || fm.affiliation || fm.institution || ""),
      auditStatus: normalizeAuditStatus(_aaReadFm(fm, "auditStatus") || fm.auditStatus),
      auditScore: _aaReadFm(fm, "auditScore") != null ? Number(_aaReadFm(fm, "auditScore")) : null,
      objectiveId: cleanStr(fm.objectiveId || fm.objective || ""),
      sourcePath,
      zoteroItemKey: cleanStr(_aaReadFm(fm, "zoteroKey") || fm["zotero-key"] || fm.zotero_key || fm.zoteroKey || ""),
    };

    const lines = parsed.body.split(/\r?\n/);
    const items = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const callout = /^>\s*\[!([A-Za-z0-9_-]+)\][+-]?\s*(.*)$/.exec(line);
      if (callout) {
        const type = callout[1].toLowerCase();
        const headerRest = callout[2].trim();
        const block = [];
        let j = i + 1;
        while (j < lines.length && /^>/.test(lines[j])) {
          block.push(lines[j].replace(/^>\s?/, ""));
          j++;
        }
        const joined = block.join("\n").trim();
        const tntMatch = /^tnt-([1-9])$/.exec(type);
        if (tntMatch) {
          const slotNum = Number(tntMatch[1]);
          const bodyLines = joined.split(/\r?\n/);
          const fmStanceRaw = String((fm && fm.stance) || "").trim().toLowerCase();
          const mappedFmStance =
            fmStanceRaw === "warrant" || fmStanceRaw === "backing"
              ? "supporting"
              : fmStanceRaw === "rebuttal"
              ? "contrasting"
              : VALID_STANCES.includes(fmStanceRaw)
              ? fmStanceRaw
              : "";
          const hMeta = extractInlinePageAndKey(headerRest);

          // Detect multi-quote L2 AI Taxonomy Summary callouts (**Takeaways** / **Verified passages** or >= 2 quoted bullets)
          const hasVerifiedHeading = bodyLines.some((bl) => /^\*{0,2}\s*Verified passages\s*\*{0,2}\s*:?\s*$/i.test(bl.trim()));
          const topQuotedBulletCount = bodyLines.filter((bl) => /^[-*]\s+["\u201C]/.test(bl)).length;
          if (hasVerifiedHeading || topQuotedBulletCount >= 2) {
            let inTakeaways = false;
            const atomicQuotes = [];
            let currentQ = null;
            for (const rawBl of bodyLines) {
              const trimmed = rawBl.trim();
              if (!trimmed) continue;
              if (/^\*{0,2}\s*Takeaways\s*\*{0,2}\s*:?\s*$/i.test(trimmed)) {
                inTakeaways = true;
                currentQ = null;
                continue;
              }
              if (/^\*{0,2}\s*Verified passages\s*\*{0,2}\s*:?\s*$/i.test(trimmed)) {
                inTakeaways = false;
                currentQ = null;
                continue;
              }
              if (inTakeaways) continue;

              const isIndentedSub = /^(?:\s{2,}|\t+)[-*]\s+/.test(rawBl);
              if (isIndentedSub && currentQ) {
                let sub = trimmed
                  .replace(/^[-*]\s+/, "")
                  .replace(/%%[\s\S]*?%%/g, "")
                  .replace(/<span\b[^>]*tnt-subcode-chip[^>]*>[\s\S]*?<\/span>/gi, "")
                  .trim();
                const gM = /^(?:\*?\s*\[Gloss(?::\s*([^\]]+)|\])\s*([\s\S]*?))$/i.exec(sub);
                if (gM) {
                  const gTxt = cleanStr((gM[1] || gM[2] || "").replace(/\*+$/g, ""));
                  if (gTxt) currentQ.glossParts.push(gTxt);
                } else {
                  sub = sub.replace(/^\*+|\*+$/g, "").replace(/^\[AI\]\s*/i, "[AI] ").trim();
                  if (sub) currentQ.comments.push(sub);
                }
                continue;
              }

              if (/^[-*]\s+/.test(rawBl)) {
                const cmt = /%%([\s\S]*?)%%/.exec(rawBl);
                let stripped = trimmed
                  .replace(/^[-*]\s+/, "")
                  .replace(/%%[\s\S]*?%%/g, "")
                  .replace(/<span\b[^>]*tnt-subcode-chip[^>]*>[\s\S]*?<\/span>/gi, "")
                  .replace(/\[Link:\s*[^\]]+\]\(zotero:\/\/[^)]+\)/gi, "")
                  .trim();
                const qMeta = extractInlinePageAndKey(stripped);
                // Strip trailing obsidian PDF wikilink, zotero:// markdown link, [@citekey, p. X], or plain "— p. X" locator
                const cleanQuote = stripped
                  .replace(/\s*(?:[\u2014\u2013\-]\s*)?\(?\[\[[^\]|#]+#page=[^\]]+\]\]\)?\s*$/i, "")
                  .replace(/\s*(?:[\u2014\u2013\-]\s*)?\(?\[pp?\.\s*[^\]]+\]\(zotero:\/\/[^)]+\)\)?\s*$/i, "")
                  .replace(/\s*\(?\[@[A-Za-z0-9_.:-]+(?:,\s*pp?\.\s*[0-9ivxlcdmIVXLCDM\-–]+)?\]\)?\s*$/i, "")
                  .replace(/\s*(?:[\u2014\u2013\-]{1,2}\s*pp?\.?\s*[A-Za-z0-9._\-–]+|\(\s*pp?\.\s*[A-Za-z0-9._\-–]+\s*\))\s*$/i, "")
                  .replace(/^["\u201C]+|["\u201D]+$/g, "")
                  .trim();
                if (cleanQuote) {
                  currentQ = {
                    text: cleanQuote,
                    page: qMeta.page || hMeta.page || "",
                    citekey: qMeta.citekey || hMeta.citekey || defaultCitekey,
                    comments: cmt ? [cmt[1].trim()] : [],
                    glossParts: [],
                  };
                  atomicQuotes.push(currentQ);
                }
              }
            }
            for (let qi = 0; qi < atomicQuotes.length; qi++) {
              const aq = atomicQuotes[qi];
              items.push(
                normalizeEvidenceItem(
                  Object.assign({}, baseMeta, {
                    id: `${aq.citekey}-tnt${slotNum}-L${i + 1}-q${qi + 1}`,
                    kind: "quote",
                    text: aq.text,
                    gloss: aq.glossParts.join(" ").trim(),
                    citekey: aq.citekey,
                    page: aq.page,
                    slot: slotNum,
                    stance: mappedFmStance || inferStanceFromSlot(slotNum),
                    comment: aq.comments.join(" ").trim(),
                  })
                )
              );
            }
          } else {
            const quoteParts = [];
            const comments = [];
            let page = "";
            let citekey = defaultCitekey;
            const glossParts = [];
            for (const bl of bodyLines) {
              const cmt = /%%([\s\S]*?)%%/.exec(bl);
              if (cmt) comments.push(cmt[1].trim());
              let stripped = bl.replace(/%%[\s\S]*?%%/g, "").trim();
              // Strip inline #subcode chip HTML spans and cross-PDF [Link: ...] comparison anchors from quote body
              stripped = stripped
                .replace(/<span\b[^>]*tnt-subcode-chip[^>]*>[\s\S]*?<\/span>/gi, "")
                .replace(/\[Link:\s*[^\]]+\]\(zotero:\/\/[^)]+\)/gi, "")
                .trim();
              if (!stripped) continue;
              // Separate cross-lingual [Gloss: ...] or *[Gloss] ...* lines cleanly into gloss metadata
              const glossM = /^(?:[-*]\s*)?(?:\*?\s*\[Gloss(?::\s*([^\]]+)|\])\s*([\s\S]*?))$/i.exec(stripped);
              if (glossM) {
                const gTxt = cleanStr((glossM[1] || glossM[2] || "").replace(/\*+$/g, ""));
                if (gTxt) glossParts.push(gTxt);
                continue;
              }
              const metaLine = extractInlinePageAndKey(stripped);
              if (metaLine.page && !page) page = metaLine.page;
              if (metaLine.citekey) citekey = metaLine.citekey;
              if (/^[-*]\s*Comment\s*:/i.test(stripped)) {
                comments.push(stripped.replace(/^[-*]\s*Comment\s*:\s*/i, "").trim());
              } else if (/^[-*]\s*(?:Source|Page|Locator)\s*:/i.test(stripped)) {
                continue;
              } else if (stripped) {
                // Strip trailing markdown zotero:// page link, Obsidian PDF wikilink, or plain "— p. X" locator
                const cleanedQuoteLine = stripped
                  .replace(/^[-*]\s*/, "")
                  .replace(/\s*(?:[\u2014\u2013\-]\s*)?\(?\[\[[^\]|#]+#page=[^\]]+\]\]\)?\s*$/i, "")
                  .replace(/\s*(?:[\u2014\u2013\-]\s*)?\(?\[pp?\.\s*[^\]]+\]\(zotero:\/\/[^)]+\)\)?\s*$/i, "")
                  .replace(/\s*(?:[\u2014\u2013\-]{1,2}\s*pp?\.?\s*[A-Za-z0-9._\-–]+|\(\s*pp?\.\s*[A-Za-z0-9._\-–]+\s*\))\s*$/i, "")
                  .trim();
                if (cleanedQuoteLine) quoteParts.push(cleanedQuoteLine);
              }
            }
            if (!page && hMeta.page) page = hMeta.page;
            if (hMeta.citekey) citekey = hMeta.citekey;
            const text = quoteParts.join(" ").replace(/^["\u201C]+|["\u201D]+$/g, "").trim();
            if (text) {
              items.push(
                normalizeEvidenceItem(
                  Object.assign({}, baseMeta, {
                    id: `${citekey}-tnt${slotNum}-L${i + 1}`,
                    kind: "quote",
                    text,
                    gloss: glossParts.join(" ").trim(),
                    citekey,
                    page,
                    slot: slotNum,
                    stance: mappedFmStance || inferStanceFromSlot(slotNum),
                    comment: comments.join(" ").trim(),
                  })
                )
              );
            }
          }
        } else if (type === "quote" || type === "cite") {
          const bullets = block.filter((bl) => /^\s*[-*]\s+/.test(bl));
          if (bullets.length >= 2) {
            const b1 = bullets[0].replace(/^\s*[-*]\s+/, "").trim();
            const b2 = bullets[1].replace(/^\s*[-*]\s+/, "").trim();
            const m1 = extractInlinePageAndKey(b1);
            const m2 = extractInlinePageAndKey(b2);
            items.push(
              normalizeEvidenceItem(
                Object.assign({}, baseMeta, {
                  id: `${m1.citekey || defaultCitekey}-pair-L${i + 1}`,
                  kind: "dialectical-pair",
                  text: b1.replace(/\[@[^\]]+\]/g, "").trim(),
                  counterText: b2.replace(/\[@[^\]]+\]/g, "").trim(),
                  citekey: m1.citekey || defaultCitekey,
                  counterCitekey: m2.citekey || "",
                  page: m1.page,
                  counterPage: m2.page,
                  stance: "contrasting",
                  slot: 2,
                  comment: headerRest,
                })
              )
            );
          } else if (joined) {
            const m = extractInlinePageAndKey(headerRest + " " + joined);
            const cmt = /%%([\s\S]*?)%%/.exec(joined);
            items.push(
              normalizeEvidenceItem(
                Object.assign({}, baseMeta, {
                  id: `${m.citekey || defaultCitekey}-q-L${i + 1}`,
                  kind: "quote",
                  text: joined.replace(/%%[\s\S]*?%%/g, "").replace(/\[@[^\]]+\]/g, "").trim(),
                  citekey: m.citekey || defaultCitekey,
                  page: m.page,
                  stance: normalizeStance(fm.stance, null),
                  comment: cmt ? cmt[1].trim() : "",
                })
              )
            );
          }
        } else if (type === "bridge" || type === "swanson" || type === "constellation-bridge") {
          const m = extractInlinePageAndKey(headerRest + " " + joined);
          const pivotMatch = /pivot\s*:\s*([^\n|]+)/i.exec(headerRest + "\n" + joined);
          items.push(
            normalizeEvidenceItem(
              Object.assign({}, baseMeta, {
                id: `${m.citekey || defaultCitekey}-bridge-L${i + 1}`,
                kind: "constellation-bridge",
                text: joined.replace(/%%[\s\S]*?%%/g, "").trim() || headerRest,
                citekey: m.citekey || defaultCitekey,
                page: m.page,
                pivot: pivotMatch ? cleanStr(pivotMatch[1]) : cleanStr(headerRest),
                stance: "neutral",
                slot: 7,
              })
            )
          );
        }
        i = j;
        continue;
      }

      if (/^>\s+/.test(line)) {
        const block = [];
        let j = i;
        while (j < lines.length && /^>/.test(lines[j])) {
          block.push(lines[j].replace(/^>\s?/, ""));
          j++;
        }
        const joined = block.join(" ").trim();
        if (joined.split(/\s+/).length >= 4) {
          const m = extractInlinePageAndKey(joined);
          const cmt = /%%([\s\S]*?)%%/.exec(joined);
          items.push(
            normalizeEvidenceItem(
              Object.assign({}, baseMeta, {
                id: `${m.citekey || defaultCitekey}-bq-L${i + 1}`,
                kind: "quote",
                text: joined.replace(/%%[\s\S]*?%%/g, "").replace(/\[@[^\]]+\]/g, "").trim(),
                citekey: m.citekey || defaultCitekey,
                page: m.page,
                stance: normalizeStance(fm.stance, null),
                comment: cmt ? cmt[1].trim() : "",
              })
            )
          );
        }
        i = j;
        continue;
      }

      i++;
    }

    return { frontmatter: fm, items };
  }

  // ── Outline & Evidence Assignment ────────────────────────────────────────────

  function cloneOutline(outline) {
    const src = outline && typeof outline === "object" ? outline : {};
    return {
      heading: cleanStr(src.heading || "Literature Review Manuscript"),
      authors: cleanStr(src.authors || ""),
      sections: Array.isArray(src.sections)
        ? src.sections.map((s) => Object.assign({}, s, { itemIds: Array.isArray(s.itemIds) ? [...s.itemIds] : [] }))
        : [],
    };
  }

  function createOutlineState(opts) {
    const o = opts || {};
    const sections = Array.isArray(o.sections)
      ? o.sections.map((s) => ({
          id: cleanStr(s.id || `sec-${Math.abs(hashSimple(String(s.heading || s.code || "s"))) % 9999}`),
          code: cleanStr(s.code || ""),
          heading: cleanStr(s.heading || "Untitled Section"),
          description: cleanStr(s.description || ""),
          objectiveId: cleanStr(s.objectiveId || ""),
          slotNum: s.slotNum != null ? clamp(Number(s.slotNum), 1, 9) : null,
          prose: String(s.prose || ""),
          itemIds: Array.isArray(s.itemIds) ? [...s.itemIds] : [],
        }))
      : DEFAULT_OUTLINE_SECTIONS.map((s) => Object.assign({}, s, { itemIds: [...s.itemIds] }));
    return {
      heading: cleanStr(o.heading || "Literature Review Manuscript"),
      authors: cleanStr(o.authors || ""),
      sections,
    };
  }

  function addSection(outline, section) {
    const next = cloneOutline(outline);
    const s = section || {};
    const idx = next.sections.length + 1;
    const entry = {
      id: cleanStr(s.id || `sec-custom-${idx}-${Date.now() % 10000}`),
      code: cleanStr(s.code || `\u00A72.${idx}`),
      heading: cleanStr(s.heading || `Section ${idx}`),
      description: cleanStr(s.description || ""),
      objectiveId: cleanStr(s.objectiveId || `OBJ-${idx}`),
      slotNum: s.slotNum != null ? clamp(Number(s.slotNum), 1, 9) : null,
      prose: String(s.prose || ""),
      itemIds: Array.isArray(s.itemIds) ? [...s.itemIds] : [],
    };
    next.sections.push(entry);
    return next;
  }

  function removeSection(outline, sectionId) {
    const next = cloneOutline(outline);
    next.sections = next.sections.filter((s) => s.id !== sectionId);
    return next;
  }

  function reorderSection(outline, sectionId, targetIndex) {
    const next = cloneOutline(outline);
    const fromIdx = next.sections.findIndex((s) => s.id === sectionId);
    if (fromIdx < 0) return next;
    const [moved] = next.sections.splice(fromIdx, 1);
    const clamped = clamp(Math.floor(Number(targetIndex)), 0, next.sections.length);
    next.sections.splice(clamped, 0, moved);
    return next;
  }

  function assignEvidenceToSection(outline, itemId, sectionId, targetIndex) {
    const next = cloneOutline(outline);
    const sec = next.sections.find((s) => s.id === sectionId);
    if (!sec || !itemId) return next;
    const existing = sec.itemIds.indexOf(itemId);
    if (existing >= 0) sec.itemIds.splice(existing, 1);
    if (targetIndex == null || !Number.isFinite(Number(targetIndex))) {
      sec.itemIds.push(itemId);
    } else {
      sec.itemIds.splice(clamp(Math.floor(Number(targetIndex)), 0, sec.itemIds.length), 0, itemId);
    }
    return next;
  }

  function unassignEvidenceFromSection(outline, itemId, sectionId) {
    const next = cloneOutline(outline);
    const sec = next.sections.find((s) => s.id === sectionId);
    if (!sec) return next;
    sec.itemIds = sec.itemIds.filter((id) => id !== itemId);
    return next;
  }

  function moveEvidenceBetweenSections(outline, itemId, fromSectionId, toSectionId, targetIndex) {
    const removed = unassignEvidenceFromSection(outline, itemId, fromSectionId);
    return assignEvidenceToSection(removed, itemId, toSectionId, targetIndex);
  }

  function reorderEvidenceInSection(outline, sectionId, itemId, targetIndex) {
    return assignEvidenceToSection(outline, itemId, sectionId, targetIndex);
  }

  function lookupEvidence(evidenceById, id) {
    if (!evidenceById || !id) return null;
    if (typeof evidenceById.get === "function") return evidenceById.get(id) || null;
    if (Array.isArray(evidenceById)) {
      for (let i = 0; i < evidenceById.length; i++) {
        if (evidenceById[i] && evidenceById[i].id === id) return evidenceById[i];
      }
      return null;
    }
    return evidenceById[id] || null;
  }

  function toItemMapById(evidence) {
    const map = new Map();
    if (!evidence) return map;
    if (typeof evidence.forEach === "function" && typeof evidence.get === "function") {
      evidence.forEach((v, k) => map.set(k, v));
      return map;
    }
    if (Array.isArray(evidence)) {
      for (const item of evidence) {
        if (item && item.id) map.set(item.id, item);
      }
      return map;
    }
    if (typeof evidence === "object") {
      for (const k of Object.keys(evidence)) map.set(k, evidence[k]);
    }
    return map;
  }

  function toItemMapByCitekey(evidenceById) {
    const map = new Map();
    const idMap = toItemMapById(evidenceById);
    idMap.forEach((item) => {
      if (!item || !item.citekey) return;
      const key = normalizeCitekey(item.citekey);
      if (!map.has(key)) map.set(key, item);
      if (item.counterCitekey && !map.has(normalizeCitekey(item.counterCitekey))) {
        map.set(normalizeCitekey(item.counterCitekey), {
          citekey: normalizeCitekey(item.counterCitekey),
          authors: item.counterAuthors && item.counterAuthors.length ? item.counterAuthors : [{ family: item.counterCitekey, given: "", literal: "" }],
          year: item.counterYear || item.year,
          workTitle: item.workTitle ? `Counter-source for ${item.workTitle}` : item.counterCitekey,
          containerTitle: "",
          type: "article-journal",
        });
      }
    });
    return map;
  }

  function formatItemCitationTag(citekey, page) {
    const ck = normalizeCitekey(citekey);
    if (!ck) return "";
    return page ? `[@${ck}, p. ${page}]` : `[@${ck}]`;
  }

  function emitSectionDraft(section, evidenceById, opts) {
    const o = opts || {};
    const includeComments = o.includeComments !== false;
    const headingPrefix = o.headingLevel === 1 ? "#" : o.headingLevel === 3 ? "###" : "##";
    const lines = [];
    const label = [section.code, section.heading].filter(Boolean).join(" ").trim();
    lines.push(`${headingPrefix} ${label}`);
    lines.push("");
    if (section.prose && section.prose.trim()) {
      lines.push(section.prose.trim());
      lines.push("");
    }
    const ids = Array.isArray(section.itemIds) ? section.itemIds : [];
    for (const id of ids) {
      const item = lookupEvidence(evidenceById, id);
      if (!item) continue;
      if (item.kind === "dialectical-pair") {
        const tagA = formatItemCitationTag(item.citekey, item.page);
        const tagB = formatItemCitationTag(item.counterCitekey || item.citekey, item.counterPage);
        lines.push(`> **Dialectical Pair:** "${item.text}" ${tagA}`);
        if (item.counterText) {
          lines.push(`> **Counterpoint:** "${item.counterText}" ${tagB}`);
        }
        if (includeComments && item.comment) lines.push(`%% ${item.comment} %%`);
        lines.push("");
      } else if (item.kind === "constellation-bridge") {
        const tag = formatItemCitationTag(item.citekey, item.page);
        const pivotPrefix = item.pivot ? `**Synthesis Bridge (${item.pivot}):** ` : "**Synthesis Bridge:** ";
        lines.push(`${pivotPrefix}${item.text} ${tag}`);
        if (includeComments && item.comment) lines.push(`%% ${item.comment} %%`);
        lines.push("");
      } else if (item.kind === "note-claim") {
        const tag = formatItemCitationTag(item.citekey, item.page);
        lines.push(`${item.text} ${tag}`);
        if (includeComments && item.comment) lines.push(`%% ${item.comment} %%`);
        lines.push("");
      } else {
        const tag = formatItemCitationTag(item.citekey, item.page);
        lines.push(`> "${item.text}" ${tag}`);
        if (includeComments && item.comment) lines.push(`%% ${item.comment} %%`);
        lines.push("");
      }
    }
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function emitOutlineMarkdown(outline, evidenceById, opts) {
    const o = opts || {};
    const idMap = toItemMapById(evidenceById);
    const style = o.style || "apa7";
    const includeReferences = o.includeReferences !== false;
    const includeFrontmatter = o.includeFrontmatter === true;
    const sections = Array.isArray(outline && outline.sections) ? outline.sections : [];
    const blocks = [];

    if (includeFrontmatter) {
      blocks.push("---");
      blocks.push(`title: "${String(outline.heading || "Manuscript").replace(/"/g, '\\"')}"`);
      if (outline.authors) blocks.push(`author: "${String(outline.authors).replace(/"/g, '\\"')}"`);
      blocks.push(`csl-style: ${style}`);
      blocks.push("---");
      blocks.push("");
    }

    if (outline && outline.heading) {
      blocks.push(`# ${outline.heading}`);
      blocks.push("");
    }
    if (outline && outline.authors) {
      blocks.push(`*${outline.authors}*`);
      blocks.push("");
    }

    for (const sec of sections) {
      blocks.push(emitSectionDraft(sec, idMap, Object.assign({}, o, { headingLevel: 2 })));
      blocks.push("");
    }

    if (includeReferences) {
      const citedMap = toItemMapByCitekey(idMap);
      const assignedIds = new Set();
      const citedKeys = [];
      const citedKeySet = new Set();
      for (const sec of sections) {
        for (const id of sec.itemIds || []) {
          assignedIds.add(id);
          const item = lookupEvidence(idMap, id);
          if (!item) continue;
          if (item.citekey && !citedKeySet.has(item.citekey)) {
            citedKeySet.add(item.citekey);
            citedKeys.push(item.citekey);
          }
          if (item.counterCitekey && !citedKeySet.has(item.counterCitekey)) {
            citedKeySet.add(item.counterCitekey);
            citedKeys.push(item.counterCitekey);
          }
        }
      }
      const refItems = citedKeys.map((k) => citedMap.get(k)).filter(Boolean);
      if (refItems.length) {
        const bib = formatBibliography(refItems, style, { citationOrder: citedKeys });
        blocks.push("## References");
        blocks.push("");
        for (const entry of bib) {
          blocks.push(entry.markdown);
          blocks.push("");
        }
      }
    }

    return blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  // ── Pre-Drafting Epistemic Evidence Meters ───────────────────────────────────

  function quantileSorted(sorted, q) {
    if (!sorted.length) return null;
    if (sorted.length === 1) return sorted[0];
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base];
  }

  function computeSingleMeterSet(items, opts) {
    const o = opts || {};
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const referenceYear = o.referenceYear != null && Number.isFinite(Number(o.referenceYear)) ? Math.floor(Number(o.referenceYear)) : new Date().getFullYear();

    // 1. Author / Lab Diversity (Shannon exp(H) & Inverse Simpson 1 / sum(p_i^2))
    const entityCounts = new Map();
    for (const item of list) {
      const entity = item.lab
        ? item.lab
        : item.authors && item.authors.length
        ? getAuthorDisplayFamily(item.authors[0])
        : item.citekey || "Unknown";
      const key = entity.trim() || "Unknown";
      entityCounts.set(key, (entityCounts.get(key) || 0) + 1);
    }
    const total = list.length;
    const distribution = [];
    let shannonH = 0;
    let simpsonSumSq = 0;
    let maxShare = 0;
    let topEntity = null;
    entityCounts.forEach((count, entity) => {
      const p = total > 0 ? count / total : 0;
      if (p > 0) {
        shannonH += -p * Math.log(p);
        simpsonSumSq += p * p;
      }
      if (p > maxShare) {
        maxShare = p;
        topEntity = entity;
      }
      distribution.push({ entity, count, share: roundTo(p, 4) });
    });
    distribution.sort((a, b) => b.count - a.count || a.entity.localeCompare(b.entity));
    const shannonNeff = total > 0 ? roundTo(Math.exp(shannonH), 3) : 0;
    const simpsonNeff = total > 0 && simpsonSumSq > 0 ? roundTo(1 / simpsonSumSq, 3) : 0;
    let diversityStatus = "healthy";
    let diversityFlag = null;
    if (total === 0) {
      diversityStatus = "empty";
    } else if ((entityCounts.size === 1 && total >= 2) || (maxShare >= 0.5 && total >= 3)) {
      diversityStatus = "warning";
      diversityFlag = `Over-reliance on ${topEntity} (${Math.round(maxShare * 100)}% of evidence)`;
    } else if (maxShare >= 0.35 && total >= 4) {
      diversityStatus = "caution";
      diversityFlag = `Concentration watch: ${topEntity} accounts for ${Math.round(maxShare * 100)}%`;
    }

    // 2. Stance Ratio
    const stanceCounts = { supporting: 0, contrasting: 0, methodological: 0, neutral: 0 };
    for (const item of list) {
      const st = VALID_STANCES.includes(item.stance) ? item.stance : "neutral";
      stanceCounts[st]++;
    }
    const stanceShares = {
      supporting: total ? roundTo(stanceCounts.supporting / total, 4) : 0,
      contrasting: total ? roundTo(stanceCounts.contrasting / total, 4) : 0,
      methodological: total ? roundTo(stanceCounts.methodological / total, 4) : 0,
      neutral: total ? roundTo(stanceCounts.neutral / total, 4) : 0,
    };
    const polarizedTotal = stanceCounts.supporting + stanceCounts.contrasting;
    const contrastRatio = polarizedTotal > 0 ? roundTo(stanceCounts.contrasting / polarizedTotal, 4) : 0;
    let stanceFlag = null;
    let stanceStatus = total === 0 ? "empty" : "balanced";
    if (stanceCounts.supporting >= 4 && stanceCounts.contrasting === 0) {
      stanceStatus = "warning";
      stanceFlag = "Echo-chamber risk: 4+ supporting items with zero contrasting evidence";
    } else if (stanceCounts.supporting >= 3 && stanceCounts.contrasting === 0) {
      stanceStatus = "caution";
      stanceFlag = "No contrasting evidence assigned yet";
    }

    // 3. Recency Distribution
    const buckets = { last3Years: 0, years4To7: 0, years8To15: 0, classic16Plus: 0, unknown: 0 };
    const ages = [];
    const years = [];
    for (const item of list) {
      const y = parseYear(item.year);
      if (y == null) {
        buckets.unknown++;
        continue;
      }
      years.push(y);
      const age = Math.max(0, referenceYear - y);
      ages.push(age);
      if (age <= 3) buckets.last3Years++;
      else if (age <= 7) buckets.years4To7++;
      else if (age <= 15) buckets.years8To15++;
      else buckets.classic16Plus++;
    }
    years.sort((a, b) => a - b);
    ages.sort((a, b) => a - b);
    const medianYear = years.length ? roundTo(quantileSorted(years, 0.5), 1) : null;
    const medianAge = ages.length ? roundTo(quantileSorted(ages, 0.5), 1) : null;
    const q1Age = ages.length ? roundTo(quantileSorted(ages, 0.25), 1) : null;
    const q3Age = ages.length ? roundTo(quantileSorted(ages, 0.75), 1) : null;
    const iqrAge = q1Age != null && q3Age != null ? roundTo(q3Age - q1Age, 1) : null;
    let recencyFlag = null;
    let recencyStatus = total === 0 ? "empty" : "current";
    if (medianAge != null && medianAge > 10) {
      recencyStatus = "warning";
      recencyFlag = `Stale corpus warning: median evidence age is ${medianAge} years`;
    } else if (ages.length >= 3 && buckets.last3Years === 0) {
      recencyStatus = "caution";
      recencyFlag = "No sources from the last 3 years";
    }

    // 4. Retraction Safety
    const retCounts = { retracted: 0, concern: 0, preprintUpgraded: 0, warn: 0, pass: 0, unaudited: 0 };
    const flaggedItems = [];
    for (const item of list) {
      const st = normalizeAuditStatus(item.auditStatus);
      if (st === "retracted") {
        retCounts.retracted++;
        flaggedItems.push({ id: item.id, citekey: item.citekey, status: st, workTitle: item.workTitle });
      } else if (st === "concern") {
        retCounts.concern++;
        flaggedItems.push({ id: item.id, citekey: item.citekey, status: st, workTitle: item.workTitle });
      } else if (st === "preprint-upgraded") {
        retCounts.preprintUpgraded++;
        flaggedItems.push({ id: item.id, citekey: item.citekey, status: st, workTitle: item.workTitle });
      } else if (st === "warn") {
        retCounts.warn++;
        flaggedItems.push({ id: item.id, citekey: item.citekey, status: st, workTitle: item.workTitle });
      } else if (st === "pass") {
        retCounts.pass++;
      } else {
        retCounts.unaudited++;
      }
    }
    let retractionStatus = "safe";
    if (total === 0) retractionStatus = "empty";
    else if (retCounts.retracted > 0) retractionStatus = "critical";
    else if (retCounts.concern > 0) retractionStatus = "warning";
    else if (retCounts.preprintUpgraded > 0 || retCounts.warn > 0) retractionStatus = "caution";

    return {
      totalItems: total,
      diversity: {
        uniqueEntities: entityCounts.size,
        shannonH: roundTo(shannonH, 4),
        shannonNeff,
        simpsonIndex: roundTo(simpsonSumSq, 4),
        simpsonNeff,
        maxShare: roundTo(maxShare, 4),
        topEntity,
        overReliance: diversityStatus === "warning",
        status: diversityStatus,
        flag: diversityFlag,
        distribution,
      },
      stance: {
        counts: stanceCounts,
        shares: stanceShares,
        contrastRatio,
        echoChamber: stanceStatus === "warning",
        status: stanceStatus,
        flag: stanceFlag,
      },
      recency: {
        referenceYear,
        buckets,
        medianYear,
        medianAge,
        q1Age,
        q3Age,
        iqrAge,
        minYear: years.length ? years[0] : null,
        maxYear: years.length ? years[years.length - 1] : null,
        status: recencyStatus,
        flag: recencyFlag,
      },
      retraction: {
        counts: retCounts,
        status: retractionStatus,
        safe: retCounts.retracted === 0 && retCounts.concern === 0,
        flaggedItems,
      },
    };
  }

  function computeEpistemicMeters(items, opts) {
    const o = opts || {};
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const outline = o.outline || null;
    const evidenceById = o.evidenceById ? toItemMapById(o.evidenceById) : toItemMapById(list);
    const slotList = Array.isArray(o.slots) && o.slots.length ? o.slots : DEFAULT_TAXONOMY_SLOTS;
    const base = computeSingleMeterSet(list, o);

    // 5. Objective / Taxonomy Slot 1-9 Coverage Heatmap
    const slotCounts = {};
    for (let s = 1; s <= 9; s++) slotCounts[s] = 0;
    const objectiveCounts = {};
    const sections = outline && Array.isArray(outline.sections) ? outline.sections : [];
    const matrix = [];
    const bySection = {};

    for (const item of list) {
      if (item.slot >= 1 && item.slot <= 9) slotCounts[item.slot]++;
      if (item.objectiveId) {
        objectiveCounts[item.objectiveId] = (objectiveCounts[item.objectiveId] || 0) + 1;
      }
    }

    for (const sec of sections) {
      const secItems = (sec.itemIds || []).map((id) => evidenceById.get(id)).filter(Boolean);
      const rowSlots = {};
      for (let s = 1; s <= 9; s++) rowSlots[s] = 0;
      for (const it of secItems) {
        if (it.slot >= 1 && it.slot <= 9) rowSlots[it.slot]++;
      }
      matrix.push({
        sectionId: sec.id,
        code: sec.code || "",
        heading: sec.heading || "",
        objectiveId: sec.objectiveId || "",
        slotNum: sec.slotNum || null,
        itemCount: secItems.length,
        slots: rowSlots,
      });
      bySection[sec.id] = computeSingleMeterSet(secItems, o);
    }

    const activeSlotNums = slotList.map((s) => Number(s.num)).filter((n) => n >= 1 && n <= 9);
    const coveredSlots = activeSlotNums.filter((n) => (slotCounts[n] || 0) > 0);
    const uncoveredSlots = activeSlotNums.filter((n) => (slotCounts[n] || 0) === 0);
    const coveragePct = activeSlotNums.length ? Math.round((coveredSlots.length / activeSlotNums.length) * 100) : 0;

    const warnings = [];
    if (base.diversity.flag) warnings.push({ kind: "diversity", severity: base.diversity.status, message: base.diversity.flag });
    if (base.stance.flag) warnings.push({ kind: "stance", severity: base.stance.status, message: base.stance.flag });
    if (base.recency.flag) warnings.push({ kind: "recency", severity: base.recency.status, message: base.recency.flag });
    if (base.retraction.counts.retracted > 0) {
      warnings.push({
        kind: "retraction",
        severity: "critical",
        message: `${base.retraction.counts.retracted} retracted source(s) present in evidence set`,
      });
    }
    if (base.retraction.counts.concern > 0) {
      warnings.push({
        kind: "retraction",
        severity: "warning",
        message: `${base.retraction.counts.concern} source(s) carry concerns or errata`,
      });
    }
    if (base.retraction.counts.preprintUpgraded > 0) {
      warnings.push({
        kind: "retraction",
        severity: "caution",
        message: `${base.retraction.counts.preprintUpgraded} preprint(s) have a published peer-reviewed version`,
      });
    }

    // Overall epistemic readiness score (0..100)
    let score = 100;
    if (list.length === 0) score = 0;
    else {
      if (base.diversity.status === "warning") score -= 18;
      else if (base.diversity.status === "caution") score -= 8;
      if (base.stance.status === "warning") score -= 15;
      else if (base.stance.status === "caution") score -= 7;
      if (base.recency.status === "warning") score -= 12;
      else if (base.recency.status === "caution") score -= 5;
      score -= base.retraction.counts.retracted * 30;
      score -= base.retraction.counts.concern * 12;
      score -= base.retraction.counts.preprintUpgraded * 5;
      score -= base.retraction.counts.warn * 4;
      if (coveragePct < 50) score -= 10;
      else if (coveragePct < 75) score -= 5;
      score = clamp(Math.round(score), 0, 100);
    }

    return Object.assign({}, base, {
      coverage: {
        slotCounts,
        objectiveCounts,
        coveredSlots,
        uncoveredSlots,
        totalSlots: activeSlotNums.length,
        coveragePct,
        matrix,
      },
      bySection,
      readinessScore: score,
      warnings,
    });
  }

  // ── Markdown Preprocessing (Zero Lookbehinds) ────────────────────────────────

  function maskCodeRegions(text) {
    const src = String(text || "");
    const stash = [];
    let out = "";
    let i = 0;
    while (i < src.length) {
      // Fenced code blocks ``` or ~~~
      if (
        (i === 0 || src[i - 1] === "\n") &&
        ((src[i] === "`" && src.slice(i, i + 3) === "```") || (src[i] === "~" && src.slice(i, i + 3) === "~~~"))
      ) {
        const fence = src.slice(i, i + 3);
        let j = src.indexOf("\n" + fence, i + 3);
        if (j >= 0) {
          const lineEnd = src.indexOf("\n", j + 1);
          const end = lineEnd >= 0 ? lineEnd : src.length;
          const idx = stash.length;
          stash.push(src.slice(i, end));
          out += `${SENTINEL_CODE_START}${idx}${SENTINEL_CODE_END}`;
          i = end;
          continue;
        }
      }
      // Inline code spans
      if (src[i] === "`") {
        let ticks = 0;
        while (src[i + ticks] === "`") ticks++;
        const closer = "`".repeat(ticks);
        const closeIdx = src.indexOf(closer, i + ticks);
        if (closeIdx >= 0) {
          const end = closeIdx + ticks;
          const idx = stash.length;
          stash.push(src.slice(i, end));
          out += `${SENTINEL_CODE_START}${idx}${SENTINEL_CODE_END}`;
          i = end;
          continue;
        }
      }
      out += src[i];
      i++;
    }
    return { text: out, stash };
  }

  function restoreCodeRegions(text, stash) {
    if (!stash || !stash.length) return text;
    return String(text || "").replace(/\uE005LOOMCODE:(\d+)\uE006/g, (_, idx) => stash[Number(idx)] || "");
  }

  function extractObsidianComments(input) {
    const masked = maskCodeRegions(input);
    const src = masked.text;
    const comments = [];
    let out = "";
    let i = 0;
    let paragraphIndex = 0;

    while (i < src.length) {
      if (src[i] === "\n" && src[i + 1] === "\n") paragraphIndex++;
      if (src[i] === "%" && src[i + 1] === "%") {
        const end = src.indexOf("%%", i + 2);
        if (end >= 0) {
          const rawComment = restoreCodeRegions(src.slice(i + 2, end), masked.stash).trim();
          const lineStart = src.lastIndexOf("\n", i - 1) + 1;
          const anchorText = cleanStr(restoreCodeRegions(src.slice(lineStart, i).replace(/^>\s*/, ""), masked.stash));
          const id = comments.length;
          comments.push({
            id,
            text: rawComment,
            startOffset: i,
            endOffset: end + 2,
            anchorText: anchorText || rawComment.slice(0, 32),
            paragraphIndex,
          });
          out += `${SENTINEL_CMT_START}${id}${SENTINEL_CMT_END}`;
          i = end + 2;
          continue;
        }
      }
      out += src[i];
      i++;
    }
    return {
      text: restoreCodeRegions(out, masked.stash),
      comments,
    };
  }

  function stripWikilinks(input) {
    const masked = maskCodeRegions(input);
    let out = masked.text;
    // Embeds ![[target|caption]] -> [caption] or stripped
    out = out.replace(/!\[\[([^\]]+)\]\]/g, (_, inner) => {
      const pipeIdx = inner.indexOf("|");
      if (pipeIdx >= 0) {
        const cap = inner.slice(pipeIdx + 1).trim();
        return cap ? `[${cap}]` : "";
      }
      return "";
    });
    // Standard wikilinks [[path/Note#Heading|Alias]] -> Alias
    out = out.replace(/\[\[([^\]]+)\]\]/g, (_, inner) => {
      const pipeIdx = inner.indexOf("|");
      if (pipeIdx >= 0) {
        return inner.slice(pipeIdx + 1).trim();
      }
      let target = inner.trim();
      let section = "";
      const hashIdx = target.indexOf("#");
      if (hashIdx >= 0) {
        const frag = target.slice(hashIdx + 1).trim();
        target = target.slice(0, hashIdx).trim();
        if (frag && !frag.startsWith("^")) section = frag;
      }
      if (target.includes("/")) {
        target = target.slice(target.lastIndexOf("/") + 1);
      }
      if (target && section) return `${target} (${section})`;
      return target || section;
    });
    return restoreCodeRegions(out, masked.stash);
  }

  function flattenCallouts(input, mode) {
    const m = mode === "prose" ? "prose" : "blockquote";
    const lines = String(input || "").split(/\r?\n/);
    const out = [];
    let inCallout = false;
    for (const line of lines) {
      const head = /^>\s*\[!([A-Za-z0-9_-]+)\][+-]?\s*(.*)$/.exec(line);
      if (head) {
        inCallout = true;
        const label = head[2].trim();
        if (label) {
          out.push(m === "prose" ? `**${label}**` : `> **${label}**`);
        }
        continue;
      }
      if (inCallout && /^>/.test(line)) {
        const body = line.replace(/^>\s?/, "");
        out.push(m === "prose" ? body : `> ${body}`);
        continue;
      }
      inCallout = false;
      out.push(line);
    }
    return out.join("\n");
  }

  function cleanInlineCommentPunctuation(text) {
    let out = String(text || "");
    out = out.replace(/[ \t]+([,.;:!?])/g, "$1");
    out = out.replace(/([.!?])\.(?!\.)/g, (m, p1, offset, str) => {
      if (str[offset - 1] === ".") return m;
      return p1;
    });
    out = out.replace(/[ \t]{2,}/g, " ");
    return out;
  }

  function preprocessMarkdown(input, opts) {
    const o = opts || {};
    const keepCommentTokens = o.keepCommentTokens !== false;
    const calloutMode = o.calloutMode || "blockquote";
    const cmtRes = extractObsidianComments(input);
    const cleanedComments = cmtRes.comments.map((c) => Object.assign({}, c, {
      text: stripWikilinks(c.text),
      anchorText: stripWikilinks(c.anchorText),
    }));
    let text = cmtRes.text;
    text = flattenCallouts(text, calloutMode);
    text = stripWikilinks(text);
    if (!keepCommentTokens) {
      text = text.replace(/\uE001LOOMCMT:\d+\uE002/g, "");
      text = text.split(/\r?\n/).map((ln) => cleanInlineCommentPunctuation(ln).replace(/[ \t]+$/g, "")).join("\n");
    }
    return {
      text,
      comments: cleanedComments,
    };
  }

  // ── Pure-JS CSL Citation & Bibliography Formatter ────────────────────────────

  function formatInlineAuthors(authors, style, fallbackTitle) {
    const list = Array.isArray(authors) ? authors : [];
    if (!list.length) {
      const cleanT = cleanStr(fallbackTitle || "")
        .replace(/[_]+/g, " ")
        .replace(/\b(?:19|20)\d{2}\b/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();
      if (cleanT) {
        const words = cleanT.split(/\s+/).filter(Boolean);
        return words.slice(0, Math.min(3, words.length)).join(" ");
      }
      return "Unknown";
    }
    if (list.length === 1) return getAuthorDisplayFamily(list[0]);
    if (list.length === 2) {
      const a = getAuthorDisplayFamily(list[0]);
      const b = getAuthorDisplayFamily(list[1]);
      if (style === "apa7") return `${a} & ${b}`;
      return `${a} and ${b}`;
    }
    return `${getAuthorDisplayFamily(list[0])} et al.`;
  }

  function formatPageLocator(page, style) {
    const p = cleanStr(page);
    if (!p) return "";
    const isRange = /[-–,]/.test(p);
    if (style === "apa7" || style === "ieee") {
      return `${isRange ? "pp." : "p."} ${p}`;
    }
    return p;
  }

  function formatInlineCitation(citationRefs, style, opts) {
    const st = String(style || "apa7").toLowerCase();
    const o = opts || {};
    const refs = Array.isArray(citationRefs) ? citationRefs.filter(Boolean) : [];
    if (!refs.length) return "";
    const numberMap = o.numberMap || null;

    if (st === "ieee") {
      const parts = refs.map((r) => {
        const num = numberMap && numberMap.get ? numberMap.get(normalizeCitekey(r.citekey)) || 1 : r.index || 1;
        const loc = formatPageLocator(r.page, "ieee");
        return loc ? `[${num}, ${loc}]` : `[${num}]`;
      });
      return parts.join(", ");
    }

    const parts = refs.map((r) => {
      const item = r.item || r;
      const authorStr = formatInlineAuthors(item.authors, st, item.workTitle);
      const yearStr = item.year != null ? String(item.year) : "n.d.";
      const loc = formatPageLocator(r.page, st);
      if (st === "mla9") {
        return loc ? `${authorStr} ${loc}` : authorStr;
      }
      if (st === "chicago") {
        return loc ? `${authorStr} ${yearStr}, ${loc}` : `${authorStr} ${yearStr}`;
      }
      // apa7
      return loc ? `${authorStr}, ${yearStr}, ${loc}` : `${authorStr}, ${yearStr}`;
    });
    return `(${parts.join("; ")})`;
  }

  function formatBibAuthorsApa(authors) {
    const list = Array.isArray(authors) ? authors : [];
    if (!list.length) return "Unknown.";
    const formatted = list.map((a) => {
      if (!a.family && a.literal) return a.literal;
      const init = getGivenInitials(a.given, true);
      return init ? `${a.family}, ${init}` : a.family;
    });
    if (formatted.length === 1) return formatted[0];
    if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
    return `${formatted.slice(0, -1).join(", ")}, & ${formatted[formatted.length - 1]}`;
  }

  function formatBibAuthorsChicago(authors) {
    const list = Array.isArray(authors) ? authors : [];
    if (!list.length) return "Unknown";
    const fmtFirst = (a) => (a.family ? (a.given ? `${a.family}, ${a.given}` : a.family) : a.literal || "Unknown");
    const fmtRest = (a) => (a.family ? (a.given ? `${a.given} ${a.family}` : a.family) : a.literal || "Unknown");
    if (list.length === 1) return fmtFirst(list[0]);
    if (list.length === 2) return `${fmtFirst(list[0])}, and ${fmtRest(list[1])}`;
    return `${fmtFirst(list[0])}, ${list.slice(1, -1).map(fmtRest).join(", ")}, and ${fmtRest(list[list.length - 1])}`;
  }

  function formatBibAuthorsMla(authors) {
    const list = Array.isArray(authors) ? authors : [];
    if (!list.length) return "Unknown";
    const fmtFirst = (a) => (a.family ? (a.given ? `${a.family}, ${a.given}` : a.family) : a.literal || "Unknown");
    if (list.length === 1) return fmtFirst(list[0]);
    if (list.length === 2) {
      const b = list[1].family ? (list[1].given ? `${list[1].given} ${list[1].family}` : list[1].family) : list[1].literal || "Unknown";
      return `${fmtFirst(list[0])}, and ${b}`;
    }
    return `${fmtFirst(list[0])}, et al.`;
  }

  function formatBibAuthorsIeee(authors) {
    const list = Array.isArray(authors) ? authors : [];
    if (!list.length) return "Unknown";
    const fmt = (a) => {
      if (!a.family && a.literal) return a.literal;
      const init = getGivenInitials(a.given, true);
      return init ? `${init} ${a.family}` : a.family;
    };
    if (list.length === 1) return fmt(list[0]);
    if (list.length === 2) return `${fmt(list[0])} and ${fmt(list[1])}`;
    return `${list.slice(0, -1).map(fmt).join(", ")}, and ${fmt(list[list.length - 1])}`;
  }

  function runsToPlainAndMarkdown(runs) {
    let text = "";
    let markdown = "";
    for (const r of runs) {
      if (!r || !r.text) continue;
      text += r.text;
      markdown += r.italic ? `*${r.text}*` : r.text;
    }
    return { text: cleanStr(text), markdown: markdown.replace(/\s{2,}/g, " ").trim() };
  }

  function formatBibliographyEntry(item, style, index) {
    const st = String(style || "apa7").toLowerCase();
    const it = item || {};
    const title = cleanStr(it.workTitle || it.citekey || "Untitled");
    const year = it.year != null ? String(it.year) : "n.d.";
    const journal = cleanStr(it.containerTitle || "");
    const vol = cleanStr(it.volume || "");
    const issue = cleanStr(it.issue || "");
    const pages = cleanStr(it.pages || "");
    const pub = cleanStr(it.publisher || "");
    const doi = cleanStr(it.doi || "").replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "");
    const runs = [];

    if (st === "chicago") {
      runs.push({ text: `${formatBibAuthorsChicago(it.authors)}. ${year}. `, italic: false });
      if (journal) {
        runs.push({ text: `"${title}." `, italic: false });
        runs.push({ text: journal, italic: true });
        if (vol) runs.push({ text: ` ${vol}`, italic: false });
        if (issue) runs.push({ text: `, no. ${issue}`, italic: false });
        if (pages) runs.push({ text: `: ${pages}`, italic: false });
        runs.push({ text: ".", italic: false });
      } else {
        runs.push({ text: title, italic: true });
        runs.push({ text: pub ? `. ${pub}.` : ".", italic: false });
      }
      if (doi) runs.push({ text: ` https://doi.org/${doi}.`, italic: false });
    } else if (st === "mla9") {
      runs.push({ text: `${formatBibAuthorsMla(it.authors)}. `, italic: false });
      if (journal) {
        runs.push({ text: `"${title}." `, italic: false });
        runs.push({ text: journal, italic: true });
        if (vol) runs.push({ text: `, vol. ${vol}`, italic: false });
        if (issue) runs.push({ text: `, no. ${issue}`, italic: false });
        runs.push({ text: `, ${year}`, italic: false });
        if (pages) runs.push({ text: `, pp. ${pages}`, italic: false });
        runs.push({ text: ".", italic: false });
      } else {
        runs.push({ text: title, italic: true });
        runs.push({ text: pub ? `, ${pub}, ${year}.` : `, ${year}.`, italic: false });
      }
      if (doi) runs.push({ text: ` https://doi.org/${doi}.`, italic: false });
    } else if (st === "ieee") {
      const n = index != null ? index : 1;
      runs.push({ text: `[${n}] ${formatBibAuthorsIeee(it.authors)}, "${title}," `, italic: false });
      if (journal) {
        runs.push({ text: journal, italic: true });
        if (vol) runs.push({ text: `, vol. ${vol}`, italic: false });
        if (issue) runs.push({ text: `, no. ${issue}`, italic: false });
        if (pages) runs.push({ text: `, pp. ${pages}`, italic: false });
        runs.push({ text: `, ${year}.`, italic: false });
      } else {
        runs.push({ text: pub ? `${pub}, ${year}.` : `${year}.`, italic: false });
      }
      if (doi) runs.push({ text: ` doi: ${doi}.`, italic: false });
    } else {
      // apa7 — APA 7 §9.14: when no author is present, move title to the author position
      const hasAuthors = Array.isArray(it.authors) && it.authors.length > 0;
      if (hasAuthors) {
        runs.push({ text: `${formatBibAuthorsApa(it.authors)} (${year}). `, italic: false });
        if (journal) {
          runs.push({ text: `${title}. `, italic: false });
          runs.push({ text: journal, italic: true });
          if (vol) {
            runs.push({ text: ", ", italic: false });
            runs.push({ text: vol, italic: true });
          }
          if (issue) runs.push({ text: `(${issue})`, italic: false });
          if (pages) runs.push({ text: `, ${pages}`, italic: false });
          runs.push({ text: ".", italic: false });
        } else {
          runs.push({ text: title, italic: true });
          runs.push({ text: pub ? `. ${pub}.` : ".", italic: false });
        }
      } else if (journal) {
        runs.push({ text: `${title}. (${year}). `, italic: false });
        runs.push({ text: journal, italic: true });
        if (vol) {
          runs.push({ text: ", ", italic: false });
          runs.push({ text: vol, italic: true });
        }
        if (issue) runs.push({ text: `(${issue})`, italic: false });
        if (pages) runs.push({ text: `, ${pages}`, italic: false });
        runs.push({ text: ".", italic: false });
      } else {
        runs.push({ text: title, italic: true });
        runs.push({ text: `. (${year}).${pub ? ` ${pub}.` : ""}`, italic: false });
      }
      if (doi) runs.push({ text: ` https://doi.org/${doi}`, italic: false });
    }

    const rendered = runsToPlainAndMarkdown(runs);
    return {
      citekey: normalizeCitekey(it.citekey || ""),
      runs,
      text: rendered.text,
      markdown: rendered.markdown,
    };
  }

  function sortKeyForAuthorYear(item) {
    const first = item && item.authors && item.authors.length ? getAuthorDisplayFamily(item.authors[0]) : item.citekey || "";
    const y = item && item.year != null ? String(item.year) : "9999";
    return `${first.toLowerCase()}|${y}|${String(item.workTitle || "").toLowerCase()}`;
  }

  function formatBibliography(items, style, opts) {
    const st = String(style || "apa7").toLowerCase();
    const o = opts || {};
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const unique = [];
    const seen = new Set();
    for (const it of list) {
      const ck = normalizeCitekey(it.citekey || it.id || "");
      if (!ck || seen.has(ck)) continue;
      seen.add(ck);
      unique.push(it);
    }

    if (st === "ieee") {
      const order = Array.isArray(o.citationOrder) ? o.citationOrder.map((k) => normalizeCitekey(k)) : [];
      unique.sort((a, b) => {
        const ia = order.indexOf(normalizeCitekey(a.citekey));
        const ib = order.indexOf(normalizeCitekey(b.citekey));
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return sortKeyForAuthorYear(a).localeCompare(sortKeyForAuthorYear(b));
      });
    } else {
      unique.sort((a, b) => sortKeyForAuthorYear(a).localeCompare(sortKeyForAuthorYear(b)));
    }

    return unique.map((it, idx) => formatBibliographyEntry(it, st, idx + 1));
  }

  function parseCitationGroupContent(inner) {
    const parts = String(inner || "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    const refs = [];
    for (const part of parts) {
      const m = /^@([A-Za-z0-9_.:-]+)(?:,\s*(?:pp?\.\s*)?([0-9ivxlcdmIVXLCDM]+(?:\s*[-–]\s*[0-9ivxlcdmIVXLCDM]+)?))?$/.exec(part);
      if (m) {
        refs.push({ citekey: normalizeCitekey(m[1]), page: cleanStr(m[2] || "") });
      }
    }
    return refs;
  }

  function replaceCitationsInText(input, itemByKey, style, opts) {
    const st = String(style || "apa7").toLowerCase();
    const o = opts || {};
    const emitTokens = o.emitTokens === true;
    const masked = maskCodeRegions(input);
    const src = masked.text;
    const map = itemByKey && typeof itemByKey.get === "function" ? itemByKey : toItemMapByCitekey(itemByKey);
    const citedKeys = [];
    const numberMap = new Map();
    const citationTokens = [];

    const registerKey = (ck) => {
      if (!ck) return;
      if (!citedKeys.includes(ck)) {
        citedKeys.push(ck);
        numberMap.set(ck, citedKeys.length);
      }
    };

    const resolveRef = (ref) => {
      const ck = normalizeCitekey(ref.citekey);
      registerKey(ck);
      const found = map.get(ck);
      return {
        citekey: ck,
        page: ref.page || "",
        item: found || { citekey: ck, authors: [{ family: ck, given: "", literal: "" }], year: null, workTitle: ck },
      };
    };

    // Bracketed citations: [@key, p. 12; @key2, pp. 4-5]
    let out = "";
    let i = 0;
    while (i < src.length) {
      if (src[i] === "[" && src[i + 1] === "@") {
        const closeIdx = src.indexOf("]", i + 2);
        if (closeIdx > i + 2) {
          const inner = src.slice(i + 1, closeIdx);
          const refs = parseCitationGroupContent(inner);
          if (refs.length) {
            const resolved = refs.map(resolveRef);
            const formatted = formatInlineCitation(resolved, st, { numberMap });
            const id = citationTokens.length;
            citationTokens.push({ id, refs: resolved, formatted });
            if (emitTokens) {
              out += `${SENTINEL_CITE_START}${id}${SENTINEL_CITE_END}`;
            } else {
              out += formatted;
            }
            i = closeIdx + 1;
            continue;
          }
        }
      }
      // Standalone @citekey (skip email addresses by checking preceding char without lookbehind)
      if (src[i] === "@") {
        const prev = i > 0 ? src[i - 1] : " ";
        const validPrev = /[\s(\[{;,>"'\u201C]/.test(prev) || i === 0;
        if (validPrev) {
          const m = /^@([A-Za-z][A-Za-z0-9_.:-]*)/.exec(src.slice(i));
          if (m) {
            const rawKey = m[1].replace(/[.,;:!?)]+$/g, "");
            const ck = normalizeCitekey(rawKey);
            const restAfter = src.slice(i + 1 + rawKey.length);
            const looksLikeEmailDomain = /^[a-z0-9-]+\.[a-z]{2,}/i.test(rawKey) && !map.has(ck);
            if (!looksLikeEmailDomain && map.has(ck)) {
              const resolved = [resolveRef({ citekey: ck, page: "" })];
              const formatted = formatInlineCitation(resolved, st, { numberMap });
              const id = citationTokens.length;
              citationTokens.push({ id, refs: resolved, formatted });
              if (emitTokens) {
                out += `${SENTINEL_CITE_START}${id}${SENTINEL_CITE_END}`;
              } else {
                out += formatted;
              }
              i += 1 + rawKey.length;
              continue;
            }
            void restAfter;
          }
        }
      }
      out += src[i];
      i++;
    }

    return {
      text: restoreCodeRegions(out, masked.stash),
      citedKeys,
      citationOrder: [...citedKeys],
      citationTokens,
    };
  }

  // ── Pure-JS UTF-8, CRC-32 & PKZIP (STORE) ────────────────────────────────────

  function utf8Encode(str) {
    const s = String(str || "");
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(s);
    }
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let cp = s.charCodeAt(i);
      if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length) {
        const next = s.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          cp = ((cp - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
          i++;
        }
      }
      if (cp < 0x80) out.push(cp);
      else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
      else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    }
    return new Uint8Array(out);
  }

  function utf8Decode(bytes) {
    const arr = ArrayBuffer.isView(bytes)
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Object.prototype.toString.call(bytes) === "[object ArrayBuffer]"
      ? new Uint8Array(bytes)
      : new Uint8Array(bytes || 0);
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("utf-8").decode(arr);
    }
    let out = "";
    for (let i = 0; i < arr.length; i++) {
      const b = arr[i];
      if (b < 0x80) out += String.fromCharCode(b);
      else if ((b & 0xe0) === 0xc0 && i + 1 < arr.length) {
        out += String.fromCharCode(((b & 0x1f) << 6) | (arr[i + 1] & 0x3f));
        i += 1;
      } else if ((b & 0xf0) === 0xe0 && i + 2 < arr.length) {
        out += String.fromCharCode(((b & 0x0f) << 12) | ((arr[i + 1] & 0x3f) << 6) | (arr[i + 2] & 0x3f));
        i += 2;
      } else if ((b & 0xf8) === 0xf0 && i + 3 < arr.length) {
        const cp = ((b & 0x07) << 18) | ((arr[i + 1] & 0x3f) << 12) | ((arr[i + 2] & 0x3f) << 6) | (arr[i + 3] & 0x3f);
        const adj = cp - 0x10000;
        out += String.fromCharCode(0xd800 + (adj >> 10), 0xdc00 + (adj & 0x3ff));
        i += 3;
      }
    }
    return out;
  }

  const CRC32_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    const arr = ArrayBuffer.isView(bytes)
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Object.prototype.toString.call(bytes) === "[object ArrayBuffer]"
      ? new Uint8Array(bytes)
      : utf8Encode(bytes);
    let c = 0xffffffff;
    for (let i = 0; i < arr.length; i++) {
      c = CRC32_TABLE[(c ^ arr[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function writeU16(view, offset, val) {
    view.setUint16(offset, val & 0xffff, true);
  }

  function writeU32(view, offset, val) {
    view.setUint32(offset, val >>> 0, true);
  }

  function buildZip(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const localChunks = [];
    const centralChunks = [];
    let offset = 0;

    // DOS timestamp for deterministic reproducible builds (2026-01-01 00:00:00)
    const dosTime = 0;
    const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

    for (const entry of list) {
      const nameBytes = utf8Encode(entry.name);
      const dataBytes = ArrayBuffer.isView(entry.data)
        ? new Uint8Array(entry.data.buffer, entry.data.byteOffset, entry.data.byteLength)
        : Object.prototype.toString.call(entry.data) === "[object ArrayBuffer]"
        ? new Uint8Array(entry.data)
        : utf8Encode(String(entry.data || ""));
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local File Header (30 bytes + name)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lhv = new DataView(localHeader.buffer);
      writeU32(lhv, 0, 0x04034b50);
      writeU16(lhv, 4, 20); // version needed
      writeU16(lhv, 6, 0x0800); // UTF-8 filename flag
      writeU16(lhv, 8, 0); // STORE (uncompressed)
      writeU16(lhv, 10, dosTime);
      writeU16(lhv, 12, dosDate);
      writeU32(lhv, 14, crc);
      writeU32(lhv, 18, size);
      writeU32(lhv, 22, size);
      writeU16(lhv, 26, nameBytes.length);
      writeU16(lhv, 28, 0); // extra length
      localHeader.set(nameBytes, 30);

      localChunks.push(localHeader, dataBytes);

      // Central Directory Header (46 bytes + name)
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const chv = new DataView(centralHeader.buffer);
      writeU32(chv, 0, 0x02014b50);
      writeU16(chv, 4, 20); // version made by
      writeU16(chv, 6, 20); // version needed
      writeU16(chv, 8, 0x0800); // UTF-8 filename flag
      writeU16(chv, 10, 0); // STORE
      writeU16(chv, 12, dosTime);
      writeU16(chv, 14, dosDate);
      writeU32(chv, 16, crc);
      writeU32(chv, 20, size);
      writeU32(chv, 24, size);
      writeU16(chv, 28, nameBytes.length);
      writeU16(chv, 30, 0); // extra length
      writeU16(chv, 32, 0); // comment length
      writeU16(chv, 34, 0); // disk number
      writeU16(chv, 36, 0); // internal attrs
      writeU32(chv, 38, 0); // external attrs
      writeU32(chv, 42, offset); // local header offset
      centralHeader.set(nameBytes, 46);
      centralChunks.push(centralHeader);

      offset += localHeader.length + dataBytes.length;
    }

    const centralOffset = offset;
    let centralSize = 0;
    for (const c of centralChunks) centralSize += c.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    writeU32(ev, 0, 0x06054b50);
    writeU16(ev, 4, 0);
    writeU16(ev, 6, 0);
    writeU16(ev, 8, list.length);
    writeU16(ev, 10, list.length);
    writeU32(ev, 12, centralSize);
    writeU32(ev, 16, centralOffset);
    writeU16(ev, 20, 0);

    const totalSize = offset + centralSize + eocd.length;
    const result = new Uint8Array(totalSize);
    let pos = 0;
    for (const chunk of localChunks) {
      result.set(chunk, pos);
      pos += chunk.length;
    }
    for (const chunk of centralChunks) {
      result.set(chunk, pos);
      pos += chunk.length;
    }
    result.set(eocd, pos);
    return result;
  }

  const INFLATE_LEN_BASE = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
    35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
  ];
  const INFLATE_LEN_EXTRA = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
    3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
  ];
  const INFLATE_DIST_BASE = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
    257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
  ];
  const INFLATE_DIST_EXTRA = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
    7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
  ];
  const INFLATE_CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  function buildHuffmanTable(lengths) {
    let maxBits = 0;
    const blCount = new Int32Array(16);
    for (let i = 0; i < lengths.length; i++) {
      const len = lengths[i] || 0;
      if (len > 0) {
        if (len > 15) throw new Error("Invalid Huffman code length");
        blCount[len]++;
        if (len > maxBits) maxBits = len;
      }
    }
    const nextCode = new Int32Array(16);
    let code = 0;
    for (let bits = 1; bits <= maxBits; bits++) {
      code = (code + blCount[bits - 1]) << 1;
      nextCode[bits] = code;
    }
    const map = new Map();
    for (let sym = 0; sym < lengths.length; sym++) {
      const len = lengths[sym] || 0;
      if (len > 0) {
        const c = nextCode[len]++;
        map.set((len << 16) | c, sym);
      }
    }
    return { map, maxBits };
  }

  let FIXED_LIT_TABLE = null;
  let FIXED_DIST_TABLE = null;
  function getFixedHuffmanTables() {
    if (!FIXED_LIT_TABLE) {
      const litLens = new Int32Array(288);
      for (let i = 0; i <= 143; i++) litLens[i] = 8;
      for (let i = 144; i <= 255; i++) litLens[i] = 9;
      for (let i = 256; i <= 279; i++) litLens[i] = 7;
      for (let i = 280; i <= 287; i++) litLens[i] = 8;
      FIXED_LIT_TABLE = buildHuffmanTable(litLens);
      const distLens = new Int32Array(32);
      for (let i = 0; i < 32; i++) distLens[i] = 5;
      FIXED_DIST_TABLE = buildHuffmanTable(distLens);
    }
    return { lit: FIXED_LIT_TABLE, dist: FIXED_DIST_TABLE };
  }

  const MAX_ZIP_ENTRIES = 4096;
  const MAX_ZIP_ENTRY_BYTES = 32 * 1024 * 1024;
  const MAX_ZIP_TOTAL_INFLATED_BYTES = 128 * 1024 * 1024;
  const MAX_ZIP_EXPANSION_RATIO = 100;
  const ZIP_EXPANSION_CHECK_THRESHOLD = 1024 * 1024;

  function assertSafeZipEntryName(name) {
    const raw = String(name == null ? "" : name);
    if (!raw) throw new Error("Invalid ZIP entry: empty filename");
    if (raw.indexOf("\u0000") !== -1) {
      throw new Error(`Unsafe ZIP entry name (NUL byte): "${raw}"`);
    }
    if (raw.startsWith("/") || raw.startsWith("\\") || /^[A-Za-z]:/.test(raw)) {
      throw new Error(`Unsafe ZIP entry name (absolute path): "${raw}"`);
    }
    const parts = raw.replace(/\\/g, "/").split("/");
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === "..") {
        throw new Error(`Unsafe ZIP entry name (path traversal): "${raw}"`);
      }
    }
  }

  function assertNoOverlapZipSpan(spans, start, end, name) {
    let lo = 0;
    let hi = spans.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (spans[mid].start < start) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0 && spans[lo - 1].end > start) {
      throw new Error(`Overlapping ZIP local header detected for "${name}"`);
    }
    if (lo < spans.length && end > spans[lo].start) {
      throw new Error(`Overlapping ZIP local header detected for "${name}"`);
    }
    spans.splice(lo, 0, { start, end });
  }

  function inflateRawBytes(input, opts) {
    const src = ArrayBuffer.isView(input)
      ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
      : Object.prototype.toString.call(input) === "[object ArrayBuffer]"
      ? new Uint8Array(input)
      : new Uint8Array(input || 0);
    const o = opts && typeof opts === "object" ? opts : {};
    const maxBytes = Number.isFinite(o.maxBytes) && o.maxBytes >= 0
      ? Math.min(MAX_ZIP_ENTRY_BYTES, o.maxBytes)
      : MAX_ZIP_ENTRY_BYTES;
    const compLen = Math.max(1, src.length);
    const checkOutLimit = (nextLen) => {
      if (nextLen > maxBytes) {
        throw new Error(`DEFLATE stream exceeds ${Math.round(MAX_ZIP_ENTRY_BYTES / (1024 * 1024))} MiB entry or total safety limit`);
      }
      if (nextLen > ZIP_EXPANSION_CHECK_THRESHOLD && nextLen / compLen > MAX_ZIP_EXPANSION_RATIO) {
        throw new Error(`DEFLATE stream exceeds ${MAX_ZIP_EXPANSION_RATIO}x compression ratio safety limit`);
      }
    };

    let bytePos = 0;
    let bitBuf = 0;
    let bitCount = 0;
    const readBits = (n) => {
      while (bitCount < n) {
        if (bytePos >= src.length) throw new Error("Unexpected end of DEFLATE stream");
        bitBuf |= src[bytePos++] << bitCount;
        bitCount += 8;
      }
      const val = bitBuf & ((1 << n) - 1);
      bitBuf >>>= n;
      bitCount -= n;
      return val;
    };
    const decodeSym = (tbl) => {
      let code = 0;
      for (let len = 1; len <= tbl.maxBits; len++) {
        code = (code << 1) | readBits(1);
        const sym = tbl.map.get((len << 16) | code);
        if (sym !== undefined) return sym;
      }
      throw new Error("Invalid Huffman code in DEFLATE stream");
    };
    const out = [];
    let bfinal = 0;
    while (!bfinal) {
      bfinal = readBits(1);
      const btype = readBits(2);
      if (btype === 0) {
        bitBuf = 0;
        bitCount = 0;
        if (bytePos + 4 > src.length) throw new Error("Truncated stored DEFLATE block");
        const len = src[bytePos] | (src[bytePos + 1] << 8);
        const nlen = src[bytePos + 2] | (src[bytePos + 3] << 8);
        bytePos += 4;
        if (((len ^ nlen) & 0xffff) !== 0xffff) throw new Error("Corrupt stored DEFLATE block length");
        if (bytePos + len > src.length) throw new Error("Truncated stored DEFLATE payload");
        checkOutLimit(out.length + len);
        for (let i = 0; i < len; i++) out.push(src[bytePos++]);
      } else if (btype === 1 || btype === 2) {
        let litTbl;
        let distTbl;
        if (btype === 1) {
          const fixed = getFixedHuffmanTables();
          litTbl = fixed.lit;
          distTbl = fixed.dist;
        } else {
          const hlit = readBits(5) + 257;
          const hdist = readBits(5) + 1;
          const hclen = readBits(4) + 4;
          const clLens = new Int32Array(19);
          for (let i = 0; i < hclen; i++) clLens[INFLATE_CL_ORDER[i]] = readBits(3);
          const clTbl = buildHuffmanTable(clLens);
          const totalLens = hlit + hdist;
          const allLens = new Int32Array(totalLens);
          let idx = 0;
          while (idx < totalLens) {
            const sym = decodeSym(clTbl);
            if (sym < 16) allLens[idx++] = sym;
            else if (sym === 16) {
              if (idx === 0) throw new Error("Invalid repeat-previous length code");
              const rep = 3 + readBits(2);
              const prev = allLens[idx - 1];
              for (let r = 0; r < rep && idx < totalLens; r++) allLens[idx++] = prev;
            } else if (sym === 17) {
              const rep = 3 + readBits(3);
              for (let r = 0; r < rep && idx < totalLens; r++) allLens[idx++] = 0;
            } else if (sym === 18) {
              const rep = 11 + readBits(7);
              for (let r = 0; r < rep && idx < totalLens; r++) allLens[idx++] = 0;
            } else throw new Error("Invalid code-length symbol in DEFLATE stream");
          }
          litTbl = buildHuffmanTable(allLens.subarray(0, hlit));
          distTbl = buildHuffmanTable(allLens.subarray(hlit, totalLens));
        }
        while (true) {
          const sym = decodeSym(litTbl);
          if (sym < 256) {
            checkOutLimit(out.length + 1);
            out.push(sym);
          } else if (sym === 256) break;
          else if (sym <= 285) {
            const lIdx = sym - 257;
            const len = INFLATE_LEN_BASE[lIdx] + (INFLATE_LEN_EXTRA[lIdx] ? readBits(INFLATE_LEN_EXTRA[lIdx]) : 0);
            const dSym = decodeSym(distTbl);
            if (dSym > 29) throw new Error("Invalid distance symbol in DEFLATE stream");
            const dist = INFLATE_DIST_BASE[dSym] + (INFLATE_DIST_EXTRA[dSym] ? readBits(INFLATE_DIST_EXTRA[dSym]) : 0);
            if (dist <= 0 || dist > out.length) throw new Error("Invalid back-reference distance in DEFLATE stream");
            checkOutLimit(out.length + len);
            for (let k = 0; k < len; k++) out.push(out[out.length - dist]);
          } else throw new Error("Invalid literal/length symbol in DEFLATE stream");
        }
      } else {
        throw new Error("Invalid DEFLATE block type (3)");
      }
    }
    return new Uint8Array(out);
  }

  function parseZipEntries(bytes) {
    const arr = ArrayBuffer.isView(bytes)
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Object.prototype.toString.call(bytes) === "[object ArrayBuffer]"
      ? new Uint8Array(bytes)
      : new Uint8Array(bytes || 0);
    if (arr.length < 22) throw new Error("Invalid ZIP: archive too small");
    const view = new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
    let eocdOffset = -1;
    const minOff = Math.max(0, arr.length - 65557);
    for (let i = arr.length - 22; i >= minOff; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        const cLen = view.getUint16(i + 20, true);
        if (i + 22 + cLen <= arr.length) {
          eocdOffset = i;
          break;
        }
      }
    }
    if (eocdOffset < 0) throw new Error("Invalid ZIP: EOCD signature not found");
    const entryCount = view.getUint16(eocdOffset + 10, true);
    if (entryCount > MAX_ZIP_ENTRIES) {
      throw new Error(`Invalid ZIP: entry count exceeds safety limit (${MAX_ZIP_ENTRIES})`);
    }
    const cdSize = view.getUint32(eocdOffset + 12, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    const cdEnd = cdOffset + cdSize;
    if (cdOffset > arr.length || cdEnd > arr.length || cdEnd > eocdOffset) {
      throw new Error("Invalid ZIP: Central Directory out of bounds");
    }

    const out = [];
    const usedSpans = [];
    let totalInflated = 0;
    for (let n = 0; n < entryCount; n++) {
      if (cdOffset + 46 > cdEnd || view.getUint32(cdOffset, true) !== 0x02014b50) {
        throw new Error("Invalid ZIP: Central Directory signature mismatch or out of bounds");
      }
      const method = view.getUint16(cdOffset + 10, true);
      const crc = view.getUint32(cdOffset + 16, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const uncompSize = view.getUint32(cdOffset + 24, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localOff = view.getUint32(cdOffset + 42, true);
      const nextCdOff = cdOffset + 46 + nameLen + extraLen + commentLen;
      if (nextCdOff > cdEnd) {
        throw new Error("Invalid ZIP: Central Directory entry out of bounds");
      }
      const name = utf8Decode(arr.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset = nextCdOff;

      assertSafeZipEntryName(name);
      if (uncompSize > MAX_ZIP_ENTRY_BYTES) {
        throw new Error(`ZIP entry "${name}" exceeds ${Math.round(MAX_ZIP_ENTRY_BYTES / (1024 * 1024))} MiB entry limit`);
      }
      if (totalInflated + uncompSize > MAX_ZIP_TOTAL_INFLATED_BYTES) {
        throw new Error(`ZIP archive exceeds ${Math.round(MAX_ZIP_TOTAL_INFLATED_BYTES / (1024 * 1024))} MiB total inflated limit`);
      }
      if (method === 8 && uncompSize > ZIP_EXPANSION_CHECK_THRESHOLD && uncompSize / Math.max(1, compSize) > MAX_ZIP_EXPANSION_RATIO) {
        throw new Error(`ZIP entry "${name}" exceeds ${MAX_ZIP_EXPANSION_RATIO}x compression ratio limit`);
      }

      if (localOff + 30 > arr.length || view.getUint32(localOff, true) !== 0x04034b50) {
        throw new Error(`Invalid ZIP: Local header mismatch or out of bounds for ${name}`);
      }
      const lhNameLen = view.getUint16(localOff + 26, true);
      const lhExtraLen = view.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lhNameLen + lhExtraLen;
      const dataEnd = dataStart + compSize;
      if (dataStart > arr.length || dataEnd > arr.length) {
        throw new Error(`Invalid ZIP: entry payload out of bounds for ${name}`);
      }
      assertNoOverlapZipSpan(usedSpans, localOff, dataEnd, name);

      const compData = arr.subarray(dataStart, dataEnd);
      const remainingBudget = MAX_ZIP_TOTAL_INFLATED_BYTES - totalInflated;
      let rawBytes;
      if (method === 8) {
        rawBytes = inflateRawBytes(compData, { maxBytes: Math.min(MAX_ZIP_ENTRY_BYTES, remainingBudget) });
      } else {
        if (compSize > MAX_ZIP_ENTRY_BYTES || compSize > remainingBudget) {
          throw new Error(`ZIP entry "${name}" exceeds safety byte limit`);
        }
        rawBytes = compData;
      }
      totalInflated += rawBytes.length;
      if (totalInflated > MAX_ZIP_TOTAL_INFLATED_BYTES) {
        throw new Error(`ZIP archive exceeds ${Math.round(MAX_ZIP_TOTAL_INFLATED_BYTES / (1024 * 1024))} MiB total inflated limit`);
      }

      const computedCrc = crc32(rawBytes);
      let cachedText = undefined;
      out.push({
        name,
        method,
        crc,
        computedCrc,
        crcValid: (method !== 0 && method !== 8) || crc === computedCrc,
        size: uncompSize,
        data: rawBytes,
        getText() {
          if (cachedText === undefined) {
            cachedText = method === 0 || method === 8 ? utf8Decode(rawBytes) : null;
          }
          return cachedText;
        },
        get text() {
          return this.getText();
        },
      });
    }
    return out;
  }

  function decodeXmlEntities(str) {
    return String(str || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#([0-9]+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
      .replace(/&amp;/g, "&");
  }

  function stripYamlFrontmatter(markdown) {
    const raw = String(markdown || "");
    const m = /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/.exec(raw);
    if (!m) return { body: raw, frontmatterRaw: "", frontmatter: {} };
    return {
      body: raw.slice(m[0].length),
      frontmatterRaw: m[1] || "",
      frontmatter: parseFrontmatterBlock(raw).frontmatter,
    };
  }

  /**
   * Reverse Advisor / Reviewer Word (.docx) Margin-Comment Importer.
   * Parses `word/comments.xml` + `word/document.xml` (STORE or DEFLATE) and aligns
   * each Word margin comment back to its exact phrase/paragraph in `markdownText`,
   * inserting `%% [Author]: Comment %%` non-destructively.
   */
  function importDocxCommentsToMarkdown(docxBytes, markdownText, opts) {
    const o = opts || {};
    const entries = parseZipEntries(docxBytes);
    const commentsEntry = entries.find((e) => e.name === "word/comments.xml");
    const docEntry = entries.find((e) => e.name === "word/document.xml");
    if (!docEntry) {
      const hasQdpx = entries.some((e) => /(?:^|\/)project\.qde$/i.test(e.name) || /\.qdc$/i.test(e.name));
      const hasShareKit = entries.some((e) => /(?:^|\/)(?:00_Contents|Contents|00_START_HERE|00_SHARE_KIT_MANIFEST)\.md$/i.test(e.name) || /Methodology_Pack\.md$/i.test(e.name));
      if (hasQdpx) {
        throw new Error("Archive is missing word/document.xml — this is a REFI-QDA project (.qdpx), not a Word (.docx) manuscript. Open .qdpx archives in Qualitative Studio → REFI-QDA (.qdpx).");
      }
      if (hasShareKit) {
        throw new Error("Archive is missing word/document.xml — this is a Colleague Share Kit (.zip), not a Word (.docx) manuscript. Open Share Kit .zip files in Command Center → Share & Diff.");
      }
      throw new Error("Archive is missing word/document.xml — not a valid Word (.docx) document.");
    }
    const srcMd = String(markdownText || "");
    if (!commentsEntry || !commentsEntry.text) {
      return { markdown: srcMd, totalComments: 0, matched: [], unmatched: [] };
    }

    // 1. Parse word/comments.xml
    const commentById = new Map();
    const cRe = /<w:comment\b([^>]*)>([\s\S]*?)<\/w:comment>/gi;
    let cm;
    while ((cm = cRe.exec(commentsEntry.text))) {
      const attrs = cm[1] || "";
      const idM = /\bw:id="([^"]+)"/i.exec(attrs);
      if (!idM) continue;
      const authorM = /\bw:author="([^"]*)"/i.exec(attrs);
      const dateM = /\bw:date="([^"]*)"/i.exec(attrs);
      const tParts = [];
      const tRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
      let tm;
      while ((tm = tRe.exec(cm[2]))) tParts.push(decodeXmlEntities(tm[1]));
      const text = tParts.join("").replace(/\s+/g, " ").trim();
      if (!text) continue;
      commentById.set(idM[1], {
        id: idM[1],
        author: decodeXmlEntities(authorM ? authorM[1] : "Reviewer").trim() || "Reviewer",
        date: dateM ? dateM[1].slice(0, 10) : "",
        text,
        anchorText: "",
        paragraphText: "",
      });
    }

    // 2. Walk word/document.xml paragraphs to capture exact commentRangeStart..End anchor spans
    if (docEntry && docEntry.text) {
      const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/gi;
      let pm;
      const openIds = new Set();
      while ((pm = pRe.exec(docEntry.text))) {
        const pXml = pm[1];
        let pText = "";
        const tokRe = /<w:commentRangeStart\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:commentRangeEnd\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:commentReference\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
        let tk;
        const touchedInPara = new Set();
        while ((tk = tokRe.exec(pXml))) {
          if (tk[1] !== undefined) {
            openIds.add(tk[1]);
            touchedInPara.add(tk[1]);
          } else if (tk[2] !== undefined) {
            openIds.delete(tk[2]);
            touchedInPara.add(tk[2]);
          } else if (tk[3] !== undefined) {
            touchedInPara.add(tk[3]);
          } else if (tk[4] !== undefined) {
            const chunk = decodeXmlEntities(tk[4]);
            pText += chunk;
            for (const oid of openIds) {
              const rec = commentById.get(oid);
              if (rec) rec.anchorText += chunk;
            }
          }
        }
        const cleanPara = pText.replace(/\s+/g, " ").trim();
        for (const tid of touchedInPara) {
          const rec = commentById.get(tid);
          if (rec && !rec.paragraphText) rec.paragraphText = cleanPara;
        }
      }
    }

    // 3. Match each comment back to markdownText (outside YAML frontmatter)
    const { body, frontmatterRaw } = stripYamlFrontmatter(srcMd);
    const fmPrefix = frontmatterRaw ? srcMd.slice(0, srcMd.length - body.length) : "";
    let workingBody = body;
    const matched = [];
    const unmatched = [];

    const normAlpha = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/%%[\s\S]*?%%/g, "")
        .replace(/\[@[^\]]+\]/g, "")
        .replace(/[^a-z0-9\u00C0-\u024F]+/gi, " ")
        .trim();

    for (const rec of commentById.values()) {
      const tagPrefix = o.includeDate && rec.date ? `[${rec.author} · ${rec.date}]` : `[${rec.author}]`;
      const commentToken = `%% ${tagPrefix}: ${rec.text} %%`;
      if (workingBody.includes(rec.text)) {
        matched.push({ id: rec.id, author: rec.author, text: rec.text, anchor: rec.anchorText || rec.paragraphText, status: "already-present" });
        continue;
      }

      const candidates = [rec.anchorText, rec.paragraphText]
        .map((s) => String(s || "").replace(/\s+/g, " ").trim())
        .filter((s) => s.length >= 6);

      let insertPos = -1;
      let matchedAnchor = "";

      // Pass A: Exact substring match in Markdown body
      for (const cand of candidates) {
        const idx = workingBody.indexOf(cand);
        if (idx >= 0) {
          insertPos = idx + cand.length;
          matchedAnchor = cand;
          break;
        }
        // Try trailing 48-char phrase (survives inline Markdown citation differences)
        if (cand.length > 48) {
          const tail = cand.slice(-48).trim();
          const tIdx = workingBody.indexOf(tail);
          if (tIdx >= 0) {
            insertPos = tIdx + tail.length;
            matchedAnchor = tail;
            break;
          }
        }
      }

      // Pass B: Paragraph-level normalized lexical overlap
      if (insertPos < 0 && candidates.length) {
        const wantWords = new Set(normAlpha(candidates[0]).split(/\s+/).filter((w) => w.length >= 4));
        if (wantWords.size >= 2) {
          const lines = workingBody.split("\n");
          let bestLine = -1;
          let bestScore = 0;
          let charCursor = 0;
          const lineEnds = [];
          for (let li = 0; li < lines.length; li++) {
            const ln = lines[li];
            lineEnds.push(charCursor + ln.length);
            charCursor += ln.length + 1;
            if (!ln.trim() || ln.trim().startsWith("#") || ln.trim().startsWith("```")) continue;
            const lw = normAlpha(ln).split(/\s+/).filter((w) => w.length >= 4);
            let hits = 0;
            for (const w of lw) if (wantWords.has(w)) hits++;
            const score = hits / Math.max(1, wantWords.size);
            if (score > bestScore && hits >= 2) {
              bestScore = score;
              bestLine = li;
            }
          }
          if (bestLine >= 0 && bestScore >= 0.35) {
            insertPos = lineEnds[bestLine];
            matchedAnchor = lines[bestLine].trim().slice(0, 80);
          }
        }
      }

      if (insertPos >= 0) {
        workingBody = `${workingBody.slice(0, insertPos)} ${commentToken}${workingBody.slice(insertPos)}`;
        matched.push({ id: rec.id, author: rec.author, date: rec.date, text: rec.text, anchor: matchedAnchor, status: "injected" });
      } else {
        unmatched.push({ id: rec.id, author: rec.author, date: rec.date, text: rec.text, anchor: rec.anchorText || rec.paragraphText });
      }
    }

    if (unmatched.length && o.appendUnmatchedSection !== false) {
      const appendix = [
        "",
        "## Unanchored Reviewer Comments (Imported from Word)",
        ...unmatched.map((u) => `- %% [${u.author}]: ${u.text} %% *(Word anchor: "${(u.anchor || "").slice(0, 80)}")*`),
      ].join("\n");
      workingBody = workingBody.replace(/\s*$/, "") + "\n" + appendix + "\n";
    }

    return {
      markdown: fmPrefix + workingBody,
      totalComments: commentById.size,
      matched,
      unmatched,
    };
  }

  // ── Pure-JS OOXML (.docx) Compiler ───────────────────────────────────────────

  function xmlEscape(str) {
    return String(str == null ? "" : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function buildZoteroFieldInstr(citationRefs, formattedText) {
    const refs = Array.isArray(citationRefs) ? citationRefs : [];
    const citationItems = refs.map((r, idx) => {
      const it = r.item || r;
      const cslAuthors = (it.authors || []).map((a) =>
        a.family ? { family: a.family, given: a.given || "" } : { literal: a.literal || "Unknown" }
      );
      const itemData = {
        id: it.citekey || `item-${idx + 1}`,
        type: it.type || (it.containerTitle ? "article-journal" : "book"),
        title: it.workTitle || it.citekey || "Untitled",
      };
      if (it.citekey) itemData["citation-key"] = normalizeCitekey(it.citekey);
      if (cslAuthors.length) itemData.author = cslAuthors;
      if (it.year != null) itemData.issued = { "date-parts": [[Number(it.year)]] };
      if (it.containerTitle) itemData["container-title"] = it.containerTitle;
      if (it.volume) itemData.volume = it.volume;
      if (it.issue) itemData.issue = it.issue;
      if (it.pages) itemData.page = it.pages;
      if (it.publisher) itemData.publisher = it.publisher;
      if (it.doi) itemData.DOI = it.doi;
      const entry = {
        id: itemData.id,
        uris: [`http://zotero.org/users/local/${itemData.id}`],
        itemData,
      };
      if (r.page) entry.locator = String(r.page);
      return entry;
    });
    const payload = {
      citationID: `loom_${Math.abs(hashSimple(formattedText + citationItems.length)) % 999999}`,
      properties: {
        formattedCitation: String(formattedText || ""),
        plainCitation: String(formattedText || ""),
      },
      citationItems,
      schema: "https://github.com/citation-style-language/schema/raw/master/csl-citation.json",
    };
    return ` ADDIN ZOTERO_ITEM CSL_CITATION ${JSON.stringify(payload)} `;
  }

  function buildDocxRun(text, fmt) {
    const f = fmt || {};
    const rPr = [];
    if (f.bold) rPr.push("<w:b/>");
    if (f.italic) rPr.push("<w:i/>");
    if (f.code) rPr.push('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>');
    const rPrXml = rPr.length ? `<w:rPr>${rPr.join("")}</w:rPr>` : "";
    return `<w:r>${rPrXml}<w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;
  }

  function buildZoteroFieldXml(token) {
    const instr = buildZoteroFieldInstr(token.refs, token.formatted);
    return [
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r>',
      `<w:r><w:instrText xml:space="preserve">${xmlEscape(instr)}</w:instrText></w:r>`,
      '<w:r><w:fldChar w:fldCharType="separate"/></w:r>',
      buildDocxRun(token.formatted, {}),
      '<w:r><w:fldChar w:fldCharType="end"/></w:r>',
    ].join("");
  }

  function parseInlineSegments(text, citationTokens, opts) {
    const useZoteroFields = Boolean(opts && opts.zoteroFieldCodes);
    const segments = [];
    const tokenRe = /(\uE001LOOMCMT:\d+\uE002|\uE003LOOMCITE:\d+\uE004|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let last = 0;
    let m;
    while ((m = tokenRe.exec(text))) {
      if (m.index > last) {
        segments.push({ kind: "text", text: text.slice(last, m.index) });
      }
      const tok = m[0];
      if (tok.startsWith(SENTINEL_CMT_START)) {
        const id = Number(tok.slice(SENTINEL_CMT_START.length, -1));
        segments.push({ kind: "comment", id });
      } else if (tok.startsWith(SENTINEL_CITE_START)) {
        const id = Number(tok.slice(SENTINEL_CITE_START.length, -1));
        const ct = citationTokens[id];
        if (ct) {
          if (useZoteroFields) segments.push({ kind: "zotero-cite", token: ct });
          else segments.push({ kind: "text", text: ct.formatted });
        }
      } else if (tok.startsWith("**") && tok.endsWith("**")) {
        segments.push({ kind: "text", text: tok.slice(2, -2), bold: true });
      } else if (tok.startsWith("*") && tok.endsWith("*")) {
        segments.push({ kind: "text", text: tok.slice(1, -1), italic: true });
      } else if (tok.startsWith("`") && tok.endsWith("`")) {
        segments.push({ kind: "text", text: tok.slice(1, -1), code: true });
      }
      last = m.index + tok.length;
    }
    if (last < text.length) {
      segments.push({ kind: "text", text: text.slice(last) });
    }
    return segments;
  }

  function buildDocxParagraph(segments, styleId, activeCommentIds) {
    const pPr = styleId ? `<w:pPr><w:pStyle w:val="${xmlEscape(styleId)}"/></w:pPr>` : "";
    const bodyParts = [];
    const inlineComments = [];
    for (const seg of segments) {
      if (seg.kind === "comment") {
        inlineComments.push(seg.id);
        activeCommentIds.add(seg.id);
      } else if (seg.kind === "zotero-cite") {
        bodyParts.push(buildZoteroFieldXml(seg.token));
      } else if (seg.text) {
        bodyParts.push(buildDocxRun(seg.text, seg));
      }
    }
    const starts = inlineComments.map((id) => `<w:commentRangeStart w:id="${id}"/>`).join("");
    const ends = inlineComments
      .map(
        (id) =>
          `<w:commentRangeEnd w:id="${id}"/><w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:commentReference w:id="${id}"/></w:r>`
      )
      .join("");
    return `<w:p>${pPr}${starts}${bodyParts.join("")}${ends}</w:p>`;
  }

  function buildDocxStylesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:sz w:val="22"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="280" w:after="120"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="1E293B"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="240" w:after="80"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="334155"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="180" w:after="60"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="23"/><w:color w:val="475569"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720" w:right="360"/><w:spacing w:before="80" w:after="80"/><w:pBdr><w:left w:val="single" w:sz="12" w:space="12" w:color="C2410C"/></w:pBdr></w:pPr><w:rPr><w:i/><w:color w:val="334155"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Bibliography"><w:name w:val="Bibliography"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720" w:hanging="720"/><w:spacing w:after="100"/></w:pPr></w:style>',
      '<w:style w:type="character" w:styleId="CommentReference"><w:name w:val="annotation reference"/><w:rPr><w:sz w:val="16"/><w:vertAlign w:val="superscript"/></w:rPr></w:style>',
      "</w:styles>",
    ].join("");
  }

  function buildDocxCommentsXml(comments, author, dateIso) {
    const a = xmlEscape(author || "Evidence Loom");
    const d = xmlEscape(dateIso || new Date().toISOString());
    const init = xmlEscape((author || "EL").slice(0, 2).toUpperCase());
    const items = comments
      .map(
        (c) =>
          `<w:comment w:id="${c.id}" w:author="${a}" w:date="${d}" w:initials="${init}"><w:p><w:r><w:t xml:space="preserve">${xmlEscape(c.text)}</w:t></w:r></w:p></w:comment>`
      )
      .join("");
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      items,
      "</w:comments>",
    ].join("");
  }

  function buildInputMarkdownAndItems(input) {
    const inp = input || {};
    if (inp.outline) {
      const idMap = toItemMapById(inp.evidenceById || inp.items || []);
      const md = emitOutlineMarkdown(inp.outline, idMap, { includeReferences: false, includeComments: true });
      const citedMap = toItemMapByCitekey(idMap);
      return { markdown: md, itemMap: citedMap, allItems: [...idMap.values()] };
    }
    const items = Array.isArray(inp.items) ? inp.items : [];
    const strippedFm = stripYamlFrontmatter(String(inp.markdown || ""));
    const md = strippedFm.body;
    const effectiveHeading = inp.heading || (strippedFm.frontmatter && strippedFm.frontmatter.title) || "";
    const header = [];
    if (effectiveHeading && !/^#\s+/.test(md.trim())) header.push(`# ${effectiveHeading}`);
    if (inp.authors && header.length) header.push(`*${inp.authors}*`);
    const fullMd = header.length ? `${header.join("\n\n")}\n\n${md}` : md;
    return { markdown: fullMd, itemMap: toItemMapByCitekey(items), allItems: items };
  }

  function normalizeCompileArgs(input, arg2, arg3) {
    if (typeof input === "string") {
      if (Array.isArray(arg2)) {
        const o = arg3 && typeof arg3 === "object" ? arg3 : {};
        return {
          input: {
            markdown: input,
            items: arg2,
            heading: o.heading || o.title || "",
            authors: o.authors || "",
          },
          opts: o,
        };
      }
      const o = arg2 && typeof arg2 === "object" ? arg2 : {};
      return {
        input: {
          markdown: input,
          items: Array.isArray(o.items) ? o.items : [],
          heading: o.heading || o.title || "",
          authors: o.authors || "",
        },
        opts: o,
      };
    }
    return {
      input: input || {},
      opts: arg2 && typeof arg2 === "object" ? arg2 : {},
    };
  }

  function compileDocx(input, arg2, arg3) {
    const normArgs = normalizeCompileArgs(input, arg2, arg3);
    const inp = normArgs.input;
    const o = normArgs.opts;
    const style = String(o.style || "apa7").toLowerCase();
    const includeComments = o.includeComments !== false;
    const zoteroFieldCodes = Boolean(o.zoteroFieldCodes || o.embedZoteroFields);
    const embedAuditMetadata = o.auditMetadata || null;
    const commentAuthor = cleanStr(o.commentAuthor || "Evidence Loom");
    const dateIso = cleanStr(o.dateIso || new Date().toISOString());

    const built = buildInputMarkdownAndItems(inp);
    const pre = preprocessMarkdown(built.markdown, { keepCommentTokens: includeComments, calloutMode: "blockquote" });
    const comments = includeComments ? [...pre.comments] : [];

    const citeRes = replaceCitationsInText(pre.text, built.itemMap, style, { emitTokens: true });
    const citedItems = citeRes.citedKeys.map((k) => built.itemMap.get(k)).filter(Boolean);
    const bib = formatBibliography(citedItems, style, { citationOrder: citeRes.citationOrder });

    const paragraphs = [];
    const attachedCommentIds = new Set();
    let pendingStandaloneComments = [];
    const rawLines = citeRes.text.split(/\r?\n/);

    for (const rawLine of rawLines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Pure comment line attaches to next paragraph
      const onlyCmt = /^(?:\uE001LOOMCMT:(\d+)\uE002\s*)+$/.exec(line);
      if (onlyCmt) {
        const re = /\uE001LOOMCMT:(\d+)\uE002/g;
        let cm;
        while ((cm = re.exec(line))) pendingStandaloneComments.push(Number(cm[1]));
        continue;
      }

      let styleId = "Normal";
      let content = line;
      if (line.startsWith("### ")) {
        styleId = "Heading3";
        content = line.slice(4).trim();
      } else if (line.startsWith("## ")) {
        styleId = "Heading2";
        content = line.slice(3).trim();
      } else if (line.startsWith("# ")) {
        styleId = "Heading1";
        content = line.slice(2).trim();
      } else if (line.startsWith(">")) {
        styleId = "Quote";
        content = line.replace(/^>\s?/, "").trim();
      }

      const segs = parseInlineSegments(content, citeRes.citationTokens, { zoteroFieldCodes });
      if (pendingStandaloneComments.length) {
        for (const cid of pendingStandaloneComments) segs.push({ kind: "comment", id: cid });
        pendingStandaloneComments = [];
      }
      paragraphs.push(buildDocxParagraph(segs, styleId, attachedCommentIds));
    }

    // Any trailing standalone comments
    if (pendingStandaloneComments.length) {
      const segs = [{ kind: "text", text: "Manuscript Note" }];
      for (const cid of pendingStandaloneComments) segs.push({ kind: "comment", id: cid });
      paragraphs.push(buildDocxParagraph(segs, "Normal", attachedCommentIds));
    }

    // Optional embedded provenance audit metadata comment
    if (embedAuditMetadata && typeof embedAuditMetadata === "object") {
      const cid = comments.length;
      const summaryLine = `Provenance Gate: ${embedAuditMetadata.status || "unknown"} (score ${embedAuditMetadata.score != null ? embedAuditMetadata.score : "n/a"}/100)${embedAuditMetadata.overrideReason ? ` | Override: ${embedAuditMetadata.overrideReason}` : ""}`;
      comments.push({ id: cid, text: summaryLine, anchorText: "Provenance Audit Metadata", paragraphIndex: 0 });
      const auditSegs = [
        { kind: "text", text: "[Provenance Audit Attached]", bold: true },
        { kind: "comment", id: cid },
      ];
      paragraphs.unshift(buildDocxParagraph(auditSegs, "Normal", attachedCommentIds));
    }

    // Bibliography section
    if (bib.length) {
      paragraphs.push(buildDocxParagraph([{ kind: "text", text: "References" }], "Heading2", attachedCommentIds));
      for (const entry of bib) {
        const segs = entry.runs.map((r) => ({ kind: "text", text: r.text, italic: r.italic }));
        paragraphs.push(buildDocxParagraph(segs, "Bibliography", attachedCommentIds));
      }
    }

    const hasComments = comments.length > 0;
    const documentXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      "<w:body>",
      paragraphs.join(""),
      '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>',
      "</w:body></w:document>",
    ].join("");

    const contentTypesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
      hasComments
        ? '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>'
        : "",
      "</Types>",
    ].join("");

    const rootRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      "</Relationships>",
    ].join("");

    const docRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      hasComments
        ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>'
        : "",
      "</Relationships>",
    ].join("");

    const files = [
      { name: "[Content_Types].xml", data: contentTypesXml },
      { name: "_rels/.rels", data: rootRelsXml },
      { name: "word/_rels/document.xml.rels", data: docRelsXml },
      { name: "word/styles.xml", data: buildDocxStylesXml() },
      { name: "word/document.xml", data: documentXml },
    ];
    if (hasComments) {
      files.push({ name: "word/comments.xml", data: buildDocxCommentsXml(comments, commentAuthor, dateIso) });
    }

    const bytes = buildZip(files);
    return {
      bytes,
      files: files.map((f) => f.name),
      stats: {
        paragraphs: paragraphs.length,
        comments: comments.length,
        citations: citeRes.citationTokens.length,
        references: bib.length,
        zoteroFieldCodes,
        style,
        byteLength: bytes.length,
      },
    };
  }

  // ── Additional Emitters: LaTeX (.tex), Quarto (.qmd), Typst (.typ) ──────────

  const LATEX_ESCAPE_MAP = {
    "\\": "\\textbackslash{}",
    "&": "\\&",
    "%": "\\%",
    "$": "\\$",
    "#": "\\#",
    "_": "\\_",
    "{": "\\{",
    "}": "\\}",
    "~": "\\textasciitilde{}",
    "^": "\\textasciicircum{}",
  };

  function escapeLatex(str) {
    return String(str == null ? "" : str).replace(/[\\&%$#_{}~^]/g, (ch) => LATEX_ESCAPE_MAP[ch] || ch);
  }

  function escapeBibtexValue(str, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const raw = String(str == null ? "" : str).replace(/\r?\n/g, " ");
    const out = [];
    const openBraceStack = [];
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === "\\") {
        const nextCh = i + 1 < raw.length ? raw[i + 1] : "";
        const afterNext = i + 2 < raw.length ? raw[i + 2] : "";
        const isPunctEscape = nextCh && /[&%#$_{}~^'"`=.]/.test(nextCh);
        const isAccentCmd = nextCh && /[uvHcdbrt]/.test(nextCh) && afterNext === "{";
        if (isPunctEscape || isAccentCmd) {
          // Preserve already-escaped sequences (e.g. \&, \%, \{, \}, LaTeX accents like \c{c})
          out.push(ch + nextCh);
          i++;
          continue;
        }
        out.push("\\textbackslash{}");
        continue;
      }
      if (ch === "%" || ch === "#" || ch === "&" || ch === "$") {
        out.push("\\" + ch);
      } else if (ch === "_" && !o.rawIdentifier) {
        out.push("\\_");
      } else if (ch === "^" && !o.rawIdentifier) {
        out.push("\\textasciicircum{}");
      } else if (ch === "~" && !o.rawIdentifier) {
        out.push("\\textasciitilde{}");
      } else if (ch === "{") {
        openBraceStack.push(out.length);
        out.push("{");
      } else if (ch === "}") {
        if (openBraceStack.length > 0) {
          openBraceStack.pop();
          out.push("}");
        } else {
          out.push("\\}");
        }
      } else {
        out.push(ch);
      }
    }
    for (let j = 0; j < openBraceStack.length; j++) {
      out[openBraceStack[j]] = "\\{";
    }
    return out.join("");
  }

  function escapeTypst(str) {
    return String(str == null ? "" : str)
      .replace(/\\/g, "\\\\")
      .replace(/([#*_\[\]$@<>`])/g, "\\$1")
      .replace(/\/\//g, "\\/\\/")
      .replace(/\/\*/g, "\\/\\*");
  }

  function formatBibtexEntry(item) {
    const it = item || {};
    const key = normalizeCitekey(it.citekey || "ref");
    const entryType = it.containerTitle ? "article" : "book";
    const authors = (it.authors || [])
      .map((a) => (a.family ? (a.given ? `${a.family}, ${a.given}` : a.family) : a.literal || "Unknown"))
      .join(" and ");
    const fields = [];
    if (authors) fields.push(`  author = {${escapeBibtexValue(authors)}}`);
    if (it.workTitle) fields.push(`  title = {${escapeBibtexValue(it.workTitle)}}`);
    if (it.year != null) fields.push(`  year = {${escapeBibtexValue(it.year)}}`);
    if (it.containerTitle) fields.push(`  journal = {${escapeBibtexValue(it.containerTitle)}}`);
    if (it.volume) fields.push(`  volume = {${escapeBibtexValue(it.volume)}}`);
    if (it.issue) fields.push(`  number = {${escapeBibtexValue(it.issue)}}`);
    if (it.pages) fields.push(`  pages = {${escapeBibtexValue(it.pages)}}`);
    if (it.publisher) fields.push(`  publisher = {${escapeBibtexValue(it.publisher)}}`);
    if (it.doi) fields.push(`  doi = {${escapeBibtexValue(it.doi, { rawIdentifier: true })}}`);
    return `@${entryType}{${key},\n${fields.join(",\n")}\n}`;
  }

  function buildBibFile(items) {
    const unique = [];
    const seen = new Set();
    for (const it of items) {
      if (!it || !it.citekey) continue;
      const ck = normalizeCitekey(it.citekey);
      if (seen.has(ck)) continue;
      seen.add(ck);
      unique.push(it);
    }
    return unique.map(formatBibtexEntry).join("\n\n") + (unique.length ? "\n" : "");
  }

  function compileLatex(input, arg2, arg3) {
    const normArgs = normalizeCompileArgs(input, arg2, arg3);
    const inp = normArgs.input;
    const o = normArgs.opts;
    const bibName = cleanStr(o.bibName || "references").replace(/\.bib$/i, "");
    const style = String(o.style || "apa7").toLowerCase();
    const built = buildInputMarkdownAndItems(inp);
    const pre = preprocessMarkdown(built.markdown, { keepCommentTokens: true, calloutMode: "blockquote" });
    const citeRes = replaceCitationsInText(pre.text, built.itemMap, style, { emitTokens: true });
    const citedItems = citeRes.citedKeys.map((k) => built.itemMap.get(k)).filter(Boolean);

    const lines = [
      "\\documentclass[12pt]{article}",
      "\\usepackage[utf8]{inputenc}",
      "\\usepackage[T1]{fontenc}",
      "\\usepackage{csquotes}",
      "\\usepackage{hyperref}",
      "\\usepackage{natbib}",
      "\\begin{document}",
      "",
    ];

    if (o.auditMetadata && o.auditMetadata.status) {
      const safeStatus = String(o.auditMetadata.status).replace(/[\r\n]+/g, " ").trim();
      lines.push(`% Provenance Gate: ${safeStatus} (score ${o.auditMetadata.score != null ? o.auditMetadata.score : "n/a"}/100)`);
      if (o.auditMetadata.overrideReason) {
        const safeReason = String(o.auditMetadata.overrideReason).replace(/[\r\n]+/g, " ").trim();
        lines.push(`% Override Reason: ${safeReason}`);
      }
      lines.push("");
    }

    const extractLineComments = (raw) => {
      const found = [];
      const cleaned = String(raw || "").replace(/\uE001LOOMCMT:(\d+)\uE002/g, (_, id) => {
        const c = pre.comments[Number(id)];
        if (c && c.text) found.push(c.text.replace(/\r?\n/g, " ").trim());
        return "";
      });
      return {
        text: found.length ? cleanInlineCommentPunctuation(cleaned).trim() : cleaned,
        comments: found,
      };
    };

    const convertLine = (raw) => {
      const ex = extractLineComments(raw);
      let s = escapeLatex(ex.text);
      s = s.replace(/\uE003LOOMCITE:(\d+)\uE004/g, (_, id) => {
        const tok = citeRes.citationTokens[Number(id)];
        if (!tok) return "";
        const keys = tok.refs.map((r) => r.citekey).join(",");
        const page = tok.refs.length === 1 && tok.refs[0].page ? `[p.~${escapeLatex(tok.refs[0].page)}]` : "";
        return `\\citep${page}{${keys}}`;
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, "\\textbf{$1}").replace(/\*([^*]+)\*/g, "\\textit{$1}");
      return { text: s, comments: ex.comments };
    };

    const pushLatexComments = (comments) => {
      for (const ct of comments) {
        if (ct) lines.push(`% ${ct}`);
      }
    };

    for (const rawLine of citeRes.text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) {
        lines.push("");
        continue;
      }
      if (line.startsWith("# ")) {
        const r = convertLine(line.slice(2).trim());
        lines.push(`\\section{${r.text}}`);
        pushLatexComments(r.comments);
      } else if (line.startsWith("## ")) {
        const r = convertLine(line.slice(3).trim());
        lines.push(`\\subsection{${r.text}}`);
        pushLatexComments(r.comments);
      } else if (line.startsWith("### ")) {
        const r = convertLine(line.slice(4).trim());
        lines.push(`\\subsubsection{${r.text}}`);
        pushLatexComments(r.comments);
      } else if (line.startsWith(">")) {
        const r = convertLine(line.replace(/^>\s?/, "").trim());
        lines.push(`\\begin{quote}\n${r.text}\n\\end{quote}`);
        pushLatexComments(r.comments);
      } else if (/^(?:\uE001LOOMCMT:(\d+)\uE002\s*)+$/.test(line)) {
        const r = extractLineComments(line);
        pushLatexComments(r.comments);
      } else {
        const r = convertLine(line);
        lines.push(r.text);
        pushLatexComments(r.comments);
      }
    }

    lines.push("", `\\bibliographystyle{plainnat}`, `\\bibliography{${bibName}}`, "", "\\end{document}", "");

    return {
      tex: lines.join("\n").replace(/\n{3,}/g, "\n\n"),
      bib: buildBibFile(citedItems),
      stats: {
        citations: citeRes.citationTokens.length,
        references: citedItems.length,
        comments: pre.comments.length,
      },
    };
  }

  function compileQuarto(input, arg2, arg3) {
    const normArgs = normalizeCompileArgs(input, arg2, arg3);
    const inp = normArgs.input;
    const o = normArgs.opts;
    const bibFile = cleanStr(o.bibFile || "references.bib");
    const style = String(o.style || "apa7").toLowerCase();
    const built = buildInputMarkdownAndItems(inp);
    const pre = preprocessMarkdown(built.markdown, { keepCommentTokens: true, calloutMode: "blockquote" });
    const citeRes = replaceCitationsInText(pre.text, built.itemMap, style, { emitTokens: true });
    const citedItems = citeRes.citedKeys.map((k) => built.itemMap.get(k)).filter(Boolean);

    const heading = (inp && inp.outline && inp.outline.heading) || (inp && inp.heading) || o.title || "Manuscript";
    const authors = (inp && inp.outline && inp.outline.authors) || (inp && inp.authors) || o.authors || "";
    const yamlScalar = (v) => JSON.stringify(String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim());
    const fm = ["---", `title: ${yamlScalar(heading)}`];
    if (authors) fm.push(`author: ${yamlScalar(authors)}`);
    const safeBib = String(bibFile || "references.bib").replace(/[\r\n]+/g, " ").trim();
    fm.push(`bibliography: ${/^[A-Za-z0-9._/-]+$/.test(safeBib) ? safeBib : yamlScalar(safeBib)}`);
    fm.push(`format: pdf`);
    if (o.auditMetadata && o.auditMetadata.status) {
      fm.push("provenance-audit:");
      fm.push(`  status: ${yamlScalar(o.auditMetadata.status)}`);
      if (o.auditMetadata.score != null) fm.push(`  score: ${Number(o.auditMetadata.score) || 0}`);
      if (o.auditMetadata.overrideReason) fm.push(`  override-reason: ${yamlScalar(o.auditMetadata.overrideReason)}`);
    }
    fm.push("---", "");

    let body = citeRes.text.replace(/\uE001LOOMCMT:(\d+)\uE002/g, (_, id) => {
      const c = pre.comments[Number(id)];
      return c ? `<!-- ${c.text.replace(/-->/g, "-- >")} -->` : "";
    });
    body = body.replace(/\uE003LOOMCITE:(\d+)\uE004/g, (_, id) => {
      const tok = citeRes.citationTokens[Number(id)];
      if (!tok) return "";
      const parts = tok.refs.map((r) => (r.page ? `@${r.citekey}, p. ${r.page}` : `@${r.citekey}`));
      return `[${parts.join("; ")}]`;
    });

    return {
      qmd: fm.join("\n") + "\n" + body.replace(/\n{3,}/g, "\n\n").trim() + "\n",
      bib: buildBibFile(citedItems),
      stats: {
        citations: citeRes.citationTokens.length,
        references: citedItems.length,
        comments: pre.comments.length,
      },
    };
  }

  function compileTypst(input, arg2, arg3) {
    const normArgs = normalizeCompileArgs(input, arg2, arg3);
    const inp = normArgs.input;
    const o = normArgs.opts;
    const bibFile = cleanStr(o.bibFile || "references.bib");
    const style = String(o.style || "apa7").toLowerCase();
    const built = buildInputMarkdownAndItems(inp);
    const pre = preprocessMarkdown(built.markdown, { keepCommentTokens: true, calloutMode: "blockquote" });
    const citeRes = replaceCitationsInText(pre.text, built.itemMap, style, { emitTokens: true });
    const citedItems = citeRes.citedKeys.map((k) => built.itemMap.get(k)).filter(Boolean);

    const lines = [
      '#set page(paper: "us-letter", margin: 1in)',
      '#set text(font: "Linux Libertine", size: 11pt)',
      "",
    ];
    if (o.auditMetadata && o.auditMetadata.status) {
      const safeStatus = String(o.auditMetadata.status).replace(/[\r\n]+/g, " ").trim();
      lines.push(`// Provenance Gate: ${safeStatus} (score ${o.auditMetadata.score != null ? o.auditMetadata.score : "n/a"}/100)`);
      if (o.auditMetadata.overrideReason) {
        const safeReason = String(o.auditMetadata.overrideReason).replace(/[\r\n]+/g, " ").trim();
        lines.push(`// Override Reason: ${safeReason}`);
      }
      lines.push("");
    }

    const extractTypstComments = (raw) => {
      const found = [];
      const cleaned = String(raw || "").replace(/\uE001LOOMCMT:(\d+)\uE002/g, (_, id) => {
        const c = pre.comments[Number(id)];
        if (c && c.text) found.push(c.text.replace(/\r?\n/g, " ").trim());
        return "";
      });
      return {
        text: found.length ? cleanInlineCommentPunctuation(cleaned).trim() : cleaned,
        comments: found,
      };
    };

    const convertTypst = (raw) => {
      const ex = extractTypstComments(raw);
      const emphStash = [];
      const citeStash = [];
      let s = ex.text.replace(/\uE003LOOMCITE:(\d+)\uE004/g, (tok) => {
        const idx = citeStash.length;
        citeStash.push(tok);
        return `\uE00AL${idx}\uE00B`;
      });
      s = s.replace(/->/g, "\u2192");
      s = s.replace(/\*\*([^*\n]+)\*\*/g, (_, inner) => {
        const idx = emphStash.length;
        emphStash.push({ kind: "bold", text: inner });
        return `\uE007E${idx}\uE008`;
      });
      s = s.replace(/\*([^*\n]+)\*/g, (_, inner) => {
        const idx = emphStash.length;
        emphStash.push({ kind: "italic", text: inner });
        return `\uE007E${idx}\uE008`;
      });
      s = escapeTypst(s);
      s = s.replace(/\uE007E(\d+)\uE008/g, (_, idx) => {
        const entry = emphStash[Number(idx)];
        if (!entry) return "";
        const escapedInner = escapeTypst(entry.text);
        return entry.kind === "bold" ? `*${escapedInner}*` : `_${escapedInner}_`;
      });
      s = s.replace(/\uE00AL(\d+)\uE00B/g, (_, idx) => citeStash[Number(idx)] || "");
      s = s.replace(/\uE003LOOMCITE:(\d+)\uE004/g, (_, id) => {
        const tok = citeRes.citationTokens[Number(id)];
        if (!tok) return "";
        return tok.refs
          .map((r) => (r.page ? `#cite(<${r.citekey}>, supplement: [p. ${escapeTypst(r.page)}])` : `#cite(<${r.citekey}>)`))
          .join(" ");
      });
      return { text: s, comments: ex.comments };
    };

    const pushTypstComments = (comments) => {
      for (const ct of comments) {
        if (ct) lines.push(`// ${ct}`);
      }
    };

    for (const rawLine of citeRes.text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) {
        lines.push("");
        continue;
      }
      if (line.startsWith("# ")) {
        const r = convertTypst(line.slice(2).trim());
        lines.push(`= ${r.text}`);
        pushTypstComments(r.comments);
      } else if (line.startsWith("## ")) {
        const r = convertTypst(line.slice(3).trim());
        lines.push(`== ${r.text}`);
        pushTypstComments(r.comments);
      } else if (line.startsWith("### ")) {
        const r = convertTypst(line.slice(4).trim());
        lines.push(`=== ${r.text}`);
        pushTypstComments(r.comments);
      } else if (line.startsWith(">")) {
        const r = convertTypst(line.replace(/^>\s?/, "").trim());
        lines.push(`#quote(block: true)[${r.text}]`);
        pushTypstComments(r.comments);
      } else if (/^(?:\uE001LOOMCMT:(\d+)\uE002\s*)+$/.test(line)) {
        const r = extractTypstComments(line);
        pushTypstComments(r.comments);
      } else {
        const r = convertTypst(line);
        lines.push(r.text);
        pushTypstComments(r.comments);
      }
    }

    lines.push("", `#bibliography("${bibFile}")`, "");

    return {
      typ: lines.join("\n").replace(/\n{3,}/g, "\n\n"),
      bib: buildBibFile(citedItems),
      stats: {
        citations: citeRes.citationTokens.length,
        references: citedItems.length,
        comments: pre.comments.length,
      },
    };
  }

  function compileCleanMarkdown(input, arg2, arg3) {
    const normArgs = normalizeCompileArgs(input, arg2, arg3);
    const inp = normArgs.input;
    const o = normArgs.opts;
    const style = String(o.style || "apa7").toLowerCase();
    const includeFrontmatter = o.includeFrontmatter === true;
    const includeReferences = o.includeReferences !== false;
    const built = buildInputMarkdownAndItems(inp);
    const pre = preprocessMarkdown(built.markdown, { keepCommentTokens: false, calloutMode: "blockquote" });
    const citeRes = replaceCitationsInText(pre.text, built.itemMap, style, { emitTokens: false });
    const citedItems = citeRes.citedKeys.map((k) => built.itemMap.get(k)).filter(Boolean);

    const blocks = [];
    if (includeFrontmatter) {
      const heading = (inp && inp.outline && inp.outline.heading) || (inp && inp.heading) || o.title || "Manuscript";
      const authors = (inp && inp.outline && inp.outline.authors) || (inp && inp.authors) || o.authors || "";
      blocks.push("---");
      blocks.push(`title: "${String(heading).replace(/"/g, '\\"')}"`);
      if (authors) blocks.push(`author: "${String(authors).replace(/"/g, '\\"')}"`);
      blocks.push(`csl-style: ${style}`);
      if (o.auditMetadata && o.auditMetadata.status) {
        blocks.push("provenance-audit:");
        blocks.push(`  status: "${o.auditMetadata.status}"`);
        if (o.auditMetadata.score != null) blocks.push(`  score: ${o.auditMetadata.score}`);
        if (o.auditMetadata.overrideReason) {
          blocks.push(`  override-reason: "${String(o.auditMetadata.overrideReason).replace(/"/g, '\\"')}"`);
        }
      }
      blocks.push("---");
      blocks.push("");
    }

    blocks.push(citeRes.text.replace(/\n{3,}/g, "\n\n").trim());

    if (includeReferences && citedItems.length) {
      const bib = formatBibliography(citedItems, style, { citationOrder: citeRes.citationOrder });
      blocks.push("");
      blocks.push("## References");
      blocks.push("");
      for (const entry of bib) {
        blocks.push(entry.markdown);
        blocks.push("");
      }
    }

    return {
      markdown: blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n",
      stats: {
        citations: citeRes.citationTokens.length,
        references: citedItems.length,
        comments: pre.comments.length,
      },
    };
  }

  // ── Pre-Submission Provenance Gate ───────────────────────────────────────────

  function evaluateProvenanceGate(auditResult, items, opts) {
    const o = opts || {};
    const minGateScore = o.minGateScore != null ? Number(o.minGateScore) : 80;
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const layer4Connected = Boolean(o.layer4Connected || auditResult);
    const blockers = [];
    const warnings = [];
    const findings = [];

    const summary = auditResult && auditResult.summary ? auditResult.summary : null;
    const score = summary && summary.score != null ? Number(summary.score) : null;

    if (summary) {
      if ((summary.unverified || 0) > 0) {
        blockers.push(`${summary.unverified} unverified quote(s) detected by Layer 4 audit`);
        findings.push({ severity: "block", label: "Unverified quotes", count: summary.unverified, detail: "Verify verbatim wording against primary source before submission." });
      }
      if ((summary.wrongPage || 0) > 0) {
        blockers.push(`${summary.wrongPage} quote(s) have shifted or wrong page locators`);
        findings.push({ severity: "block", label: "Wrong page locators", count: summary.wrongPage, detail: "Correct page numbers to match source PDF labels." });
      }
      if ((summary.variance || 0) > 0) {
        warnings.push(`${summary.variance} minor punctuation/case variance(s)`);
        findings.push({ severity: "warn", label: "Minor variance", count: summary.variance, detail: "Review punctuation/casing diffs." });
      }
      if ((summary.missingReferences || 0) > 0) {
        warnings.push(`${summary.missingReferences} missing reference entry/entries`);
        findings.push({ severity: "warn", label: "Missing references", count: summary.missingReferences, detail: "Add missing bibliography entries." });
      }
      if (score != null && score < minGateScore) {
        blockers.push(`Audit score ${score}/100 is below gate threshold (${minGateScore}/100)`);
        findings.push({ severity: "block", label: "Score below threshold", count: score, detail: `Minimum required score: ${minGateScore}/100.` });
      }
    }

    const shieldSummary = auditResult && auditResult.shield && auditResult.shield.summary ? auditResult.shield.summary : null;
    if (shieldSummary) {
      if ((shieldSummary.retracted || 0) > 0) {
        blockers.push(`${shieldSummary.retracted} retracted work(s) flagged by DOI shield`);
        findings.push({ severity: "block", label: "Retracted DOI(s)", count: shieldSummary.retracted, detail: "Remove or explicitly annotate retracted citations." });
      }
      if ((shieldSummary.concern || 0) + (shieldSummary.erratum || 0) > 0) {
        const cnt = (shieldSummary.concern || 0) + (shieldSummary.erratum || 0);
        warnings.push(`${cnt} work(s) carry concerns or errata`);
        findings.push({ severity: "warn", label: "Concern / erratum", count: cnt, detail: "Inspect publisher notices before submission." });
      }
      if ((shieldSummary.preprintSuperseded || 0) > 0) {
        warnings.push(`${shieldSummary.preprintSuperseded} preprint(s) upgraded to peer-reviewed versions`);
        findings.push({ severity: "warn", label: "Preprint upgraded", count: shieldSummary.preprintSuperseded, detail: "Consider citing the published version." });
      }
    }

    // Local tct_audit frontmatter flags on evidence cards
    let localRetracted = 0;
    let localConcern = 0;
    let localPreprint = 0;
    for (const it of list) {
      const st = normalizeAuditStatus(it.auditStatus);
      if (st === "retracted") localRetracted++;
      else if (st === "concern") localConcern++;
      else if (st === "preprint-upgraded") localPreprint++;
    }
    if (localRetracted > 0) {
      blockers.push(`${localRetracted} assigned card(s) marked retracted in tct_audit`);
      findings.push({ severity: "block", label: "Retracted card (local tct_audit)", count: localRetracted, detail: "Remove retracted evidence or log an override." });
    }
    if (localConcern > 0) {
      warnings.push(`${localConcern} assigned card(s) marked concern/erratum in tct_audit`);
      findings.push({ severity: "warn", label: "Concern card (local tct_audit)", count: localConcern, detail: "Verify errata before finalizing." });
    }
    if (localPreprint > 0) {
      warnings.push(`${localPreprint} assigned card(s) marked preprint-upgraded in tct_audit`);
      findings.push({ severity: "warn", label: "Preprint upgraded (local tct_audit)", count: localPreprint, detail: "Update reference metadata to published edition." });
    }

    if (!layer4Connected && blockers.length === 0) {
      warnings.push("Layer 4 (Citation Provenance Auditor) is not connected; checked local tct_audit metadata only.");
      findings.push({ severity: "warn", label: "Layer 4 offline", count: 1, detail: "Install or enable Citation Provenance Auditor for live verbatim verification." });
    }

    const status = blockers.length > 0 ? "block" : warnings.length > 0 ? "warn" : "pass";
    return {
      status,
      score,
      minGateScore,
      blockers,
      warnings,
      findings,
      layer4Connected,
      canExportWithoutOverride: status !== "block",
    };
  }

  function createOverrideRecord(opts) {
    const o = opts || {};
    return {
      id: `ovr-${Date.now()}-${Math.abs(hashSimple(String(o.reason || ""))) % 9999}`,
      timestamp: new Date().toISOString(),
      format: cleanStr(o.format || "docx"),
      reason: cleanStr(o.reason || "Explicit user override"),
      gateStatus: o.gate ? o.gate.status : "block",
      gateScore: o.gate ? o.gate.score : null,
      blockers: o.gate && Array.isArray(o.gate.blockers) ? [...o.gate.blockers] : [],
    };
  }

  // ── Synthetic Demo Workspace (100% PII-Free) ─────────────────────────────────

  function buildDemoWorkspace() {
    const rawItems = [
      {
        id: "demo-1",
        kind: "quote",
        citekey: "nakamura2024",
        page: "14",
        workTitle: "Provenance Graphs in Collaborative Humanities Workflows",
        authors: [{ family: "Nakamura", given: "Haruto" }, { family: "Sato", given: "Mei" }],
        year: 2024,
        containerTitle: "Journal of Digital Scholarship",
        volume: "19",
        issue: "2",
        pages: "1-24",
        doi: "10.5555/jds.2024.0192",
        lab: "Kyoto Media Lab",
        stance: "supporting",
        slot: 5,
        objectiveId: "OBJ-1",
        auditStatus: "pass",
        auditScore: 98,
        text: "Traceable evidence graphs preserve the interpretive lineage connecting archival excerpts to finished prose.",
        comment: "Strong opening definition for Section 2.1 — pair with [[Conceptual Lineage|lineage framing]].",
      },
      {
        id: "demo-2",
        kind: "quote",
        citekey: "okonkwo2025",
        page: "312",
        workTitle: "Measuring Epistemic Concentration in Systematic Reviews",
        authors: [{ family: "Okonkwo", given: "Chidi" }],
        year: 2025,
        containerTitle: "Research Synthesis Quarterly",
        volume: "12",
        issue: "1",
        pages: "305-329",
        doi: "10.5555/rsq.2025.0305",
        lab: "Lagos Synthesis Group",
        stance: "supporting",
        slot: 4,
        objectiveId: "OBJ-2",
        auditStatus: "pass",
        auditScore: 96,
        text: "When a single research team supplies more than half of coded claims, effective diversity collapses below two independent voices.",
        comment: "Cite alongside Shannon effective count formula.",
      },
      {
        id: "demo-3",
        kind: "quote",
        citekey: "lindholm2023",
        page: "88",
        workTitle: "Automated Citation Pipelines and Silent Locator Drift",
        authors: [{ family: "Lindholm", given: "Astrid" }, { family: "Berg", given: "Jonas" }],
        year: 2023,
        containerTitle: "Information Integrity Review",
        volume: "7",
        issue: "4",
        pages: "75-99",
        doi: "10.5555/iir.2023.0088",
        lab: "Uppsala Verification Lab",
        stance: "methodological",
        slot: 6,
        objectiveId: "OBJ-4",
        auditStatus: "pass",
        auditScore: 94,
        text: "Offset-preserving preprocessing reduced undetected pagination errors by sixty-four percent across multi-author drafts.",
      },
      {
        id: "demo-4",
        kind: "dialectical-pair",
        citekey: "delgado2021",
        counterCitekey: "ferreira2024",
        page: "42",
        counterPage: "119",
        workTitle: "Markdown Portability vs. Word Review Culture",
        authors: [{ family: "Delgado", given: "Sofia" }],
        counterAuthors: [{ family: "Ferreira", given: "Tiago" }],
        year: 2021,
        counterYear: 2024,
        containerTitle: "Scholarly Publishing Perspectives",
        volume: "4",
        issue: "3",
        pages: "38-55",
        doi: "10.5555/spp.2021.0042",
        lab: "Madrid Publishing Studio",
        stance: "contrasting",
        slot: 2,
        objectiveId: "OBJ-3",
        auditStatus: "pass",
        auditScore: 92,
        text: "Plain-text drafting eliminates vendor lock-in for solo scholars.",
        counterText: "Editorial teams still mandate native Word margin comments during final copyediting.",
        comment: "Central tension justifying native OOXML comment export.",
      },
      {
        id: "demo-5",
        kind: "constellation-bridge",
        citekey: "haddad2025",
        page: "19",
        workTitle: "Cross-Layer Integrity Audits Before Submission",
        authors: [{ family: "Haddad", given: "Nadia" }],
        year: 2025,
        containerTitle: "Open Science Systems",
        volume: "3",
        issue: "2",
        pages: "10-28",
        doi: "10.5555/oss.2025.0019",
        lab: "Montreal Open Methods",
        stance: "neutral",
        slot: 7,
        objectiveId: "OBJ-5",
        auditStatus: "preprint-upgraded",
        auditScore: 84,
        pivot: "Verification Gate -> Manuscript Export",
        text: "Linking pre-submission quote audits directly to document compilation closes the gap between note-taking tools and peer review.",
        comment: "Check whether published journal pagination shifted from preprint.",
      },
      {
        id: "demo-6",
        kind: "quote",
        citekey: "kowalski2019",
        page: "55",
        workTitle: "Legacy Heuristic Verification Claims (Withdrawn)",
        authors: [{ family: "Kowalski", given: "Piotr" }],
        year: 2019,
        containerTitle: "Archival Computing Notes",
        volume: "11",
        issue: "1",
        pages: "50-61",
        doi: "10.5555/acn.2019.0055",
        lab: "Gdansk Testbed",
        stance: "contrasting",
        slot: 3,
        objectiveId: "OBJ-3",
        auditStatus: "retracted",
        auditScore: 22,
        text: "Manual spot-checking catches virtually all formatting and citation defects without automated checks.",
        comment: "Retracted example included to demonstrate the Layer 4 Provenance Gate.",
      },
      {
        id: "demo-7",
        kind: "quote",
        citekey: "nakamura2024",
        page: "18",
        workTitle: "Provenance Graphs in Collaborative Humanities Workflows",
        authors: [{ family: "Nakamura", given: "Haruto" }, { family: "Sato", given: "Mei" }],
        year: 2024,
        containerTitle: "Journal of Digital Scholarship",
        volume: "19",
        issue: "2",
        pages: "1-24",
        doi: "10.5555/jds.2024.0192",
        lab: "Kyoto Media Lab",
        stance: "supporting",
        slot: 1,
        objectiveId: "OBJ-1",
        auditStatus: "pass",
        auditScore: 98,
        text: "Authors retain conceptual ownership when every paragraph links directly back to coded source cards.",
      },
      {
        id: "demo-8",
        kind: "quote",
        citekey: "lindholm2023",
        page: "91",
        workTitle: "Automated Citation Pipelines and Silent Locator Drift",
        authors: [{ family: "Lindholm", given: "Astrid" }, { family: "Berg", given: "Jonas" }],
        year: 2023,
        containerTitle: "Information Integrity Review",
        volume: "7",
        issue: "4",
        pages: "75-99",
        doi: "10.5555/iir.2023.0088",
        lab: "Uppsala Verification Lab",
        stance: "supporting",
        slot: 4,
        objectiveId: "OBJ-2",
        auditStatus: "pass",
        auditScore: 94,
        text: "Structured margin comments allow reviewers to inspect provenance metadata without cluttering main text.",
      },
      {
        id: "demo-9",
        kind: "quote",
        citekey: "okonkwo2025",
        page: "320",
        workTitle: "Measuring Epistemic Concentration in Systematic Reviews",
        authors: [{ family: "Okonkwo", given: "Chidi" }],
        year: 2025,
        containerTitle: "Research Synthesis Quarterly",
        volume: "12",
        issue: "1",
        pages: "305-329",
        doi: "10.5555/rsq.2025.0305",
        lab: "Lagos Synthesis Group",
        stance: "methodological",
        slot: 6,
        objectiveId: "OBJ-4",
        auditStatus: "pass",
        auditScore: 96,
        text: "Reporting both Shannon exponential entropy and inverse Simpson counts exposes tail dominance that raw paper counts conceal.",
      },
      {
        id: "demo-10",
        kind: "quote",
        citekey: "delgado2021",
        page: "47",
        workTitle: "Markdown Portability vs. Word Review Culture",
        authors: [{ family: "Delgado", given: "Sofia" }],
        year: 2021,
        containerTitle: "Scholarly Publishing Perspectives",
        volume: "4",
        issue: "3",
        pages: "38-55",
        doi: "10.5555/spp.2021.0042",
        lab: "Madrid Publishing Studio",
        stance: "neutral",
        slot: 8,
        objectiveId: "OBJ-1",
        auditStatus: "pass",
        auditScore: 92,
        text: "Earlier plain-text workflows relied on fragile external command-line converters unsuitable for mobile tablets.",
      },
      {
        id: "demo-11",
        kind: "dialectical-pair",
        citekey: "nakamura2024",
        counterCitekey: "delgado2021",
        page: "21",
        counterPage: "49",
        workTitle: "Provenance Graphs in Collaborative Humanities Workflows",
        authors: [{ family: "Nakamura", given: "Haruto" }, { family: "Sato", given: "Mei" }],
        counterAuthors: [{ family: "Delgado", given: "Sofia" }],
        year: 2024,
        counterYear: 2021,
        containerTitle: "Journal of Digital Scholarship",
        volume: "19",
        issue: "2",
        pages: "1-24",
        doi: "10.5555/jds.2024.0192",
        lab: "Kyoto Media Lab",
        stance: "contrasting",
        slot: 2,
        objectiveId: "OBJ-3",
        auditStatus: "pass",
        auditScore: 97,
        text: "Structured XML export preserves full fidelity for committee reviewers.",
        counterText: "Minimalist writers prefer single-file Markdown exports with zero post-processing.",
      },
      {
        id: "demo-12",
        kind: "quote",
        citekey: "haddad2025",
        page: "24",
        workTitle: "Cross-Layer Integrity Audits Before Submission",
        authors: [{ family: "Haddad", given: "Nadia" }],
        year: 2025,
        containerTitle: "Open Science Systems",
        volume: "3",
        issue: "2",
        pages: "10-28",
        doi: "10.5555/oss.2025.0019",
        lab: "Montreal Open Methods",
        stance: "supporting",
        slot: 9,
        objectiveId: "OBJ-5",
        auditStatus: "preprint-upgraded",
        auditScore: 84,
        text: "Explicit override logs maintain accountability when scholars intentionally cite disputed or historical works.",
      },
    ];

    const items = rawItems.map(normalizeEvidenceItem);
    const outline = createOutlineState({
      heading: "From Coded Literature Notes to Submission-Ready Manuscripts",
      authors: "Synthetic Demo Corpus",
      sections: [
        {
          id: "sec-2-1",
          code: "\u00A72.1",
          heading: "Theoretical Foundations & Scope",
          description: "Anchor conceptual definitions, core frameworks, and analytical boundaries.",
          objectiveId: "OBJ-1",
          slotNum: 5,
          prose: "Recent scholarship emphasizes keeping [[Provenance Graphs|interpretive provenance]] intact across synthesis stages %% Double-check framing against reviewer rubric. %%.",
          itemIds: ["demo-1", "demo-7", "demo-10"],
        },
        {
          id: "sec-2-2",
          code: "\u00A72.2",
          heading: "Empirical Evidence & Convergent Findings",
          description: "Synthesize replicated empirical outcomes and primary evidentiary claims.",
          objectiveId: "OBJ-2",
          slotNum: 4,
          prose: "Empirical audits demonstrate how concentration metrics and automated comment preservation improve synthesis rigor.",
          itemIds: ["demo-2", "demo-8"],
        },
        {
          id: "sec-2-3",
          code: "\u00A72.3",
          heading: "Dialectical Tensions & Competing Views",
          description: "Juxtapose contradictory findings, normative debates, and boundary failures.",
          objectiveId: "OBJ-3",
          slotNum: 2,
          prose: "Two persistent tensions shape scholarly drafting tools.",
          itemIds: ["demo-4", "demo-11"],
        },
        {
          id: "sec-2-4",
          code: "\u00A72.4",
          heading: "Methodological Traditions & Limitations",
          description: "Compare study designs, sampling protocols, and instrument limitations.",
          objectiveId: "OBJ-4",
          slotNum: 6,
          prose: "Evaluating both entropy-based diversity and offset-preserving parsers clarifies trade-offs.",
          itemIds: ["demo-3", "demo-9"],
        },
        {
          id: "sec-2-5",
          code: "\u00A72.5",
          heading: "Open Gaps & Synthesis Bridges",
          description: "Highlight unresolved questions and structural bridges motivating this study.",
          objectiveId: "OBJ-5",
          slotNum: 7,
          prose: "Connecting pre-submission audits directly to OOXML compilation bridges Layer 3 and Layer 4.",
          itemIds: ["demo-5", "demo-12"],
        },
      ],
    });
    return { items, outline, unassignedSampleIds: ["demo-6"] };
  }

  // ── Pure-Vector Bento SVGs (Copper-Terracotta #fb923c -> #c2410c) ────────────

  let _loomSvgUid = 0;

  function renderLoomLogoBentoSVG(theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const cell = isLight ? "#ffffff" : "#111827";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const acc = isLight ? "#ea580c" : "#fb923c";
    const hubTop = isLight ? "#f97316" : "#fb923c";
    const hubBot = isLight ? "#9a3412" : "#c2410c";
    const ok = isLight ? "#059669" : "#34d399";
    const warn = isLight ? "#d97706" : "#fbbf24";
    const gradId = `el-logo-hub-${isLight ? "light" : "dark"}-${++_loomSvgUid}`;

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Evidence Loom logo">`,
      `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">`,
      `<stop offset="0" stop-color="${hubTop}"/><stop offset="1" stop-color="${hubBot}"/>`,
      `</linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gradId})"/>`,
      // Woven shuttle-loom glyph
      `<path d="M12.5 13 V33 M19 11.5 V34.5 M25.5 13 V33" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.55"/>`,
      `<path d="M10.5 17.5 C15 15.2 23 19.8 27.5 17.5 M10.5 23 C15 25.3 23 20.7 27.5 23 M10.5 28.5 C15 26.2 23 30.8 27.5 28.5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`,
      // Bezier signal conduits
      `<path d="M33 15.5 C36.5 15.5 36.5 10.5 40 10.5 M33 23 L40 23 M33 30.5 C36.5 30.5 36.5 35.5 40 35.5" fill="none" stroke="${acc}" stroke-width="1.25" stroke-linecap="round" opacity="0.86"/>`,
      `<circle cx="36.3" cy="23" r="1.4" fill="${acc}"/>`,
      // 3 stacked Bento cards
      `<rect x="40" y="5" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${acc}" stroke-opacity="0.55"/>`,
      `<rect x="43.5" y="9" width="16" height="2.6" rx="1.3" fill="${muted}" opacity="0.72"/>`,
      `<circle cx="65.8" cy="10.25" r="2.2" fill="${acc}"/>`,
      `<rect x="40" y="17.75" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${ok}" stroke-opacity="0.55"/>`,
      `<rect x="43.5" y="21.75" width="13.5" height="2.6" rx="1.3" fill="${muted}" opacity="0.72"/>`,
      `<circle cx="65.8" cy="23" r="2.2" fill="${ok}"/>`,
      `<rect x="40" y="30.5" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${warn}" stroke-opacity="0.55"/>`,
      `<rect x="43.5" y="34.5" width="11" height="2.6" rx="1.3" fill="${warn}" opacity="0.88"/>`,
      `<rect x="56" y="34.5" width="5.5" height="2.6" rx="1.3" fill="${muted}" opacity="0.55"/>`,
      `<circle cx="65.8" cy="35.75" r="2.2" fill="${ok}"/>`,
      `</svg>`,
    ].join("");
  }

  function renderLoomTabBannerSVG(tabId, theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const cell = isLight ? "#ffffff" : "#111827";
    const cell2 = isLight ? "#f1f5f9" : "#162033";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const acc = isLight ? "#ea580c" : "#fb923c";
    const ok = isLight ? "#059669" : "#34d399";
    const warn = isLight ? "#d97706" : "#fbbf24";
    const dots = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#9956BE", "#E56EEE", "#7E8386", "#FFFFFF"];

    if (tabId === "meters") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Epistemic Evidence Meters banner">`,
        `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="6" y="6" width="52" height="44" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.55"/>`,
        `<rect x="13" y="30" width="6" height="14" rx="2" fill="${ok}"/>`,
        `<rect x="22" y="20" width="6" height="24" rx="2" fill="${acc}"/>`,
        `<rect x="31" y="14" width="6" height="30" rx="2" fill="${ok}"/>`,
        `<rect x="40" y="24" width="6" height="20" rx="2" fill="${warn}"/>`,
        `<rect x="49" y="34" width="4" height="10" rx="2" fill="${muted}" opacity="0.6"/>`,
        `<rect x="64" y="6" width="74" height="20" rx="5" fill="${cell2}" stroke="${stroke}"/>`,
        `<rect x="70" y="11" width="38" height="3.5" rx="1.75" fill="${acc}"/>`,
        `<rect x="70" y="18" width="24" height="3" rx="1.5" fill="${muted}" opacity="0.65"/>`,
        `<circle cx="129" cy="16" r="3" fill="${ok}"/>`,
        `<rect x="64" y="30" width="74" height="20" rx="5" fill="${cell}" stroke="${stroke}"/>`,
        dots.map((c, idx) => `<circle cx="${73 + idx * 7.2}" cy="40" r="2.4" fill="${c}" stroke="${c === "#FFFFFF" ? "#64748b" : "none"}" stroke-width="0.6"/>`).join(""),
        `</svg>`,
      ].join("");
    }

    if (tabId === "compiler") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Manuscript Compiler banner">`,
        `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="8" y="8" width="44" height="40" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.6"/>`,
        `<rect x="14" y="14" width="22" height="3.5" rx="1.5" fill="${acc}"/>`,
        `<rect x="14" y="21" width="30" height="2.6" rx="1.3" fill="${muted}" opacity="0.72"/>`,
        `<rect x="14" y="27" width="27" height="2.6" rx="1.3" fill="${muted}" opacity="0.58"/>`,
        `<rect x="14" y="33" width="32" height="2.6" rx="1.3" fill="${muted}" opacity="0.48"/>`,
        `<rect x="14" y="39" width="18" height="2.6" rx="1.3" fill="${ok}" opacity="0.8"/>`,
        `<path d="M52 28 H68" stroke="${acc}" stroke-width="1.6" stroke-linecap="round"/>`,
        `<path d="M64 23 L70 28 L64 33" fill="none" stroke="${acc}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<rect x="74" y="7" width="62" height="10" rx="4" fill="${cell2}" stroke="${acc}" stroke-opacity="0.55"/>`,
        `<rect x="81" y="10.8" width="24" height="2.4" rx="1.2" fill="${acc}"/>`,
        `<circle cx="128" cy="12" r="2.2" fill="${ok}"/>`,
        `<rect x="74" y="22.5" width="62" height="10" rx="4" fill="${cell}" stroke="${stroke}"/>`,
        `<rect x="81" y="26.3" width="20" height="2.4" rx="1.2" fill="${muted}" opacity="0.7"/>`,
        `<circle cx="128" cy="27.5" r="2.2" fill="${acc}"/>`,
        `<rect x="74" y="38" width="62" height="10" rx="4" fill="${cell}" stroke="${stroke}"/>`,
        `<rect x="81" y="41.8" width="28" height="2.4" rx="1.2" fill="${muted}" opacity="0.7"/>`,
        `<circle cx="128" cy="43" r="2.2" fill="${warn}"/>`,
        `</svg>`,
      ].join("");
    }

    if (tabId === "gate") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Pre-Submission Provenance Gate banner">`,
        `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="8" y="8" width="42" height="40" rx="7" fill="${cell}" stroke="${warn}" stroke-opacity="0.65"/>`,
        `<path d="M29 15 L39 19.2 V27.5 C39 33.8 34.8 38.6 29 41 C23.2 38.6 19 33.8 19 27.5 V19.2 Z" fill="${warn}" fill-opacity="0.22" stroke="${warn}" stroke-width="1.6" stroke-linejoin="round"/>`,
        `<path d="M24.6 27.8 L27.6 31 L33.6 24.4" fill="none" stroke="${ok}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<rect x="58" y="8" width="78" height="12" rx="4" fill="${cell2}" stroke="${ok}" stroke-opacity="0.55"/>`,
        `<rect x="65" y="12.5" width="38" height="3" rx="1.5" fill="${ok}" opacity="0.82"/>`,
        `<circle cx="128" cy="14" r="2.4" fill="${ok}"/>`,
        `<rect x="58" y="23" width="78" height="12" rx="4" fill="${cell}" stroke="${warn}" stroke-opacity="0.55"/>`,
        `<rect x="65" y="27.5" width="30" height="3" rx="1.5" fill="${warn}" opacity="0.82"/>`,
        `<circle cx="128" cy="29" r="2.4" fill="${warn}"/>`,
        `<rect x="58" y="38" width="78" height="10" rx="4" fill="${cell}" stroke="${stroke}"/>`,
        `<rect x="65" y="41.8" width="44" height="2.4" rx="1.2" fill="${muted}" opacity="0.68"/>`,
        `</svg>`,
      ].join("");
    }

    if (tabId === "rebuttal") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Peer-Review R&amp;R Rebuttal Studio banner">`,
        `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="6" y="7" width="54" height="42" rx="6" fill="${cell}" stroke="${warn}" stroke-opacity="0.65"/>`,
        `<rect x="12" y="13" width="24" height="3.2" rx="1.6" fill="${warn}"/>`,
        `<rect x="12" y="21" width="40" height="2.4" rx="1.2" fill="${muted}" opacity="0.72"/>`,
        `<rect x="12" y="27" width="34" height="2.4" rx="1.2" fill="${muted}" opacity="0.58"/>`,
        `<rect x="12" y="34" width="20" height="8" rx="3" fill="${warn}" fill-opacity="0.2" stroke="${warn}" stroke-opacity="0.6"/>`,
        `<path d="M60 28 H74" stroke="${acc}" stroke-width="1.6" stroke-linecap="round"/>`,
        `<path d="M70 23 L75 28 L70 33" fill="none" stroke="${acc}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<rect x="78" y="7" width="60" height="42" rx="6" fill="${cell2}" stroke="${ok}" stroke-opacity="0.65"/>`,
        `<rect x="84" y="13" width="30" height="3.2" rx="1.6" fill="${ok}"/>`,
        `<rect x="84" y="21" width="46" height="2.4" rx="1.2" fill="${muted}" opacity="0.78"/>`,
        `<rect x="84" y="27" width="38" height="2.4" rx="1.2" fill="${muted}" opacity="0.6"/>`,
        `<rect x="84" y="34" width="28" height="8" rx="3" fill="${ok}" fill-opacity="0.2" stroke="${ok}" stroke-opacity="0.6"/>`,
        `<circle cx="128" cy="38" r="3" fill="${ok}"/>`,
        `</svg>`,
      ].join("");
    }

    // Default: "outline"
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Outline Loom banner">`,
      `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="6" y="6" width="56" height="44" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.6"/>`,
      `<path d="M16 14 V42 M34 12 V44 M52 14 V42" stroke="${acc}" stroke-width="1" opacity="0.35"/>`,
      `<path d="M12 18 C22 14 42 22 56 18 M12 28 C22 32 42 24 56 28 M12 38 C22 34 42 42 56 38" fill="none" stroke="${acc}" stroke-width="1.8" stroke-linecap="round"/>`,
      `<circle cx="24" cy="17" r="2.6" fill="#2EA8E5"/>`,
      `<circle cx="42" cy="27" r="2.6" fill="#5FB236"/>`,
      `<circle cx="28" cy="37" r="2.6" fill="#F19837"/>`,
      `<rect x="68" y="6" width="70" height="19" rx="5" fill="${cell2}" stroke="${stroke}"/>`,
      `<rect x="74" y="11" width="26" height="3.2" rx="1.6" fill="${acc}"/>`,
      `<rect x="74" y="17.5" width="44" height="2.6" rx="1.3" fill="${muted}" opacity="0.6"/>`,
      `<rect x="68" y="30" width="70" height="20" rx="5" fill="${cell}" stroke="${stroke}"/>`,
      dots.slice(0, 7).map((c, idx) => `<circle cx="${76 + idx * 8.6}" cy="40" r="2.4" fill="${c}"/>`).join(""),
      `</svg>`,
    ].join("");
  }

  // ── Peer-Review "Revise & Resubmit (R&R)" Rebuttal Studio (Pure JS) ──────────

  const REBUTTAL_STATUSES = ["open", "drafted", "verified", "addressed"];

  function normalizeRebuttalStatus(raw) {
    const s = String(raw || "open").trim().toLowerCase();
    return REBUTTAL_STATUSES.includes(s) ? s : "open";
  }

  function extractCitekeysFromText(text) {
    const out = [];
    const seen = new Set();
    const re = /@([A-Za-z0-9_:.+-]+)/g;
    let m;
    while ((m = re.exec(String(text || "")))) {
      const k = m[1].replace(/[.,;:!?)]+$/, "");
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    }
    return out;
  }

  function normalizeRebuttalCard(raw, idx) {
    const r = raw && typeof raw === "object" ? raw : {};
    const index = typeof idx === "number" ? idx : 0;
    const reviewer = cleanStr(r.reviewer || "Reviewer #1");
    const code = cleanStr(r.code || `R1.${index + 1}`);
    const response = String(r.response || "").trim();
    const explicitKeys = Array.isArray(r.citekeys) ? r.citekeys.map((k) => cleanStr(k).replace(/^@/, "")).filter(Boolean) : [];
    const inferredKeys = extractCitekeysFromText(response + " " + String(r.afterExcerpt || ""));
    const citekeys = [...new Set([...explicitKeys, ...inferredKeys])];
    return {
      id: cleanStr(r.id || `rr-${Date.now().toString(36)}-${index + 1}`),
      reviewer,
      code,
      status: normalizeRebuttalStatus(r.status),
      critique: String(r.critique || "").trim(),
      response,
      beforeExcerpt: String(r.beforeExcerpt || "").trim(),
      afterExcerpt: String(r.afterExcerpt || "").trim(),
      sectionRef: cleanStr(r.sectionRef || ""),
      sourceAnchor: cleanStr(r.sourceAnchor || ""),
      citekeys,
      provenanceStatus: normalizeAuditStatus(r.provenanceStatus || "unaudited"),
    };
  }

  function reviewerCodePrefix(reviewerLabel) {
    const s = String(reviewerLabel || "").trim();
    const mNum = /reviewer\s*#?\s*(\d+)/i.exec(s);
    if (mNum) return `R${mNum[1]}`;
    if (/associate\s+editor|action\s+editor|editor/i.test(s)) return "ED";
    if (/advisor|chair|committee|supervisor/i.test(s)) return "ADV";
    const initials = s
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
    return initials || "R1";
  }

  function parseReviewerDecisionText(rawText) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
    if (!text) return [];
    const lines = text.split("\n");
    let currentReviewer = "Reviewer #1";
    const reviewerHeaderRe = /^(?:#{1,4}\s*)?(?:(reviewer\s*#?\s*\d+)|(associate\s+editor|action\s+editor|editor(?:\s+in\s+chief)?|handling\s+editor)|(advisor|committee(?:\s+member\s*#?\s*\d+)?))(?:\s*(?:comments|feedback|notes|report))?\s*:?\s*$/i;
    const subHeaderRe = /^(?:#{1,4}\s*)?(?:major|minor|general|specific|detailed)\s+(?:comments|points|revisions|issues)\s*:?\s*$/i;
    const itemStartRe = /^(?:(?:\[)?(R\d+[.-]\d+|ED[.-]\d+|C\d+)(?:\])?\s*[:.)-]\s*|(?:comment|point|item)\s*#?\s*(\d+)\s*[:.)-]\s*|(\d{1,2})\s*[.)]\s+|[-*•]\s+)(.+)$/i;

    const rawBlocks = [];
    let active = null;

    const flush = () => {
      if (active && active.lines.join(" ").trim()) {
        rawBlocks.push({
          reviewer: active.reviewer,
          explicitCode: active.explicitCode || "",
          text: active.lines.join("\n").trim(),
        });
      }
      active = null;
    };

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        if (active && active.unnumbered) flush();
        continue;
      }
      const rh = reviewerHeaderRe.exec(trimmed);
      if (rh) {
        flush();
        const label = (rh[1] || rh[2] || rh[3] || "Reviewer #1").replace(/\s+/g, " ").trim();
        currentReviewer = label.charAt(0).toUpperCase() + label.slice(1);
        continue;
      }
      if (subHeaderRe.test(trimmed)) {
        flush();
        continue;
      }
      const im = itemStartRe.exec(trimmed);
      if (im) {
        flush();
        active = {
          reviewer: currentReviewer,
          explicitCode: im[1] ? im[1].toUpperCase().replace("-", ".") : "",
          lines: [im[4].trim()],
          unnumbered: false,
        };
        continue;
      }
      if (active) {
        active.lines.push(trimmed);
      } else {
        active = {
          reviewer: currentReviewer,
          explicitCode: "",
          lines: [trimmed],
          unnumbered: true,
        };
      }
    }
    flush();

    const perPrefixCount = new Map();
    return rawBlocks.map((b, i) => {
      const pref = reviewerCodePrefix(b.reviewer);
      const nextN = (perPrefixCount.get(pref) || 0) + 1;
      perPrefixCount.set(pref, nextN);
      return normalizeRebuttalCard(
        {
          id: `rr-${pref.toLowerCase()}-${nextN}-${i + 1}`,
          reviewer: b.reviewer,
          code: b.explicitCode || `${pref}.${nextN}`,
          status: "open",
          critique: b.text,
          response: "",
        },
        i
      );
    });
  }

  function critiqueCardsFromDocxComments(docxBytes) {
    const entries = parseZipEntries(docxBytes);
    const commentsEntry = entries.find((e) => e.name === "word/comments.xml");
    const docEntry = entries.find((e) => e.name === "word/document.xml");
    if (!docEntry) {
      const hasQdpx = entries.some((e) => /(?:^|\/)project\.qde$/i.test(e.name) || /\.qdc$/i.test(e.name));
      const hasShareKit = entries.some((e) => /(?:^|\/)(?:00_Contents|Contents|00_START_HERE|00_SHARE_KIT_MANIFEST)\.md$/i.test(e.name) || /Methodology_Pack\.md$/i.test(e.name));
      if (hasQdpx) {
        throw new Error("Archive is missing word/document.xml — this is a REFI-QDA project (.qdpx), not a Word (.docx) manuscript. Open .qdpx archives in Qualitative Studio → REFI-QDA (.qdpx).");
      }
      if (hasShareKit) {
        throw new Error("Archive is missing word/document.xml — this is a Colleague Share Kit (.zip), not a Word (.docx) manuscript. Open Share Kit .zip files in Command Center → Share & Diff.");
      }
      throw new Error("Archive is missing word/document.xml — not a valid Word (.docx) document.");
    }
    if (!commentsEntry || !commentsEntry.text) return [];

    const commentById = new Map();
    const commentRe = /<w:comment\b([^>]*)>([\s\S]*?)<\/w:comment>/gi;
    let cm;
    while ((cm = commentRe.exec(commentsEntry.text))) {
      const attrs = cm[1] || "";
      const idM = /\bw:id="([^"]+)"/i.exec(attrs);
      if (!idM) continue;
      const authorM = /\bw:author="([^"]*)"/i.exec(attrs);
      const tParts = [];
      const tRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
      let tm;
      while ((tm = tRe.exec(cm[2]))) tParts.push(decodeXmlEntities(tm[1]));
      const text = tParts.join("").replace(/\s+/g, " ").trim();
      if (!text) continue;
      commentById.set(idM[1], {
        id: idM[1],
        author: decodeXmlEntities(authorM ? authorM[1] : "Reviewer").trim() || "Reviewer",
        text,
        anchorText: "",
        paragraphText: "",
      });
    }

    if (docEntry && docEntry.text) {
      const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/gi;
      let pm;
      const openIds = new Set();
      while ((pm = pRe.exec(docEntry.text))) {
        const pXml = pm[1];
        let pText = "";
        const tokRe = /<w:commentRangeStart\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:commentRangeEnd\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:commentReference\b[^>]*\bw:id="([^"]+)"[^>]*\/>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
        let tk;
        const touched = new Set();
        while ((tk = tokRe.exec(pXml))) {
          if (tk[1] !== undefined) {
            openIds.add(tk[1]);
            touched.add(tk[1]);
          } else if (tk[2] !== undefined) {
            openIds.delete(tk[2]);
            touched.add(tk[2]);
          } else if (tk[3] !== undefined) {
            touched.add(tk[3]);
          } else if (tk[4] !== undefined) {
            const chunk = decodeXmlEntities(tk[4]);
            pText += chunk;
            for (const oid of openIds) {
              const rec = commentById.get(oid);
              if (rec) rec.anchorText += chunk;
            }
          }
        }
        const cleanPara = pText.replace(/\s+/g, " ").trim();
        for (const tid of touched) {
          const rec = commentById.get(tid);
          if (rec && !rec.paragraphText) rec.paragraphText = cleanPara;
        }
      }
    }

    const perPrefixCount = new Map();
    const out = [];
    let idx = 0;
    for (const rec of commentById.values()) {
      const pref = reviewerCodePrefix(rec.author);
      const nextN = (perPrefixCount.get(pref) || 0) + 1;
      perPrefixCount.set(pref, nextN);
      out.push(
        normalizeRebuttalCard(
          {
            id: `rr-docx-${rec.id}-${idx + 1}`,
            reviewer: rec.author,
            code: `${pref}.${nextN}`,
            status: "open",
            critique: rec.text,
            beforeExcerpt: rec.anchorText.trim() || rec.paragraphText.slice(0, 260),
            sourceAnchor: (rec.anchorText || rec.paragraphText || "").trim().slice(0, 140),
          },
          idx
        )
      );
      idx++;
    }
    return out;
  }

  function buildSampleRebuttalCards() {
    return [
      normalizeRebuttalCard(
        {
          id: "rr-sample-1",
          reviewer: "Reviewer #1",
          code: "R1.1",
          status: "addressed",
          critique: "The manuscript over-relies on a single research group in Section 2.2. Please broaden the empirical synthesis and include contrasting perspectives.",
          response: "We thank Reviewer #1 for this constructive critique. We expanded Section 2.2 with two independent cohorts and explicitly juxtaposed contrasting architectural trade-offs [@okonkwo2024, p. 9; @nakamura2024, p. 21].",
          sectionRef: "§2.2, pp. 8-9",
          beforeExcerpt: "Prior tools prioritize automated formatting over citation lineage.",
          afterExcerpt: "While some teams favor minimalist single-file exports [@delgado2021, p. 49], empirical synthesis audits confirm that provenance-preserving graphs reduce verification errors across multi-author teams [@nakamura2024, p. 21; @okonkwo2024, p. 9].",
          provenanceStatus: "pass",
        },
        0
      ),
      normalizeRebuttalCard(
        {
          id: "rr-sample-2",
          reviewer: "Reviewer #2",
          code: "R2.1",
          status: "verified",
          critique: "How do you prevent unverified quotes or retracted references from silently entering submission drafts during Word export?",
          response: "We added a dedicated methodological paragraph detailing our closed-loop Pre-Submission Provenance Gate and explicit override audit log [@haddad2025, p. 24]. Every verbatim quote is verified against source page spans before OOXML compilation.",
          sectionRef: "§2.5, p. 14",
          beforeExcerpt: "Manuscripts are exported directly to Word once drafting is complete.",
          afterExcerpt: "Prior to OOXML compilation, every cited claim passes through a closed-loop provenance gate that verifies verbatim page spans and records any intentional override in a persistent audit ledger [@haddad2025, p. 24].",
          provenanceStatus: "pass",
        },
        1
      ),
      normalizeRebuttalCard(
        {
          id: "rr-sample-3",
          reviewer: "Reviewer #2",
          code: "R2.2",
          status: "drafted",
          critique: "Clarify how qualitative participant identities remain protected when exchanging drafts or compiling external review packets.",
          response: "We added a subsection documenting our local-only IRB Pseudonymization Shield, which intercepts real participant identifiers before any export or external packet compilation.",
          sectionRef: "§3.1, p. 17",
          beforeExcerpt: "",
          afterExcerpt: "All exported drafts and synthesis packets pass through a local pseudonymization shield whose mapping table never leaves the researcher's encrypted local vault.",
          provenanceStatus: "unaudited",
        },
        2
      ),
    ];
  }

  function summarizeRebuttalCards(cards) {
    const list = (Array.isArray(cards) ? cards : []).map((c, i) => normalizeRebuttalCard(c, i));
    const counts = { total: list.length, open: 0, drafted: 0, verified: 0, addressed: 0, provenancePass: 0 };
    const citekeys = new Set();
    const reviewers = new Map();
    for (const c of list) {
      counts[c.status] = (counts[c.status] || 0) + 1;
      if (c.provenanceStatus === "pass") counts.provenancePass++;
      for (const k of c.citekeys) citekeys.add(k);
      if (!reviewers.has(c.reviewer)) reviewers.set(c.reviewer, []);
      reviewers.get(c.reviewer).push(c);
    }
    return { cards: list, counts, citekeys: [...citekeys], reviewers };
  }

  function compileRebuttalMarkdown(cards, opts) {
    const o = opts || {};
    const title = cleanStr(o.manuscriptTitle || "Untitled Manuscript");
    const journal = cleanStr(o.journalName || "");
    const dateStr = cleanStr(o.dateStr || new Date().toISOString().slice(0, 10));
    const style = String(o.style || "apa7").toLowerCase();
    const itemMap = toItemMapByCitekey(o.items || []);
    const summary = summarizeRebuttalCards(cards);

    const out = [
      `# Response to Reviewers — ${title}`,
      "",
      journal ? `**Journal / Venue:** ${journal}  ` : null,
      `**Date:** ${dateStr}  `,
      `**Summary:** ${summary.counts.total} critique(s) · ${summary.counts.addressed} addressed · ${summary.counts.verified} verified · ${summary.counts.drafted} drafted · ${summary.counts.open} open`,
      "",
      "We sincerely thank the editors and reviewers for their careful evaluation and constructive recommendations. Below is our point-by-point response detailing each revision and its exact manuscript location.",
      "",
      "| Code | Reviewer | Status | Section | Provenance |",
      "|---|---|---|---|---|",
      ...summary.cards.map(
        (c) => `| ${c.code} | ${c.reviewer} | ${c.status.toUpperCase()} | ${c.sectionRef || "—"} | ${c.provenanceStatus.toUpperCase()} |`
      ),
      "",
    ].filter((x) => x !== null);

    const allCitedKeys = new Set();
    for (const [revName, group] of summary.reviewers.entries()) {
      out.push(`## ${revName}`, "");
      for (const c of group) {
        const respRes = replaceCitationsInText(c.response || "_(Response pending)_", itemMap, style, { emitTokens: false });
        for (const k of respRes.citedKeys) allCitedKeys.add(k);
        const afterRes = c.afterExcerpt ? replaceCitationsInText(c.afterExcerpt, itemMap, style, { emitTokens: false }) : null;
        if (afterRes) for (const k of afterRes.citedKeys) allCitedKeys.add(k);

        out.push(`### ${c.code} · ${c.status.toUpperCase()}${c.sectionRef ? ` · ${c.sectionRef}` : ""} · Provenance: ${c.provenanceStatus.toUpperCase()}`);
        out.push("");
        out.push(`> **Reviewer Comment:** ${c.critique || "(Empty)"}`);
        out.push("");
        out.push(`**Author Response:** ${respRes.text}`);
        out.push("");
        if (c.beforeExcerpt || c.afterExcerpt) {
          if (c.beforeExcerpt) out.push(`- **Original Excerpt:** ${c.beforeExcerpt}`);
          if (afterRes) out.push(`- **Revised Excerpt (${c.sectionRef || "Updated Manuscript"}):** ${afterRes.text}`);
          out.push("");
        }
        if (c.citekeys.length) {
          out.push(`*Supporting Evidence:* ${c.citekeys.map((k) => `@${k}`).join(", ")}`);
          out.push("");
        }
      }
    }

    const citedItems = [...allCitedKeys].map((k) => itemMap.get(k)).filter(Boolean);
    if (citedItems.length) {
      const bib = formatBibliography(citedItems, style);
      out.push("## References", "");
      for (const entry of bib) out.push(`- ${entry.plain}`);
      out.push("");
    }

    return {
      markdown: out.join("\n"),
      stats: Object.assign({}, summary.counts, { references: citedItems.length }),
    };
  }

  function buildDocxTableCell(paragraphsXml, opts) {
    const o = opts || {};
    const fill = o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${xmlEscape(o.fill)}"/>` : "";
    const width = o.width ? `<w:tcW w:w="${o.width}" w:type="dxa"/>` : "";
    const leftBorder = o.leftAccent
      ? `<w:tcBorders><w:left w:val="single" w:sz="18" w:space="0" w:color="${xmlEscape(o.leftAccent)}"/></w:tcBorders>`
      : "";
    const mar = '<w:tcMar><w:top w:w="100" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tcMar>';
    return `<w:tc><w:tcPr>${width}${fill}${leftBorder}${mar}</w:tcPr>${paragraphsXml}</w:tc>`;
  }

  function compileRebuttalDocx(cards, opts) {
    const o = opts || {};
    const title = cleanStr(o.manuscriptTitle || "Untitled Manuscript");
    const journal = cleanStr(o.journalName || "");
    const dateStr = cleanStr(o.dateStr || new Date().toISOString().slice(0, 10));
    const style = String(o.style || "apa7").toLowerCase();
    const itemMap = toItemMapByCitekey(o.items || []);
    const summary = summarizeRebuttalCards(cards);
    const dummyCmt = new Set();

    const bodyNodes = [];
    bodyNodes.push(buildDocxParagraph([{ kind: "text", text: `Response to Reviewers — ${title}` }], "Heading1", dummyCmt));
    const metaSegs = [];
    if (journal) metaSegs.push({ kind: "text", text: `Venue: ${journal}   |   `, bold: true });
    metaSegs.push({
      kind: "text",
      text: `Date: ${dateStr}   |   Critiques: ${summary.counts.total} (${summary.counts.addressed} addressed, ${summary.counts.verified} verified, ${summary.counts.drafted} drafted, ${summary.counts.open} open)`,
    });
    bodyNodes.push(buildDocxParagraph(metaSegs, "Normal", dummyCmt));
    bodyNodes.push(
      buildDocxParagraph(
        [
          {
            kind: "text",
            text: "We sincerely thank the editors and reviewers for their thoughtful evaluation and constructive feedback. Below we provide a point-by-point response detailing every manuscript revision, verbatim excerpt change, and verified literature grounding.",
          },
        ],
        "Normal",
        dummyCmt
      )
    );

    // Executive Summary Table
    const tblBorders =
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/></w:tblBorders>';
    const sumHeaderRow =
      "<w:tr>" +
      [
        ["Code", 1200],
        ["Reviewer", 2200],
        ["Status", 1600],
        ["Section Ref", 2400],
        ["Provenance", 1960],
      ]
        .map(([lbl, w]) =>
          buildDocxTableCell(buildDocxParagraph([{ kind: "text", text: lbl, bold: true }], "Normal", dummyCmt), {
            fill: "F1F5F9",
            width: w,
          })
        )
        .join("") +
      "</w:tr>";

    const sumRows = summary.cards.map((c) => {
      const cells = [
        [c.code, 1200, null],
        [c.reviewer, 2200, null],
        [c.status.toUpperCase(), 1600, c.status === "addressed" || c.status === "verified" ? "ECFDF5" : "FFFBEB"],
        [c.sectionRef || "—", 2400, null],
        [c.provenanceStatus === "pass" ? "VERIFIED" : c.provenanceStatus.toUpperCase(), 1960, c.provenanceStatus === "pass" ? "ECFDF5" : null],
      ];
      return (
        "<w:tr>" +
        cells
          .map(([txt, w, fill]) =>
            buildDocxTableCell(buildDocxParagraph([{ kind: "text", text: txt }], "Normal", dummyCmt), { width: w, fill })
          )
          .join("") +
        "</w:tr>"
      );
    });
    bodyNodes.push(`<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/>${tblBorders}</w:tblPr>${sumHeaderRow}${sumRows.join("")}</w:tbl>`);
    bodyNodes.push(buildDocxParagraph([{ kind: "text", text: "" }], "Normal", dummyCmt));

    // Per-Reviewer Point-by-Point Cards
    const allCitedKeys = new Set();
    let cardTableCount = 0;
    for (const [revName, group] of summary.reviewers.entries()) {
      bodyNodes.push(buildDocxParagraph([{ kind: "text", text: revName }], "Heading2", dummyCmt));
      for (const c of group) {
        cardTableCount++;
        const respRes = replaceCitationsInText(c.response || "(Response pending)", itemMap, style, { emitTokens: false });
        for (const k of respRes.citedKeys) allCitedKeys.add(k);
        const afterRes = c.afterExcerpt ? replaceCitationsInText(c.afterExcerpt, itemMap, style, { emitTokens: false }) : null;
        if (afterRes) for (const k of afterRes.citedKeys) allCitedKeys.add(k);

        const cardRows = [];
        // Row 1: Header badge bar
        const badgeText = `${c.code}  ·  Status: ${c.status.toUpperCase()}${c.sectionRef ? `  ·  Location: ${c.sectionRef}` : ""}  ·  Layer 4 Provenance: ${c.provenanceStatus === "pass" ? "VERIFIED" : c.provenanceStatus.toUpperCase()}`;
        cardRows.push(
          "<w:tr>" +
            buildDocxTableCell(buildDocxParagraph([{ kind: "text", text: badgeText, bold: true }], "Normal", dummyCmt), {
              fill: "F8FAFC",
              width: 9360,
              leftAccent: "C2410C",
            }) +
            "</w:tr>"
        );
        // Row 2: Reviewer Comment
        cardRows.push(
          "<w:tr>" +
            buildDocxTableCell(
              buildDocxParagraph(
                [
                  { kind: "text", text: "Reviewer Comment: ", bold: true },
                  { kind: "text", text: c.critique || "(No critique text provided)", italic: true },
                ],
                "Normal",
                dummyCmt
              ),
              { fill: "FFF7ED", width: 9360, leftAccent: "EA580C" }
            ) +
            "</w:tr>"
        );
        // Row 3: Author Response
        const respParas = respRes.text
          .split(/\n+/)
          .filter((ln) => ln.trim())
          .map((ln, idx) =>
            buildDocxParagraph(
              idx === 0
                ? [{ kind: "text", text: "Author Response: ", bold: true }, ...parseInlineSegments(ln, [], {})]
                : parseInlineSegments(ln, [], {}),
              "Normal",
              dummyCmt
            )
          );
        cardRows.push(
          "<w:tr>" +
            buildDocxTableCell(respParas.join(""), { fill: "FFFFFF", width: 9360, leftAccent: "059669" }) +
            "</w:tr>"
        );
        // Row 4 (optional): Before / After Verbatim Revision
        if (c.beforeExcerpt || afterRes) {
          const revParas = [];
          if (c.beforeExcerpt) {
            revParas.push(
              buildDocxParagraph(
                [
                  { kind: "text", text: "Original Excerpt: ", bold: true },
                  { kind: "text", text: c.beforeExcerpt, italic: true },
                ],
                "Normal",
                dummyCmt
              )
            );
          }
          if (afterRes) {
            revParas.push(
              buildDocxParagraph(
                [
                  { kind: "text", text: `Revised Manuscript (${c.sectionRef || "Updated Text"}): `, bold: true },
                  { kind: "text", text: afterRes.text },
                ],
                "Normal",
                dummyCmt
              )
            );
          }
          cardRows.push(
            "<w:tr>" +
              buildDocxTableCell(revParas.join(""), { fill: "F0FDF4", width: 9360, leftAccent: "10B981" }) +
              "</w:tr>"
          );
        }
        // Row 5 (optional): Supporting Evidence Citekeys
        if (c.citekeys.length) {
          cardRows.push(
            "<w:tr>" +
              buildDocxTableCell(
                buildDocxParagraph(
                  [
                    { kind: "text", text: "Grounded Evidence: ", bold: true },
                    { kind: "text", text: c.citekeys.map((k) => `@${k}`).join(" · "), code: true },
                  ],
                  "Normal",
                  dummyCmt
                ),
                { fill: "F8FAFC", width: 9360 }
              ) +
              "</w:tr>"
          );
        }

        bodyNodes.push(`<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/>${tblBorders}</w:tblPr>${cardRows.join("")}</w:tbl>`);
        bodyNodes.push(buildDocxParagraph([{ kind: "text", text: "" }], "Normal", dummyCmt));
      }
    }

    // References Bibliography
    const citedItems = [...allCitedKeys].map((k) => itemMap.get(k)).filter(Boolean);
    if (citedItems.length) {
      const bib = formatBibliography(citedItems, style);
      bodyNodes.push(buildDocxParagraph([{ kind: "text", text: "References Cited in Response" }], "Heading2", dummyCmt));
      for (const entry of bib) {
        const segs = entry.runs.map((r) => ({ kind: "text", text: r.text, italic: r.italic }));
        bodyNodes.push(buildDocxParagraph(segs, "Bibliography", dummyCmt));
      }
    }

    const documentXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      "<w:body>",
      bodyNodes.join(""),
      '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>',
      "</w:body></w:document>",
    ].join("");

    const contentTypesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
      "</Types>",
    ].join("");

    const rootRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      "</Relationships>",
    ].join("");

    const docRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      "</Relationships>",
    ].join("");

    const files = [
      { name: "[Content_Types].xml", data: contentTypesXml },
      { name: "_rels/.rels", data: rootRelsXml },
      { name: "word/_rels/document.xml.rels", data: docRelsXml },
      { name: "word/styles.xml", data: buildDocxStylesXml() },
      { name: "word/document.xml", data: documentXml },
    ];
    const bytes = buildZip(files);
    return {
      bytes,
      files: files.map((f) => f.name),
      stats: Object.assign({}, summary.counts, {
        tables: cardTableCount + 1,
        references: citedItems.length,
        byteLength: bytes.length,
      }),
    };
  }

  // ── Cross-Layer Evidence Auto-Weaver & Epistemic Readiness Bento SVG ───────
  function autoWeaveEvidenceIntoOutline(outline, items, opts) {
    const next = cloneOutline(outline);
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const o = opts && typeof opts === "object" ? opts : {};
    if (!next.sections.length || !list.length) {
      return { outline: next, assignedCount: 0, sectionAdvisories: [] };
    }

    const alreadyAssigned = new Set();
    if (!o.reassignAll) {
      for (const sec of next.sections) {
        for (const id of sec.itemIds || []) alreadyAssigned.add(id);
      }
    } else {
      for (const sec of next.sections) sec.itemIds = [];
    }

    // Build keyword profiles per outline section
    const secProfiles = next.sections.map((sec, idx) => {
      const kws = `${sec.heading || ""} ${sec.description || ""} ${sec.objectiveId || ""}`
        .toLowerCase()
        .match(/[a-z][a-z0-9-]{3,}/g) || [];
      return {
        idx,
        sec,
        slotNum: sec.slotNum != null ? Number(sec.slotNum) : null,
        objectiveId: String(sec.objectiveId || "").trim().toLowerCase(),
        keywords: [...new Set(kws)],
      };
    });

    let assignedCount = 0;
    for (const rawIt of list) {
      const it = normalizeEvidenceItem(rawIt);
      if (!it.id || alreadyAssigned.has(it.id)) continue;

      let bestIdx = 0;
      let bestScore = -1;
      const hay = `${it.text || ""} ${it.counterText || ""} ${it.comment || ""} ${it.workTitle || ""} ${it.pivot || ""}`.toLowerCase();
      const itObj = String(it.objectiveId || "").trim().toLowerCase();

      for (const sp of secProfiles) {
        let score = 0;
        if (itObj && sp.objectiveId && itObj === sp.objectiveId) score += 6.0;
        if (it.slot && sp.slotNum && Number(it.slot) === sp.slotNum) score += 4.5;
        if (it.kind === "dialectical-pair" && (sp.slotNum === 2 || /tension|dialectic|competing|debate|contrast/i.test(sp.sec.heading))) score += 5.0;
        if (it.kind === "constellation-bridge" && (sp.slotNum === 7 || /gap|bridge|future|synthesis/i.test(sp.sec.heading))) score += 5.5;
        if (it.stance === "methodological" && (sp.slotNum === 6 || /method|design|limit/i.test(sp.sec.heading))) score += 4.0;
        if (it.stance === "contrasting" && (sp.slotNum === 2 || /tension|dialectic|competing/i.test(sp.sec.heading))) score += 3.5;
        if ((it.slot === 1 || it.slot === 5 || it.slot === 8) && (sp.slotNum === 5 || /theor|foundation|framework|scope/i.test(sp.sec.heading))) score += 2.8;
        if ((it.slot === 4 || it.slot === 9) && (sp.slotNum === 4 || /empirical|finding|result|outcome/i.test(sp.sec.heading))) score += 2.8;
        if (it.slot === 3 && (sp.slotNum === 6 || sp.slotNum === 2)) score += 2.4;

        for (const kw of sp.keywords) {
          if (hay.includes(kw)) score += 0.9;
        }
        if (score > bestScore) {
          bestScore = score;
          bestIdx = sp.idx;
        }
      }

      const targetSec = next.sections[bestIdx];
      if (!targetSec.itemIds.includes(it.id)) {
        targetSec.itemIds.push(it.id);
        alreadyAssigned.add(it.id);
        assignedCount++;
      }
    }

    const byId = new Map(list.map((x) => {
      const n = normalizeEvidenceItem(x);
      return [n.id, n];
    }));
    const sectionAdvisories = next.sections.map((sec) => {
      const secItems = (sec.itemIds || []).map((id) => byId.get(id)).filter(Boolean);
      const hasContrast = secItems.some((x) => x.stance === "contrasting" || x.kind === "dialectical-pair" || x.slot === 2 || x.slot === 3);
      const uniqueAuthors = new Set(secItems.map((x) => getAuthorDisplayFamily((x.authors || [])[0]))).size;
      const notes = [];
      if (secItems.length === 0) notes.push("No evidence woven into this section yet.");
      else {
        if (secItems.length >= 2 && uniqueAuthors < 2) notes.push("Single-author concentration — add an independent lab or study.");
        if (!hasContrast && /tension|dialectic|discussion|empirical/i.test(sec.heading || "")) {
          notes.push("Echo-chamber watch — consider adding a Slot 2/3 contrasting or boundary passage.");
        }
      }
      return {
        sectionId: sec.id,
        code: sec.code,
        heading: sec.heading,
        itemCount: secItems.length,
        uniqueAuthors,
        hasContrast,
        advisories: notes,
      };
    });

    return { outline: next, assignedCount, sectionAdvisories };
  }

  function renderEpistemicReadinessGaugeSVG(meters, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const isLight = o.theme === "light";
    const m = meters && typeof meters === "object" ? meters : computeEpistemicMeters([], {});
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const card = isLight ? "#ffffff" : "#111827";
    const border = isLight ? "#cbd5e1" : "#24324a";
    const fg = isLight ? "#0f172a" : "#f8fafc";
    const muted = isLight ? "#475569" : "#94a3b8";
    const score = clamp(Number(m.readinessScore) || 0, 0, 100);
    const gaugeCol = score >= 80 ? (isLight ? "#047857" : "#34d399") : score >= 55 ? (isLight ? "#b45309" : "#fbbf24") : (isLight ? "#b91c1c" : "#f87171");
    const slots = DEFAULT_TAXONOMY_SLOTS;
    const slotCounts = (m.coverage && m.coverage.slotCounts) || {};

    const W = 620;
    const H = 84;
    const neff = m.diversity && m.diversity.shannonNeff != null ? roundTo(m.diversity.shannonNeff, 1) : 0;
    const contrastPct = m.stance && m.stance.shares ? Math.round((Number(m.stance.shares.contrasting) || 0) * 100) : 0;
    const covPct = m.coverage && m.coverage.coveragePct != null ? m.coverage.coveragePct : 0;

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Evidence Loom Epistemic Readiness Gauge">`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${bg}" stroke="${border}"/>`,
      `<rect x="10" y="10" width="112" height="64" rx="8" fill="${card}" stroke="${gaugeCol}" stroke-width="1.4"/>`,
      `<text x="66" y="27" text-anchor="middle" fill="${muted}" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700">READINESS</text>`,
      `<text x="66" y="52" text-anchor="middle" fill="${gaugeCol}" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="800">${score}</text>`,
      `<text x="66" y="66" text-anchor="middle" fill="${muted}" font-family="ui-monospace, monospace" font-size="8.5">/ 100 SCORE</text>`,
      `<text x="136" y="25" fill="${fg}" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700">Epistemic Balance &amp; 9-Slot Chromatic Coverage</text>`,
      `<text x="136" y="41" fill="${muted}" font-family="ui-monospace, monospace" font-size="9.5">Diversity N_eff: ${neff} · Contrasting Stance: ${contrastPct}% · 9-Slot Span: ${covPct}% (${Number(m.totalItems) || 0} cards)</text>`,
    ];

    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const cnt = Number(slotCounts[s.num] || 0);
      const x = 136 + i * 52;
      const hex = isLight && s.num === 9 ? "#64748b" : s.hex;
      parts.push(
        `<rect x="${x}" y="50" width="46" height="22" rx="5" fill="${cnt > 0 ? hex : card}" fill-opacity="${cnt > 0 ? "0.22" : "0.6"}" stroke="${cnt > 0 ? hex : border}" stroke-width="1"/>`,
        `<circle cx="${x + 11}" cy="61" r="3.4" fill="${hex}"/>`,
        `<text x="${x + 28}" y="64.5" text-anchor="middle" fill="${fg}" font-family="ui-monospace, monospace" font-size="9.2" font-weight="700">${cnt}</text>`
      );
    }
    parts.push(`</svg>`);
    return parts.join("");
  }

  return {
    DEFAULT_TAXONOMY_SLOTS,
    DEFAULT_OUTLINE_SECTIONS,
    AUDIT_SEVERITY,
    VALID_STANCES,
    VALID_KINDS,
    REBUTTAL_STATUSES,
    parseAuthorName,
    parseAuthorList,
    parseYear,
    parseFrontmatterBlock,
    normalizeAuditStatus,
    normalizeStance,
    normalizeKind,
    normalizeCitekey,
    normalizeEvidenceItem,
    extractEvidenceFromMarkdown,
    createOutlineState,
    addSection,
    removeSection,
    reorderSection,
    assignEvidenceToSection,
    unassignEvidenceFromSection,
    moveEvidenceBetweenSections,
    reorderEvidenceInSection,
    emitSectionDraft,
    emitOutlineMarkdown,
    computeEpistemicMeters,
    extractObsidianComments,
    stripWikilinks,
    flattenCallouts,
    preprocessMarkdown,
    formatInlineCitation,
    formatBibliographyEntry,
    formatBibliography,
    replaceCitationsInText,
    crc32,
    utf8Encode,
    utf8Decode,
    buildZip,
    inflateRawBytes,
    parseZipEntries,
    stripYamlFrontmatter,
    importDocxCommentsToMarkdown,
    xmlEscape,
    buildZoteroFieldInstr,
    compileDocx,
    escapeLatex,
    escapeTypst,
    formatBibtexEntry,
    compileLatex,
    compileQuarto,
    compileTypst,
    compileCleanMarkdown,
    evaluateProvenanceGate,
    createOverrideRecord,
    buildDemoWorkspace,
    renderLoomLogoBentoSVG,
    renderLoomTabBannerSVG,
    normalizeRebuttalCard,
    parseReviewerDecisionText,
    critiqueCardsFromDocxComments,
    buildSampleRebuttalCards,
    summarizeRebuttalCards,
    compileRebuttalMarkdown,
    compileRebuttalDocx,
    autoWeaveEvidenceIntoOutline,
    renderEpistemicReadinessGaugeSVG,
  };
});

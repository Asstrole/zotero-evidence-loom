"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const loomCore = require("../addon/content/loom-core.js");
const adapter = require("../addon/content/zotero-evidence-loom.js");
const manifest = require("../addon/manifest.json");

function loadBootstrapHarness({ loadSubScriptImpl, reason = 5 }) {
  const src = fs.readFileSync(path.join(__dirname, "../addon/bootstrap.js"), "utf8");
  let destructCount = 0;
  const ctx = {
    ADDON_UPGRADE: 6,
    ADDON_INSTALL: 5,
    ADDON_DOWNGRADE: 7,
    APP_SHUTDOWN: 2,
    Zotero: {
      initializationPromise: Promise.resolve(),
      logError() {},
    },
    Services: {
      obs: { notifyObservers() {} },
      io: { newURI: (u) => ({ spec: u }) },
      scriptloader: { loadSubScript: loadSubScriptImpl },
    },
    Components: {
      classes: {
        "@mozilla.org/addons/addon-manager-startup;1": {
          getService() {
            return {
              registerChrome() {
                return {
                  destruct() {
                    destructCount++;
                  },
                };
              },
            };
          },
        },
      },
      interfaces: { amIAddonManagerStartup: {} },
    },
  };
  vm.runInNewContext(src, ctx);
  return {
    run: () => ctx.startup({ id: "zotero-evidence-loom@asstrole", version: "1.0.7", rootURI: "jar:file:///zel.xpi!/" }, reason),
    getDestructCount: () => destructCount,
  };
}

test("DEFAULT_VERSION matches addon/manifest.json (1.0.1) and Zotero 7-11 range", () => {
  assert.equal(adapter.DEFAULT_VERSION, "1.0.7");
  assert.equal(adapter.DEFAULT_VERSION, manifest.version);
  assert.equal(manifest.applications.zotero.id, "zotero-evidence-loom@asstrole");
  assert.equal(manifest.applications.zotero.strict_min_version, "6.999");
  assert.equal(manifest.applications.zotero.strict_max_version, "11.*");
});

test("W2-FA-69: bootstrap.js loadFresh retries ONLY on URI errors and destructs chromeHandle on error", async () => {
  let calls = 0;
  const h = loadBootstrapHarness({
    loadSubScriptImpl() {
      calls++;
      throw new ReferenceError("init fail");
    },
  });
  await assert.rejects(() => h.run(), ReferenceError);
  assert.equal(calls, 1);
  assert.equal(h.getDestructCount(), 1);
});

test("harvestEvidenceFromZoteroItems extracts 9-slot PDF annotations, child notes, and Zotero metadata", () => {
  const cards = adapter.harvestEvidenceFromZoteroItems([
    {
      id: 21,
      key: "ZOT00021",
      title: "Provenance Graphs in Digital Scholarship",
      date: "2025",
      publicationTitle: "Journal of Archival Systems",
      DOI: "10.1000/jas.2025.1",
      extra: "Citation Key: nakamura2025",
      creators: [{ lastName: "Nakamura", firstName: "Hiroshi" }],
      attachments: [
        {
          key: "PDF00021",
          getAnnotations: () => [
            {
              key: "ANN00021",
              annotationColor: "#5FB236",
              annotationPageLabel: "14",
              annotationText: "Page-anchored provenance graphs reduced citation drift by 64%.",
              annotationComment: "Core empirical result",
            },
          ],
        },
      ],
      childNotes: [
        {
          key: "NOTE0021",
          html: "<p>Synthesis memo confirming unbroken custodial chains improve verification accuracy.</p>",
        },
      ],
    },
  ]);

  assert.equal(cards.length, 2);
  assert.equal(cards[0].citekey, "nakamura2025");
  assert.equal(cards[0].slot, 4);
  assert.equal(cards[0].page, "14");
  assert.match(cards[0].sourcePath, /zotero:\/\/open-pdf\//);
});

test("ingestTriangulatedBlock stages Qualitative Studio triangulation into Outline Loom & compiles .docx with Zotero fields", async () => {
  const res = await adapter.ingestTriangulatedBlock({
    codePath: "authenticity/origin",
    title: "Triangulated Synthesis — #authenticity/origin",
    markdown: "Participants anchor trust in studio provenance [@nakamura2025, p. 14].",
    citekeys: ["nakamura2025"],
    empiricalCount: 3,
    literatureCount: 2,
  });
  assert.equal(res.ok, true);
  const ws = await adapter.loadWorkspace();
  assert.ok(ws.items.some((x) => x.id === res.cardId));

  const demo = loomCore.buildDemoWorkspace();
  const byId = new Map(demo.items.map((it) => [it.id, it]));
  const docx = loomCore.compileDocx(
    { outline: demo.outline, evidenceById: byId },
    { style: "apa7", zoteroFieldCodes: true, includeComments: true }
  );
  const check = adapter.validateDocxBytes(docx.bytes);
  assert.equal(check.valid, true);
  const badCheck = adapter.validateDocxBytes(new Uint8Array([1, 2, 3, 4]));
  assert.equal(badCheck.valid, false);
});

test("loom-window.css defines Dark & Light themes, vertical fill layout, Dual-Open buttons, and calibrated Aporia Violet scrollbars", () => {
  const css = fs.readFileSync(path.join(__dirname, "../addon/content/loom-window.css"), "utf8");
  assert.match(css, /\.zel-root\[data-theme="light"\]/);
  assert.match(css, /@media\s*\(prefers-color-scheme:\s*light\)/);
  assert.match(css, /rgba\(167,\s*139,\s*250,\s*0\.52\)/);
  assert.match(css, /\.zel-dual-open/);
  assert.ok(!css.includes("max-height: 460px"));
  assert.ok(!css.includes("!important"));
  assert.ok(!/text-decoration/i.test(css));
});

test("harvestEvidenceFromZoteroItems cross-links note & PDF keys, supports standalone notes, and respects includeAbstractFallback: false", () => {
  const items = [
    {
      id: 30,
      key: "STND0030",
      itemType: "note",
      isNote: () => true,
      getNoteTitle: () => "Standalone Synthesis Note",
      getNote: () => "<p>Standalone reflexive evidence synthesis note over twenty-four chars.</p>",
    },
    {
      id: 31,
      key: "ABST0031",
      title: "Abstract-Only Paper",
      date: "2024",
      abstractNote: "This bibliographic item only has a raw abstract and zero notes or PDF highlights.",
      attachments: [],
      childNotes: [],
    },
    {
      id: 32,
      key: "BOTH0032",
      title: "Paper With PDF & Child Note",
      date: "2025",
      attachments: [
        {
          key: "PDF00032",
          attachmentContentType: "application/pdf",
          getAnnotations: () => [
            {
              key: "ANN00032",
              annotationColor: "#2EA8E5",
              annotationPageLabel: "8",
              annotationText: "Provenance trails anchor credibility.",
              annotationComment: "#zotero/note/u/BKXPXXHZ",
            },
          ],
        },
      ],
      childNotes: [
        {
          key: "NOTE0032",
          html: "<p>Child literature synthesis note summarizing empirical results.</p>",
        },
      ],
    },
  ];
  const notesOnly = adapter.harvestEvidenceFromZoteroItems(items, { includeAbstractFallback: false });
  assert.equal(notesOnly.length, 3, "Should include standalone note, PDF highlight, and child note, excluding raw abstract");
  const annCard = notesOnly.find((c) => c.id === "zann-ANN00032");
  assert.ok(annCard);
  const annTargets = adapter.inspectCardZoteroTargets(annCard);
  assert.equal(annTargets.noteKey, "BKXPXXHZ");
  assert.match(annTargets.pdfUri, /PDF00032/);
  const childNoteCard = notesOnly.find((c) => c.id === "znote-NOTE0032");
  assert.ok(childNoteCard);
  const noteTargets = adapter.inspectCardZoteroTargets(childNoteCard);
  assert.equal(noteTargets.noteKey, "NOTE0032");
  assert.match(noteTargets.pdfUri, /PDF00032/);
});

test("B5-S1-F03, B5-S1-F05 & B5-S1-F06: Evidence Loom fail-closed IRB JSON guard, .docx bytes critique import, and L4 Provenance draft forwarding", async () => {
  assert.equal(adapter.api, adapter, "publicApi.api self-alias must exist");

  // 1. Verify loom-window.js passes bytes directly to critiqueCardsFromDocxComments(bytes) and extracts critique cards
  const winSrc = fs.readFileSync(path.join(__dirname, "../addon/content/loom-window.js"), "utf8");
  assert.match(winSrc, /critiqueCardsFromDocxComments\(bytes\)/);
  assert.ok(!winSrc.includes("critiqueCardsFromDocxComments(parsed.comments"));

  const sampleDocx = loomCore.compileDocx(
    "# Introduction\n\nHistorical lineage anchors trust. %% Reviewer 2: clarify provenance chain %%\n",
    [],
    { style: "apa7", includeComments: true }
  );
  assert.equal(adapter.validateDocxBytes(sampleDocx.bytes).valid, true);
  const extractedCards = loomCore.critiqueCardsFromDocxComments(sampleDocx.bytes);
  assert.ok(Array.isArray(extractedCards) && extractedCards.length >= 1, "must extract reviewer margin comment cards from .docx bytes");
  assert.match(JSON.stringify(extractedCards), /Reviewer 2/);

  // 2. Verify openDraftInCitationProvenance forwards draftText + draftLabel
  const prevZotero = globalThis.Zotero;
  try {
    let capturedOpts = null;
    globalThis.Zotero = {
      CitationProvenance: {
        openAuditWindow(opts) {
          capturedOpts = opts;
        },
      },
    };
    const routeRes = adapter.openDraftInCitationProvenance("# Draft Section\n\n> \"Exact quote\" [@newman2019, p. 14]\n", null, "Chapter 4 Draft");
    assert.equal(routeRes.ok, true);
    assert.ok(capturedOpts);
    assert.match(capturedOpts.draftText, /Exact quote/);
    assert.equal(capturedOpts.draftLabel, "Chapter 4 Draft");

    // 3. Verify malformed aporia-irb-shield-local-only.json triggers fail-closed throw
    const prevIOUtils = globalThis.IOUtils;
    globalThis.Zotero = { Profile: { dir: "/mock-loom-profile" } };
    globalThis.IOUtils = {
      exists: async () => true,
      readUTF8: async () => "{ broken_json: [",
    };
    await assert.rejects(() => adapter.refreshIrbFallbackCache(), /IRB Shield fail-closed/i);
    assert.throws(() => adapter.scrubIrbTextSync("Draft text"), /IRB Shield fail-closed/i);
    globalThis.IOUtils = {
      exists: async () => false,
      readUTF8: async () => "{}",
    };
    await adapter.refreshIrbFallbackCache();
    globalThis.IOUtils = prevIOUtils;
  } finally {
    globalThis.Zotero = prevZotero;
  }
});

test("B9-W3-M08..M14: Evidence Loom Zotero Avionics selects, rockers, semicircular gauge, split resizer, and theme watcher", () => {
  const winSrc = fs.readFileSync(path.join(__dirname, "../addon/content/loom-window.js"), "utf8");
  const prefXhtml = fs.readFileSync(path.join(__dirname, "../addon/content/preferences.xhtml"), "utf8");
  const prefJs = fs.readFileSync(path.join(__dirname, "../addon/content/preferences.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../addon/content/loom-window.css"), "utf8");

  assert.ok(!/el\(doc,\s*"select"/i.test(winSrc), "loom-window.js must have 0 raw <select> elements");
  assert.ok(!/<(?:html:)?select\b/i.test(prefXhtml), "preferences.xhtml must have 0 <select> elements");
  assert.ok(!/<menulist\b/i.test(prefXhtml), "preferences.xhtml must have 0 <menulist> elements");
  assert.ok(!/type="checkbox"/i.test(prefXhtml), "preferences.xhtml must replace raw checkboxes with Avionics rockers");
  assert.match(prefXhtml, /class="aa-zavio-slot"/);
  assert.match(prefJs, /createZoteroAvionicsRocker/);
  assert.match(winSrc, /createZoteroAvionicsSelect/);
  assert.match(winSrc, /createZoteroAvionicsRocker/);
  assert.match(winSrc, /renderZoteroSemicircularGaugeSvg/);
  assert.match(winSrc, /bindZoteroShareKitToggle/);
  assert.match(winSrc, /bindZoteroThemeWatcher\(document,\s*applyTheme/);
  assert.ok(!winSrc.includes("const themeBtn ="), "manual Light/Dark themeBtn must be retired");
  assert.match(winSrc, /zel-split-resizer/);
  assert.match(css, /\.zel-split-resizer\b/);
  assert.match(css, /\.zel-annunciator-lamp\b/);
  assert.equal(adapter.getSuiteCompanions().length, 8);
});

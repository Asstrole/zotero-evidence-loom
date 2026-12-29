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
    run: () => ctx.startup({ id: "zotero-evidence-loom@asstrole", version: "1.0.0", rootURI: "jar:file:///zel.xpi!/" }, reason),
    getDestructCount: () => destructCount,
  };
}

test("DEFAULT_VERSION matches addon/manifest.json (1.0.0) and Zotero 7-11 range", () => {
  assert.equal(adapter.DEFAULT_VERSION, "1.0.0");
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

test("loom-window.css defines Dark & Light themes and calibrated Aporia Violet scrollbars with zero forbidden CSS", () => {
  const css = fs.readFileSync(path.join(__dirname, "../addon/content/loom-window.css"), "utf8");
  assert.match(css, /\.zel-root\[data-theme="light"\]/);
  assert.match(css, /@media\s*\(prefers-color-scheme:\s*light\)/);
  assert.match(css, /rgba\(167,\s*139,\s*250,\s*0\.52\)/);
  assert.ok(!css.includes("!important"));
  assert.ok(!/text-decoration/i.test(css));
});

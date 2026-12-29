# Testing & Quality Assurance — Evidence Loom for Zotero 7–11

## Offline Unit & Static Compliance Suite

Run the zero-network Node.js test suite and static package validator:

```bash
node --test test/*.test.js
python3 build.py
```

### What Is Verified
- **Manifest & Zotero 7–11 Compatibility:** Verifies `zotero-evidence-loom@asstrole`, `strict_min_version: "6.999"`, `strict_max_version: "11.*"`, and `update.json` SHA-512 integrity.
- **Static Security & Hygiene Gates (`build.py`):** Verifies valid XML across all `.xhtml` and `.svg` files, valid `prefs.js` syntax, zero unsafe HTML sinks, zero CSS `!important` or `text-decoration`, zero bare `fetch`, zero regex lookbehinds, and zero PII across all repository files.
- **Shared Core Parity:** Byte-identical `loom-core.js`, `irb-shield-core.js`, `pipeline-guide-core.js`, and `pipeline-guide-zotero.js`.
- **End-to-End Functional Coverage:** Zotero 9-slot PDF annotation & child-note harvesting, `ingestTriangulatedBlock` cross-plugin intake from `Qualitative Studio`, pure-JS OOXML `.docx` compilation with live Zotero `ADDIN ZOTERO_ITEM CSL_CITATION` fields & `validateDocxBytes` wrong-file guard, and Dark/Light + calibrated Aporia Violet scrollbar CSS verification.

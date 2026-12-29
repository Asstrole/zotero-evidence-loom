# Evidence Loom for Zotero 7–11

<p align="center">
  <img src="docs/aporia-atelier-pill.svg" alt="Aporia Atelier · Layer 3.5 Drafting" height="28"/>
  <img src="docs/layer-badge.svg" alt="Layer 3.5 · Manuscript" height="28"/>
  <img src="docs/release-date-badge.svg" alt="Public Beta" height="28"/>
</p>

<p align="center">
  <img src="docs/bento-beta-alert.svg" alt="Public Beta Notice" width="100%"/>
</p>

**Evidence Loom (`zotero-evidence-loom@asstrole`)** brings **Layer 3.5 Manuscript Weaving, Epistemic Readiness Metering, Zero-CLI 5-Format Compilation, and R&R Point-by-Point Rebuttal Studio** natively inside **Zotero 7–11** — sharing the byte-identical `loom-core.js` and `irb-shield-core.js` engines with `obsidian-evidence-loom`.

## Key Capabilities

1. **Outline Loom & `✨ Auto-Weave`:** Harvests 9-slot PDF annotations, Zotero child notes, Constellation bridges, and Qualitative Studio triangulations (`Send to Evidence Loom`) directly into your Evidence Cart and manuscript outline sections.
2. **Epistemic Readiness Gauge & Diversity Meters ($N_{\text{eff}}$):** Measures Shannon/Simpson effective research-group diversity, contrasting-stance balance (Echo-Chamber watch), recency, and 9-slot chromatic breadth before drafting.
3. **5-Format Pure-JS Offline Compiler (Zero Pandoc CLI):** Compiles **Word `.docx`** (with `word/comments.xml` margin comments and live **`ADDIN ZOTERO_ITEM CSL_CITATION`** Zotero Word plugin fields), **LaTeX `.tex` + `.bib`**, **Quarto `.qmd`**, **Typst `.typ`**, and **Clean Markdown `.md`** across APA 7, Chicago, MLA 9, and IEEE styles.
4. **Pre-Submission Provenance Gate:** Audits retraction flags, uncited sections, and fail-closed IRB Pseudonym Shield scrubbing before export, with 1-click handoff to **Citation Provenance (`L4`)**.
5. **Revise & Resubmit Point-by-Point Rebuttal Studio:** Imports Advisor and Reviewer `.docx` margin comments (with pre-flight wrong-file validation) and compiles formatted `.docx` and `.md` Rebuttal Matrices.

<p align="center">
  <img src="docs/bento-suite-install.svg" alt="Aporia Atelier Suite Architecture" width="100%"/>
</p>

## Build & Verification

```bash
node --test test/*.test.js
python3 build.py
```

## License

MIT © Aporia Atelier

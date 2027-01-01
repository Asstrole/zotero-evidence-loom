<div align="center">

<img src="docs/aporia-atelier-pill.svg" width="308" alt="Aporia Atelier">
<br>
<img src="docs/aporia-atelier-orb.svg" width="140" alt="Aporia Atelier Emblem (Beta)">
<br>
<img src="docs/release-date-badge.svg" height="26" alt="Public Beta · Zotero 7–11 &amp; Obsidian">

<h1>Evidence Loom</h1>

<img src="docs/layer-badge.svg" height="26" alt="L3.5 · DRAFTING">

<p><strong>Layer 3.5 · Manuscript Drafting &amp; Compiler Suite Plugin for Aporia Atelier</strong><br>
<sub>Zotero 7–11 · <code>v1.0.7</code> · Local-First · Verbatim-Grounded · Companion: <a href="https://github.com/Asstrole/obsidian-evidence-loom">Obsidian Edition</a></sub></p>

<p><sub><a href="https://github.com/Asstrole/obsidian-taxonomy-zotero-sync">L0 · Zotero Desk</a> · <a href="https://github.com/Asstrole/zotero-library-sentinel">L0 · Sentinel</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-notetaker">L1 · Note-Taker</a> · <a href="https://github.com/Asstrole/zotero-qualitative-studio">L1.5 · Qualitative</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-triage">L2 · Triage</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-constellation">L3 · Constellation</a> · <strong>L3.5 · Loom</strong> · <a href="https://github.com/Asstrole/zotero-citation-provenance">L4 · Provenance</a> · <a href="https://github.com/Asstrole/zotero-atelier-organon">L5 · Organon</a> · <a href="https://github.com/Asstrole/obsidian-vault-fleet-sync">Fleet Sync</a> · <a href="https://github.com/Asstrole/aporia-atelier-mcp">MCP</a></sub></p>

<p><sub><strong>Jump to:</strong> <a href="#whats-new-in-v107">What's New</a> · <a href="#key-capabilities">Features</a> · <a href="#60-second-quick-start">60s Demo &amp; Quick Start</a> · <a href="#zotero-only-vs-hybrid-zotero--obsidian">Zotero vs. Hybrid</a> · <a href="#privacy--network-disclosure">Privacy &amp; Security</a> · <a href="TESTING.md">Testing &amp; Status</a> · <a href="#citing-in-academic-work-apa-7th--bibtex">Cite (APA 7)</a> · <a href="CHANGELOG.md">Changelog</a></sub></p>

</div>

<!-- AA_BETA_CALLOUTS_START -->
<table>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-beta-alert.svg" width="72" alt="Beta Alert"></td>
    <td valign="middle"><strong>ALERT:</strong> This software is in <strong>Public Beta</strong>. Core workflows are feature-complete and heavily tested, though rough edges may remain: back up your vault and Zotero library first, and press <code>F4</code> (<strong>Organon Suite Doctor</strong>) or use the built-in reporting tools to file PII-scrubbed feedback effortlessly.</td>
  </tr>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-suite-install.svg" width="72" alt="Suite Quick Install"></td>
    <td valign="middle"><strong>NOTE:</strong> Bootstrap <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage</strong> via <strong>BRAT</strong> (or a GitHub Release <code>.xpi</code> / <code>.zip</code>), then copy companion BRAT slugs in 1 click (or download Zotero <code>.xpi</code> releases) from <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage&#39;s Command Center (Cockpit Tab)</strong>. Suggestions and feedback are encouraged for future updates.</td>
  </tr>
</table>
<!-- AA_BETA_CALLOUTS_END -->

**Layer 3.5 of the Aporia Atelier Suite**: bring **Manuscript Weaving, Epistemic Readiness Metering, Zero-CLI 5-Format Compilation, Pre-Submission Provenance Gating, and R&R Point-by-Point Rebuttal Studio** natively inside **Zotero 7–11** with zero Pandoc or external CLI dependencies.

Shares byte-identical pure-JS engines (`loom-core.js`, `irb-shield-core.js`) with [`obsidian-evidence-loom`](https://github.com/Asstrole/obsidian-evidence-loom) (`cmp -s` verified).

### What's New in v1.0.7

- **`100%` Zero-`<select>`/`<menulist>` Zotero Avionics Selectors, Live Dark ↔ Light Theme Watcher & 4-Archetype De-Pilling:** Replaced all native `<select>`/`<menulist>` dropdowns across Outline Weaver, Citation Style, Compiler, and R&R Rebuttal Studio with Dark/Light Zotero Avionics selectors, bound live Dark/Light overlay theme watching, and upgraded controls to `5.5px` tactile buttons, `4.5px` recessed LCD telemetry chips, and `[● Label | ON/OFF]` LED rockers.
- **Dual-Open Pop-Out Parity, Hardened IRB Scrubbing, Atomic `.tmp`/`.bak` Atelier Cart & Upgraded `[?]` Studio Guides:** Synced `[NOTE | ⧉]` + `[JUMP PDF | ⧉]` standalone window pop-out clusters, hardened `irb-shield-core.js` against camelCase & digit-suffixed `@citekey` tokens, added atomic `.tmp`/`.bak` cross-session `[🛒]` Atelier Cart persistence & the `41`-module in-suite Organon Component Picker, and refreshed `[?]` Visual Studio Guides.

---

## Key Capabilities

1. **Outline Loom, `✨ Auto-Weave` & Dual-Open Inspector:** Harvests 9-slot Zotero PDF annotations, child notes, **[Taxonomy Constellation](https://github.com/Asstrole/zotero-taxonomy-constellation)** bridges, and **[Qualitative Studio](https://github.com/Asstrole/zotero-qualitative-studio)** triangulations (`Send to Evidence Loom`) directly into your Evidence Cart and manuscript outline sections, with joined **`[NOTE] [⧉]`** + **`[JUMP PDF] [⧉]`** Dual-Open buttons.
2. **Epistemic Readiness Gauge & Diversity Meters (`N_eff`):** Measures Shannon/Inverse-Simpson effective research-group diversity, contrasting-stance balance (Echo-Chamber watch), recency, and 9-slot chromatic breadth before drafting.
3. **5-Format Pure-JS Offline Compiler (Zero Pandoc CLI):** Compiles **Word `.docx`** (with `word/comments.xml` margin comments and live **`ADDIN ZOTERO_ITEM CSL_CITATION`** Zotero Word plugin fields), **LaTeX `.tex` + `.bib`**, **Quarto `.qmd`**, **Typst `.typ`**, and **Clean Markdown `.md`** across APA 7, Chicago, MLA 9, and IEEE styles.
4. **Pre-Submission Provenance Gate:** Audits retraction flags, uncited sections, and fail-closed IRB Pseudonym Shield scrubbing before export, with 1-click handoff to **[Citation Provenance Auditor (`L4`)](https://github.com/Asstrole/zotero-citation-provenance)**.
5. **Revise & Resubmit Point-by-Point Rebuttal Studio:** Imports Advisor and Reviewer `.docx` margin comments (with pre-flight wrong-file validation) and compiles formatted `.docx` and `.md` Rebuttal Matrices.

---

## 60-Second Quick Start

1. Download **`zotero-evidence-loom.xpi`** from the [latest GitHub Release](https://github.com/Asstrole/zotero-evidence-loom/releases/latest).
2. In Zotero 7–11, open **Tools → Plugins → ⚙️ → Install Plugin From File…** and select `zotero-evidence-loom.xpi`.
3. Open **Evidence Loom** from the **Aporia Orb** status menu, **`Tools → Aporia Atelier Suite`**, the **`[Orb] Atelier`** item-tree column, or **`Ctrl+Shift+K`**, and click **`🧪 Demo`** (or **`Harvest Library`**) to inspect `✨ Auto-Weave`, the `N_eff` Epistemic Readiness Gauge, `.docx`/`.tex`/`.qmd`/`.typ` compilation, and the R&R Rebuttal Studio immediately.

---

## Zotero-Only vs. Hybrid Zotero + Obsidian

| Workflow | Requirements | What You Get |
|---|---|---|
| **Zotero-Only** | `zotero-evidence-loom.xpi` | Full 5-tab Zotero manuscript outliner, `✨ Auto-Weave`, Shannon/Simpson `N_eff` diversity meters, Pre-Submission Gate, R&R Rebuttal Studio, and pure-JS `.docx` (with live Zotero `CSL_CITATION` fields), `.tex`/`.bib`, `.qmd`, `.typ`, and `.md` compilation. |
| **Hybrid Zotero + Obsidian** | + `obsidian-evidence-loom` | Byte-identical `loom-core.js` & `irb-shield-core.js` engines (`cmp -s`), identical `.docx`/`CSL_CITATION` compiler output, and shared Colleague Share Kit `.zip` staging across Zotero and Obsidian. |

---

## Privacy & Network Disclosure

| Component | Network Traffic | Data Transmitted |
|---|---|---|
| Evidence harvest, `✨ Auto-Weave`, `N_eff` diversity & Echo-Chamber meters, Pre-Submission Gate | **None** (100% local pure JS) | None |
| `.docx` (OOXML), `.tex`/`.bib`, `.qmd`, `.typ`, `.md` compilation & `.docx` margin-comment R&R import | **None** (pure-JS PKZIP DEFLATE; zero Pandoc CLI) | None |
| IRB Pseudonym Shield (`aporia-irb-shield-local-only.json`) | **None** (air-gapped inside local Zotero profile; fail-closed on export) | None |
| Zotero add-on updater (`manifest.json` `update_url`) | Standard Zotero update check | Standard add-on version check only |

---

## Aporia Atelier Suite

| Layer | Zotero 7–11 Plugin | Obsidian / MCP Companion |
| :---: | :--- | :--- |
| **L0** — Library & Hygiene | [zotero-library-sentinel](https://github.com/Asstrole/zotero-library-sentinel) (`v1.3.14`) | [obsidian-taxonomy-zotero-sync](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync) (`v1.18.14`) |
| **L1** — Coding & Note Highlights | [zotero-taxonomy-notetaker](https://github.com/Asstrole/zotero-taxonomy-notetaker) (`v1.16.11`) | [obsidian-taxonomy-notetaker](https://github.com/Asstrole/obsidian-taxonomy-notetaker) (`v1.16.11`) |
| **L1.5** — Plain-Markdown & Zotero CAQDAS | [zotero-qualitative-studio](https://github.com/Asstrole/zotero-qualitative-studio) (`v1.0.7`) | [obsidian-qualitative-studio](https://github.com/Asstrole/obsidian-qualitative-studio) (`v1.3.11`) |
| **L2** — Verbatim Taxonomy Triage & Command Center | [zotero-taxonomy-triage](https://github.com/Asstrole/zotero-taxonomy-triage) (`v1.32.12`) | [obsidian-taxonomy-triage](https://github.com/Asstrole/obsidian-taxonomy-triage) (`v1.33.11`) |
| **L3** — Cross-Corpus Epistemic Synthesis | [zotero-taxonomy-constellation](https://github.com/Asstrole/zotero-taxonomy-constellation) (`v1.6.12`) | [obsidian-taxonomy-constellation](https://github.com/Asstrole/obsidian-taxonomy-constellation) (`v1.12.12`) |
| **L3.5** — Manuscript Loom & R&R Studio | **zotero-evidence-loom** (`v1.0.7`, *this repo*) | [obsidian-evidence-loom](https://github.com/Asstrole/obsidian-evidence-loom) (`v1.4.11`) |
| **L4** — Citation Provenance & Retraction Shield | [zotero-citation-provenance](https://github.com/Asstrole/zotero-citation-provenance) (`v1.1.12`) | [obsidian-citation-provenance](https://github.com/Asstrole/obsidian-citation-provenance) (`v1.7.11`) |
| **L5** — AI Workbench, Fleet & MCP | [zotero-atelier-organon](https://github.com/Asstrole/zotero-atelier-organon) (`v1.1.11`) | [obsidian-atelier-organon](https://github.com/Asstrole/obsidian-atelier-organon) (`v1.0.11`) · [Vault Fleet Sync](https://github.com/Asstrole/obsidian-vault-fleet-sync) (`v2.0.11`) · [MCP](https://github.com/Asstrole/aporia-atelier-mcp) (`v1.2.0` · 33 tools · 6 resources) |

---

## Citing in Academic Work (APA 7th & BibTeX)

Machine-readable citation metadata is available in [`CITATION.cff`](CITATION.cff) (used by GitHub's *Cite this repository* sidebar), and offline test scope plus Public Beta limitations are documented in [`TESTING.md`](TESTING.md).

**APA 7th Edition (§10.10 Computer Software):**
> Aporia Atelier. (2026). *Evidence Loom for Zotero 7–11* (Version 1.0.7) [Computer software]. https://github.com/Asstrole/zotero-evidence-loom

**BibTeX:**
```bibtex
@software{aporia_atelier_zotero_evidence_loom_2026,
  author  = {{Aporia Atelier}},
  title   = {Evidence Loom for Zotero 7--11},
  version = {1.0.7},
  year    = {2026},
  url     = {https://github.com/Asstrole/zotero-evidence-loom},
  license = {MIT}
}
```

**Sample Methods-Section Transparency Note (adapt as needed):**
> Manuscript sections were organized from page-anchored verbatim evidence cards and compiled locally using *Evidence Loom for Zotero 7–11* (Aporia Atelier, 2026), monitoring effective source diversity and citation provenance prior to export.

## Development & Verification

```bash
node --test test/*.test.js
PII_PATTERNS_FILE=/path/to/.pii-patterns python3 build.py
```

Licensed under the [MIT License](LICENSE).

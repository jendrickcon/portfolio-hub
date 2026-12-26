# DESIGN.md — Portfolio Hub Visual System

Single source of truth for visual identity, tokens, geometry, surfaces, and motion across `/` (`professional/`) and its visual bridge to `/explore/`. If CSS drifts from this document, `DESIGN.md` wins unless updated in the same commit.

---

## 1. Art Direction Card

- **Product:** Personal engineering portfolio and interactive project hub for Jendrick A. Coniconde (Enuhri) — showcasing UI architecture, front-end systems, QA discipline, and flagship builds led by Kuro.
- **Character:** Architectural, deliberate, quietly tactile.
- **World:** Drafting paper, dark-slate blueprint ink, and calibrated studio hardware — where portfolio chrome stays quiet so real interactive software carries the color and energy.
- **Leading Moments (where color, depth, and craft concentrate):**
  1. Live interactive project reconstructions (`Kuro Studio` + opt-in procedural Three.js 3D Kuro, `UDM-RADAR` student analytics, `StudyQuest` learning flow) and their centered expanded theater windows.
  2. The dual-mode 3D/2D `Explore` CRT workstation (`/explore/`).
- **Signature Detail:** Thin orthogonal blueprint routing traces paired with calibrated structural hairlines, crisp editorial `Newsreader` headings, and tactile micro-feedback strictly on direct user actions.
- **Anti-Qualities (explicitly rejected):** Generic purple-to-indigo SaaS dark mode; glowing neon chrome; glossy glass blobs; marketing eyebrow/pill stacks; heavy neumorphic shadows muddying dark surfaces; abstract placeholder art where real software exists.

---

## 2. Color System (Dual Designed Themes)

Do not invert Light to make Dark. Both themes use tinted neutrals, 3 text roles, and one restrained cobalt accent (`60-30-10`: neutral ground / tonal surface / cobalt accent).

### Dark Theme: **Ink** (default, `[data-theme="dark"]`)
| Role | Token | Hex | Approx. OKLCH | Usage |
| --- | --- | --- | --- | --- |
| Ground | `--page` | `#11151b` | `oklch(0.195 0.014 252)` | Page canvas, sticky header |
| Surface | `--surface` | `#171c24` | `oklch(0.228 0.017 253)` | Primary containers, modals, cards |
| Surface Raised | `--surface-raised` | `#1d2430` | `oklch(0.262 0.021 254)` | Interactive controls, bars, active tiles |
| Surface Soft | `--surface-soft` | `#202733` | `oklch(0.278 0.022 254)` | Hover states, inset tracks |
| Primary Text | `--text` | `#f0ede5` | `oklch(0.945 0.011 85)` | Headlines, primary labels (contrast > 13:1) |
| Muted Text | `--text-muted` | `#aeb6c2` | `oklch(0.772 0.018 256)` | Descriptions, secondary metadata (contrast > 7:1) |
| Structural Border | `--line` | `#303846` | `oklch(0.342 0.023 256)` | Dividers, container hairlines |
| Control Border | `--line-strong` / `--control-border` | `#4a5568` | `oklch(0.450 0.028 256)` | Focusable control edges (≥ 3:1 UI contrast) |
| Primary Accent | `--accent` | `#7fa6ff` | `oklch(0.725 0.145 262)` | Primary CTA fill, active progress, links |
| Accent Hover | `--accent-strong` | `#9bb9ff` | `oklch(0.795 0.118 262)` | Hover/active text & emphasis |
| On-Accent Ink | `--on-accent` | `#0d1320` | `oklch(0.184 0.024 258)` | Text on `--accent` primary buttons (> 7.5:1) |
| Verified / Status | `--verified` | `#7db896` | `oklch(0.735 0.075 156)` | Confirmed copy checkmark, semantic pass only |

### Light Theme: **Drafting Paper** (`[data-theme="light"]`)
| Role | Token | Hex | Approx. OKLCH | Usage |
| --- | --- | --- | --- | --- |
| Ground | `--page` | `#f4f6f5` | `oklch(0.971 0.004 165)` | Architectural drafting-paper page ground |
| Surface | `--surface` | `#ffffff` | `oklch(1.000 0.000 0)` | Cards, case panels, modals |
| Surface Raised | `--surface-raised` | `#edf1ef` | `oklch(0.955 0.006 165)` | Interactive buttons, toolbars |
| Surface Soft | `--surface-soft` | `#e7ece9` | `oklch(0.940 0.008 165)` | Hover states, inset wells |
| Primary Text | `--text` | `#18201e` | `oklch(0.240 0.012 175)` | Headlines, primary UI (> 15:1) |
| Body Text | `--body-text` | `#2f3a36` | `oklch(0.342 0.015 170)` | Paragraph reading copy (> 10:1) |
| Muted Text | `--text-muted` | `#3d4a45` | `oklch(0.402 0.017 170)` | Metadata & secondary labels (> 8:1) |
| Structural Border | `--line` | `#ced8d3` | `oklch(0.875 0.011 165)` | Hairline dividers |
| Control Border | `--line-strong` | `#76867f` | `oklch(0.605 0.018 168)` | Explicit control outlines (≥ 3:1) |
| Primary Accent | `--accent` | `#214aa7` | `oklch(0.430 0.148 263)` | Primary CTA, links (> 7.5:1 on white) |
| Accent Hover | `--accent-strong` | `#183b86` | `oklch(0.365 0.135 264)` | Hover/active accent |
| On-Accent Ink | `--on-accent` | `#ffffff` | `oklch(1.000 0.000 0)` | Text on primary button |
| Verified / Status | `--verified` | `#2d6a4f` | `oklch(0.475 0.088 158)` | Verified state, copy checkmark |

*Domain isolation:* Inside interactive project previews (`.demo-kuro`, `.demo-radar`, `.demo-study`) and `/explore/`, each project retains its authentic native palette (Kuro warm studio `#141210` + coral `#ef6244`, UDM-RADAR navy `#0C1B2E` + teal/blue, StudyQuest indigo `#6366F1`, Explore CRT phosphor green/cyan). Never bleed demo colors onto portfolio chrome.

---

## 3. Typography System

Self-hosted local variable fonts (`professional/assets/fonts/`):
- **Display (`--serif`):** `"Newsreader", Georgia, serif` — weight `550`–`580`, tight display tracking (`-0.015em` to `-0.03em`), `text-wrap: balance`.
- **Body & UI (`--sans`):** `"IBM Plex Sans", system-ui, sans-serif` — weights `400`–`600` (never `700`–`900` on body chrome), `text-wrap: pretty`, `-webkit-font-smoothing: antialiased`.
- **Technical / Figures (`--mono`):** `"IBM Plex Mono", Consolas, monospace` — used strictly for technical metadata, timelines, and `font-variant-numeric: tabular-nums` figures; never decorative costume prose.

| Role | Family | Size | Line Height | Weight |
| --- | --- | --- | --- | --- |
| Hero H1 | `--serif` | `clamp(36px, 4.8vw, 72px)` | `1.08` | `560` |
| Section H2 | `--serif` | `clamp(32px, 4vw, 56px)` | `1.10` | `550` |
| Featured Project H2 | `--serif` | `clamp(42px, 4.6vw, 68px)` | `1.05` | `560` |
| Card / Subhead H3 | `--sans` / `--serif` | `17px–22px` | `1.25` | `550–600` |
| Body Copy | `--sans` | `16px` (lead `17–18px`) | `1.55–1.60` | `450` |
| UI Control / Button | `--sans` | `13.5px–14px` | `1.0` | `600` |
| Metadata / Caption | `--sans` / `--mono` | `12px–13px` | `1.4` | `450–600` |

**Typography discipline:** Sentence case by default across buttons, nav, and captions (avoid uppercase tracked-caps labels except genuine code/CRT hardware identifiers). Never use negative tracking on text `< 20px`. Use typographic glyphs (`≤`, `–`, `—`, `·`, `→`) instead of ASCII `<=` or `--`.

---

## 4. Layout Geometry, Spacing & Viewport Matrix

- **Base grid:** `4px` spacing scale (`4, 8, 12, 16, 20, 24, 32, 48, 64`). Proximity rule: internal control padding < sibling gap < group gap ≤ container padding.
- **Content container:** `width: min(1240px, 92vw); margin: auto;`.
- **Sticky header:** `height: 72px` (`--hh: 72px`) on desktop; clean two-row bar on `< 960px`.
- **Required verification matrix:**
  - Desktop Standard: `1280×800` (must fit horizontal `.enh` runway AND above-the-fold Hero + modal fit)
  - Desktop Wide: `1440×900` (and `1920×1080` for Entry Gate balance)
  - Tablet / Compact: `1024×768`
  - Phone Standard & Small: `390×844` and `320×667`
  - Browser zoom: `100%`, `150%`, `200%` (and up to `400%` inside `/explore/`)

---

## 5. Surfaces, Borders & Concentric Radii

- **Surface Rule (ONE elevation language per theme):**
  - **Dark Ink:** Elevation comes from **tonal surface steps** (`--page` → `--surface` → `--surface-raised`) + **1px structural hairlines** (`--line` / `--line-strong`) + subtle top inner highlight `inset 0 1px 0 rgba(255,255,255,.06)`. Floating modals/islands may use a single neutral drop shadow (`0 20px 56px rgba(0,0,0,.48)`). **Do not** apply dark neumorphic outer halos (`--neu-raise`) around inline dark-mode cards, pills, or buttons.
  - **Light Drafting Paper:** Retains clean **tactile paper elevation** (`--neu-raise` / `--neu-raise-sm` soft white top-left highlight + gentle cool-slate drop shadow) with quiet `--line` borders (never thick dark outlines competing with soft elevation).
- **Concentric Radius Scale (`outerRadius = innerRadius + padding`, min `4px`):**
  - `--radius-inner: 6px` (inner demo cards, tabs, pills inside `10px+` padded frames)
  - `--radius-control: 10px` (buttons, inputs, compact interactive cards)
  - `--radius-panel: 16px` (preview shells, capability cards, dialogs)
  - `--radius-window: 20px` (expanded floating modal, Entry Gate container)
  - `--radius-island: 24px` (floating `.work-island` navigator)
  - `--radius-pill: 999px` (reserved strictly for segmented toggles / status chips, never forced onto rectangular cards)
- **Image Outlines:** Apply a crisp `1px` neutral outline (`oklch(1 0 0 / 0.10)` in Dark, `oklch(0 0 0 / 0.10)` in Light) on screenshots and portrait imagery.

### Contained vs. Expanded Interactive Snippets (Permanent Rule)
- **Height-locked inline previews (`#overview` & inline project panels):** Inline snippets act as compact, height-budgeted windows into each project; switching tabs must stay close to the default tab height (`≤ 28px` variance) and never push downward into neighboring sections (such as `#overview`'s `"More experiments"` strip).
- **Hide secondary chrome inline:** Move deep form rows (`LENGTH`, submit CTAs), playback/transport toolbars (`Play/Pause`, scrubbers, `CC`, camera switchers), export notes, calculators, and dense consoles behind `.kuro-expanded-only` / `.snippet-expanded-only` so inline views remain calm and balanced.
- **Unlock full repo-fidelity controls on expand:** Opening the floating modal (`.project-demo.is-expanded`) reveals the full interactive workflow — deep forms, playback/camera/caption controls, visual swatch grids, custom names, and secondary notes — while preserving live state across teleportation.
- **Zero overlapping floating labels:** Interactive lenses and compact avatar clusters (such as `Meet the Kuromates` Venn orbs) never float technical metadata pills over headings or adjacent avatars; surface personality or combo updates cleanly through the dedicated speech bubble or `aria-label`.

---

## 6. Iconography & Imagery

- **Icons:** Inline self-hosted `currentColor` SVGs only (`16px–18px`, `1.6px–1.8px` stroke beside `500–600` text). Repository links always use the inline GitHub mark with no trailing northeast arrow; directional arrows belong strictly to navigation/launch actions. Zero emojis as UI icons.
- **Imagery:** Real captures and live interactive reconstructions only — no stock photos, no generic abstract blobs. Every capture carries meaningful `alt` text and crisp aspect-ratio framing.

---

## 7. Motion System & Restraint

**Philosophy:** Quiet editorial restraint on portfolio chrome; expressive tactile craft reserved for real interactive moments (Kuro 3D/Studio, Explore CRT, expanded snippet teleportation, copy-to-checkmark feedback).

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| Fast Feedback | `--motion-fast` | `150ms` | Hover color/surface shifts, focus cues, press states |
| Theme Switch | `--motion-theme` | `180ms` | Targeted top-level surface color transitions (never universal `*`) |
| Modal / Disclosure | `--motion-expand` | `240ms` | Floating modal open/close, height transitions, case swap |
| Standard Easing | `--ease-standard` | `cubic-bezier(.2, .7, .2, 1)` | Default ease-out across all chrome |
| Press Feedback | active scale | `scale(0.96)` | Tactile button/control click response (never `< 0.95`) |
| Contextual Icon Swap | CSS overlay | `opacity 0→1`, `scale 0.25→1`, `blur 4px→0` (`cubic-bezier(.2,0,0,1)`) | Copy email → checkmark morph |

**Motion Rules:**
- **Never** use `transition: all`. Always list explicit composited properties (`transform`, `opacity`, `background-color`, `border-color`, `color`).
- **Zero idle loops on portfolio chrome:** No pulsing status dots, no bouncing arrows, no drifting orbs behind `#about` text. (Ambient blueprint field responds only to pointer movement and sleeps at 0 FPS when settled.)
- **`prefers-reduced-motion: reduce`:** Replace spatial motion with instant swaps or gentle opacity crossfades; preserve all functional feedback, focus, and state cues.

---

## 8. Explicit Anti-Slop Ban List

Agents must never ship any of the following without explicit owner approval:
1. Stacked tracked-caps eyebrows (`01 // ...`, `HELLO, WORLD!`), exclamation marks in UI copy, or decorative glowing green/cyan dots on non-live labels.
2. Competing double elevation (muddy dark neumorphic shadows + thick borders on Dark Ink).
3. Nested radii where an inner element has a larger radius than its parent container.
4. Redundant helper narration that merely paraphrases a heading or repeats the same disclaimer multiple times inside one card.
5. Duplicated CTAs in adjacent regions (e.g., `View résumé` in both the sticky header and immediately below in the hero row) or `Next:` buttons on featured project chapters.
6. Outdated OJT-seeking copy (`"Available immediately for a 486-hour OJT placement"`).

---

## 9. Recorded Contradictions (WP-001 to WP-004 Status)

Resolved and verified in headless Chromium across `1280×800`, `1440×900`, `1920×1080`, `640×480` CRT embed, `390×844`, and `320×667`:
- ~~`professional/style.css` still applies `--neu-raise` / `--neu-raise-sm` drop shadows on Dark Ink controls (`WP-002`).~~ **Resolved:** Dark Ink uses tonal steps + hairline borders + `inset 0 1px 0 rgba(255,255,255,.06)` (`--overlay-shadow` reserved for floating overlays); Light Drafting Paper keeps tactile paper elevation.
- ~~`.chapter-preview` (`16px`) → `.demo-kuro` (`5px`) → `.kuro-broadcast-card` (`8px`) breaks concentric radii (`WP-002`).~~ **Resolved:** Concentric `16px → 8px → 6px` radii and `1px` neutral image outlines applied.
- ~~Horizontal `.enh` runway collapses on `1280×800` laptops (`WP-003`).~~ **Resolved:** Short-desktop runway tuning (`@media (min-width: 1024px) and (max-height: 840px)`) keeps `enh === true` and `.work-island` visible at both `1280×800` (`#kuro` `detH = 400px`, `#other-projects` `scrollH = 704px` with `Smaller builds` clear beneath `.work-island`) and `1440×900`.
- ~~`#entry-gate` & `#about` still carry eyebrow/pill clutter, 3 hero CTAs, and outdated OJT availability copy (`WP-001`).~~ **Resolved:** Deslopped sentence-case Entry Gate (with fixed-clipped fluid halos, zero scrollbar), concrete `#about` builder headline, 2 CTAs, calm 4-item `Flagship & live builds` anchor, hero orbs removed, and outdated OJT-seeking copy retired.
- ~~Expanded Kuro Studio modal clips `Custom Names` below the `1280×800` fold (`WP-004`).~~ **Resolved:** Compact swatch grid (`42px`) + inline `Hosts` / `Custom Names` row fits cleanly above the fold (`680px ≤ 724px`).

Remaining non-blocking maintenance follow-up:
- `professional/style.css` dead legacy selectors (`.fact-avail-dot`, `.entry-meta-pill`, `.about-status-pill`, `.about-ambient`, `.about-orb*`, `.about-eyebrow-row`) were pruned; full structural consolidation of older stacked `.btn` / `.rail` / `.entry-*` cascade layers remains an optional future refactor.

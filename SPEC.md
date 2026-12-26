# SPEC.md — Portfolio Hub Product & Architecture Specification

Source of truth for positioning, route architecture, section anatomy, verified content rules, and acceptance gates. Paired with `DESIGN.md` and `AGENTS.md`.

---

## 1. Product Goal & Audience Positioning

- **Owner:** Jendrick A. Coniconde (Enuhri) — BSIT student in Metro Manila, Philippines, currently completing his 486-hour OJT placement (company already secured).
- **Primary Audience:** Engineering hiring managers, tech leads, collaborators, and hackathon judges evaluating UI architecture, front-end implementation, QA rigor, and systems integration for post-graduation junior roles and collaborations.
- **Core Visitor Job (First 10 Seconds):** Immediately verify *what Jendrick builds and ships*, interact directly with flagship software (starting with **Kuro**), inspect real engineering evidence/code, or jump into the interactive **Explore** CRT workstation.
- **Positioning Update (Mandatory):** Retire all `"Available immediately for a 486-hour OJT placement"` copy across `#about`, `#profile`, and `#contact`. Replace with durable post-OJT-secured framing (e.g., BSIT senior completing OJT · open to technical collaborations and post-graduation junior roles in UI/front-end, QA, and systems integration).

---

## 2. Route & Application Architecture (`vercel.json`)

| Route | Source | Role |
| --- | --- | --- |
| `/` | `professional/index.html` | Canonical Professional Portfolio + session-scoped Entry Gate |
| `/explore/` | `explore/index.html` | Dual-mode Procedural 3D & Pixel 2D CRT Workstation |
| `/art-gallery/` | `art-gallery/index.html` | Enuhri Art Gallery interactive experiment |
| `/cyberdefender/` | `cyberdefender/index.html` | Browser-playable Cyber Defender adaptation |
| `/sandbox/` | `sandbox/index.html` | Falling-sand material simulation (also hidden floppy in Explore) |
| `/devpath/` | `devpath/index.html` | Interactive Game Architecture decision graph |
| `/?embed=1` | `professional/index.html` | Same-origin full portfolio embedded inside Explore CRT Slot 01 |
| `/?embed=project&project=kuro\|udm-radar\|studyquest` | `professional/index.html` | Scoped interactive reconstructions inside Explore CRT dossiers |

Legacy paths `/professional/*` and `/portfolio/*` redirect (`308`) to `/`.

---

## 3. Root Page Anatomy (`/`)

### 3A. Entry Gate (`#entry-gate`, session-scoped)
- Shown once per browser tab (`sessionStorage`), bypassed on direct section hashes (`/#kuro`, `/#contact`, etc.), `?entry=0`, or iframe embeds.
- Concise, deslopped two-card chooser: **View Professional Portfolio** (primary) vs. **Explore the Workstation** (secondary). Smooth non-twitching pointer halo + continuous spine signal pulses ending cleanly at the broken dashed tie-lines.

### 3B. Locked 6-Section Flow
1. **`#about` (Intro Hero):** Concrete builder headline naming what Jendrick designs, builds, and tests + concise one-sentence focus + primary CTA (`View selected projects`) and one secondary CTA (`Contact` — `View résumé` stays in the sticky header rather than repeating) + calm visual showcase anchor on desktop so real work is felt immediately without empty right-hand void. Zero seamless-scroll barrier into `#profile`.
2. **`#profile` (Profile & Project-Linked Toolkit):** Portrait (`4:5`), concise factual sidebar (updated OJT-in-progress status), working philosophy, privacy-safe Résumé modal trigger, and interactive Project-Linked Toolkit shelves linked strictly to real projects.
3. **`#work` (Selected Projects — 5-Panel Horizontal Runway):**
   - Must activate cleanly (`.enh = true`) on **both `1280×800` laptops and `1440×900+` desktops** with the floating `.work-island` (`Overview | Kuro | UDM-RADAR | StudyQuest | Other Projects`).
   - **Panel 01 — Overview (`#overview`):** 3 featured project rows (`Kuro`, `UDM-RADAR`, `StudyQuest`), live interactive preview with top-right Expand SVG button, plus compact other-projects strip.
   - **Panel 02 — Kuro (`#kuro`, Flagship #1):** Built for SLAY HACKS 2026 with John Rae Osorio (`zap1104`). Interactive `Broadcast Stage` + opt-in lazy Three.js 3D plush Kuro guide + real `Kuro Studio` (6 Art Styles, 6 Cast Styles, 4 Backdrops, 2/3 Hosts) + `AI Failover`. Expanded modal mirrors Kuro's real app structure (`Wide`/`9:16` toggle, visual style swatches, optional custom names, zero clipping at `1280×800`).
   - **Panel 03 — UDM-RADAR (`#udm-radar`, #2):** Academic capstone (PHP/MySQL/Python) with synthetic advisory data. Expanded modal mirrors UDM-RADAR's Student Portal layout (navy sidebar, KPIs, full-width GWA trend, grades table).
   - **Panel 04 — StudyQuest (`#studyquest`, #3):** Gamified Django learning platform (`https://studyquest-prototype.onrender.com/`). Expanded modal mirrors StudyQuest's topbar, 2-column dashboard, path, review, and interactive quiz.
   - **Panel 05 — Other Projects (`#other-projects`):** Personal & assessment builds (`Audiary`, `Mini PCS`, `LAYA`, `Waffle's Nine Lives`) + Hub experiments (`Enuhri Art Gallery`, `Cyber Defender`, `Sandbox`, `DevPath`).
4. **`#capabilities` (How I Contribute):** 6 interactive cards opening the shared accessible detail dialog with real evidence.
5. **`#journey` (Timeline):** Chronological verified milestones (UdM BSIT, SHS ICT, TESDA NC II, AWS Prompt Engineering, UMak ITSO 2026, SLAY HACKS 2026 — Kuro).
6. **`#contact` (Contact):** Updated post-OJT-secured intro, `Email conicondejendrick@gmail.com` primary CTA paired immediately with the unwrapped inline Copy SVG icon (animated checkmark + polite `aria-live`), plus GitHub, LinkedIn, and View résumé links.

### 3C. Featured Project Action Bar Contract
- **No `Next:` button** on `#kuro`, `#udm-radar`, or `#studyquest`.
- Single-row action bar: **Left** `View repository` (GitHub mark) · **Middle** `How it was built` (tactile button wrapper, no `"Read"`) · **Right** `Launch Live App` (`Kuro`: `https://meetkuro.vercel.app`, `StudyQuest`: `https://studyquest-prototype.onrender.com/`, `UDM-RADAR`: clean 2-control balance with no fake live link).
- Secondary links (e.g., Kuro's `Watch 3:00 Demo` → `https://youtu.be/3PiPljCNHw4`) live inside the `How it was built` detail view beside `Back to summary`.

### 3D. Contained vs. Expanded Interactive Snippets (WP-007B / WP-008+)
- **Contained inline snippets (`#overview` & inline project panels):** Keep all tabs compact and height-locked so switching tabs never pushes `#overview` downward into `"More experiments"` or breaks the `1280×800` horizontal runway.
- **Secondary controls gated by expand:** Place deep form rows (e.g., `LENGTH`, `Preview Episode →`), playback/transport bars (`Play/Pause`, scrub slider, `CC`, camera modes), export notes, calculators, and dense toolbars behind `.kuro-expanded-only` / `.snippet-expanded-only`.
- **Expanded floating modal (`.project-demo.is-expanded`):** Unlocks the full repo-fidelity experience with live state preserved across DOM teleportation and zero clipping above `1280×800`.
- **Clean orb/lens interactions:** Never mount overlapping technical tag pills over headings or avatar clusters; report orb personality lines in the dedicated speech bubble and expose combo metadata via `data-*` and `aria-label`.

---

## 4. Explicit Exclusions

- No framework migration, no build step, no external CDN fonts/scripts.
- Never duplicate Professional Portfolio HTML inside Explore; keep same-origin iframe + scoped project embeds.
- Never fabricate metrics, employer endorsements, live deployments, or test results.
- Never weaken `/explore/` 3D/2D alignment, high-zoom stability (through 400%), nested-WebGL guard, or floppy Sandbox easter egg.

---

## 5. Acceptance & QA Gates

- **Runtime:** `0` console errors, `0` uncaught exceptions across `/`, `/?entry=1`, `/?embed=project&project=kuro|udm-radar|studyquest`, and `/explore/`.
- **Layout & Responsive:** `0px` horizontal overflow at `1440×900`, `1280×800`, `1024×768`, `390×844`, and `320×667`; `.enh = true` at `1280×800` and `1440×900`; expanded modals fit `1280×800` cleanly.
- **Accessibility:** WCAG 2.2 AA contrast (`≥ 4.5:1` text, `≥ 3:1` UI), visible `:focus-visible`, modal focus trap & restore, `≥ 44px` touch targets, complete `prefers-reduced-motion` parity.
- **Performance:** Zero WebGL initialized on `/` until user clicks `Launch 3D Kuro`; idle animation loops sleep at `0 FPS` when settled/offscreen; images stay compact WebP.

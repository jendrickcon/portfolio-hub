# AGENTS.md — Portfolio Hub Operating Guide

Read `DESIGN.md`, `SPEC.md`, and `README.md` before changing any UI, layout, or copy.

## 1. Repository Reality & Boundaries
- **Stack:** Zero-build static HTML, CSS, and vanilla ES modules (`professional/`, `explore/`, `sandbox/`, `art-gallery/`, `cyberdefender/`, `devpath/`) routed via root `vercel.json`. No bundler, no `package.json`, no external CDNs.
- **Read-only external repos:** Never edit `C:\Users\Jendrick\HACKATHON PROJECT` (Kuro) or unrelated worktrees. Keep canonical `main` clean; implement on scoped feature branches/worktrees.
- **Control Center vs. Implementation:** Control Center chats audit, maintain docs (`AGENTS.md`, `DESIGN.md`, `SPEC.md`, `docs/**`), and draft single-package Master Prompts; runtime edits require an explicit implementation session or the phrase `IMPLEMENT IN THIS CHAT`.

## 2. Mandatory Global Skills by Task
All skills below are already installed globally in `C:\Users\Jendrick\.gemini\config\skills\` and installed plugins — load `SKILL.md` before work; do not reinstall:
- **Structure, layout, redesigns, tokens:** `better-design` + `frontend-design-deslop`.
- **Visual craft & anti-slop polish:** `make-interfaces-feel-better` + `unslop` (or `unslop-anything`).
- **Motion & 2D choreography:** `motion-director` + `site-motion-excellence-director`, audited with `web-motion-auditor`.
- **3D WebGL, spatial cameras, scroll worlds & physical paper/book craft:** `spatial-3d-paper-director` (core hybrid 3D-to-DOM & physical invariants), `build-readable-3d-books`, `3d-paper-material`, `build-threejs-scroll-worlds`, `scroll-3d-scene-tour`, `design-motion-for-shot-transitions`, plus `threejs-fundamentals`, `threejs-materials`, `threejs-lighting`, `threejs-labels`.
- **Accessibility, LCP & pre-launch:** `a11y-debugging`, `debug-optimize-lcp`, `site-launch-checklist`. *(Load `react-best-practices` only if React is ever introduced.)*

## 3. Design & Anti-Slop Contract
- **Single source of tokens:** Take every color, font, radius, spacing, surface, and motion value from `DESIGN.md`. Update `DESIGN.md` in the same change if a new token role is added.
- **Surface polarity:** Dark Ink uses crisp tonal surface steps + 1px hairline borders (never muddy dark drop-shadow halos); Light Drafting Paper uses restrained tactile paper elevation without heavy competing borders.
- **Concentric radii & 4px grid:** Enforce `outerRadius = innerRadius + padding` (min `4px`) and 4px spacing steps across controls, cards, and modals.
- **Strict exclusions:** Never add generic AI-slop — unrequested purple/neon glows, gradient display text, glowing status dots, uppercase tracked eyebrows/badges, redundant helper narration, `!` exclamation UI copy, `transition: all`, ASCII `<=` in UI copy, fake metrics, or outdated OJT-seeking copy.
- **Truthfulness & lean deps:** Keep all project claims verified against source repos; never invent live URLs or add third-party runtime dependencies without approval.

## 4. Workflow & Scope Discipline
- Execute one bounded Work Package (`docs/ROADMAP.md`) at a time with explicit allowed files and exclusions.
- Before editing major layouts, summarize structure changes and affected files in 3–5 bullets.
- Never claim a visual fix works from code review or syntax checks alone.

## 5. Mandatory Verification Gate Before Handoff
1. **Syntax & unit tests:** Run `node --check` on every edited `.js`/`.mjs` file; run `node devpath/tests/validate_graph.mjs` and `node devpath/tests/test_graph_engine.mjs`.
2. **Headless Chromium visual QA (Vercel-emulated server):** Capture and visually inspect screenshots across:
   - Desktop `1280×800` and `1440×900` (Dark Ink + Light Drafting Paper)
   - Mobile `390×844` and `320×667`
   - `prefers-reduced-motion: reduce`
   - **Spatial / 3D / Book transition frame-sequences:** For any 3D-to-DOM handoff, book cover opening, page turn, or paper fold, capture and visually inspect unblurred transition frames (`t-1 / t / t+1` across swap boundaries and `0% / 40% / 100%` mid-motion) — never rely on static end-state screenshots alone.
3. **Hard pass gates:** `0` console errors, `0` uncaught exceptions, `0px` horizontal overflow at every width, `.enh` horizontal runway verified at `1280×800` and `1440×900`, keyboard focus & hit targets (`≥ 44px` touch / `≥ 40px` desktop), and Explore CRT + scoped embeds (`?embed=project&project=...`) intact.
4. **Report:** List exact files changed, command/screenshot evidence, and any open design trade-offs. Do not merge PRs or deploy production manually.

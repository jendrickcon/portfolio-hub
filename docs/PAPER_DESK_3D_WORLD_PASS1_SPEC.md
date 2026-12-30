# Paper Desk 3D World — Pass 1 Specification (Unified 3D Wooden Table, Camera-Only Spatial World & Acts 1–3 at 60+ FPS)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (base HEAD: `b7476b5`, PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (STRICTLY ISOLATED TO `experiments/paper-desk/`):**
  - `experiments/paper-desk/world-scene.js` *(new — unified persistent Three.js r170 walnut-table scene, camera rig, lighting, baked shadows, Print-Kiosk, 3D Newspaper, Act 4 shaking crumpled wads + 3D wooden clipboard landmarks, Act 5 3D airmail envelope landmark, 4-corner projection engine)*
  - `experiments/paper-desk/book-3d.js` *(new — real Three.js 3D hardcover Field Notebook with spine hinge, cover boards, mass-conserving left/right page blocks, and 40-segment arc-length-preserving `turnLeaf` curved page mesh)*
  - `experiments/paper-desk/index.html`
  - `experiments/paper-desk/style.css`
  - `experiments/paper-desk/main.js`
  - `experiments/paper-desk/paper-physics.js`
  - `experiments/paper-desk/desk-data.js`
  - *(Note: `kiosk-scene.js` may be refactored/merged into `world-scene.js` or retained strictly as a kiosk-mesh sub-builder imported by `world-scene.js` — zero unused dead files left behind!)*
- **Hard Exclusions (NEVER TOUCH):** `professional/**`, `explore/**`, `sandbox/**`, `art-gallery/**`, `cyberdefender/**`, `devpath/**`, `vercel.json`, `assets/**`, `README.md`, canonical `C:\Users\Jendrick\PORTFOLIO` (`main`), or `C:\Users\Jendrick\HACKATHON PROJECT`.
- **Zero-Build Stack:** Vendored `/explore/vendor/three.module.min.js` + self-hosted `/assets/fonts/*` + verified `/assets/*` media only. Zero npm deps, zero external CDNs, zero emojis as UI icons.

---

## 0. Mandatory Global Skills to Load First

All skills below are installed globally in `C:\Users\Jendrick\.gemini\config\skills\`:
1. **`build-threejs-scroll-worlds`** (`SKILL.md` + `references/realtime-architecture.md` + `references/quality-and-qa.md`)
2. **`build-readable-3d-books`** (`SKILL.md` + `scripts/turn-leaf.mjs` — adapt the 40-segment arc-length `turnLeaf` math cleanly!)
3. **`3d-paper-material`** (`SKILL.md`)
4. **`scroll-3d-scene-tour`** (`SKILL.md` + `references/camera-choreography.md`)
5. **`threejs-fundamentals`**, **`threejs-materials`**, **`threejs-lighting`**, **`threejs-labels`**
6. **`spatial-3d-paper-director`** (`SKILL.md` + `references/*.md`)

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 1)

- **`world-architect`** → owns `experiments/paper-desk/world-scene.js`, `experiments/paper-desk/book-3d.js`, and `experiments/paper-desk/kiosk-scene.js` (refactored into kiosk-builder helper or removed cleanly if superseded).
- **`surface-engineer`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js`.
- **`qa-verifier`** → read-only Chromium verifier running real `rAF` FPS/p95 timing checks during Act 2 scroll, 0-cut Act 1→2→3 camera checks, 3D book flip & curved leaf-turn visual verification, shaking wads check, 3D Overhead Hub check, mobile `390/320`, and `prefers-reduced-motion`.

---

## 2. Core Architectural Paradigm: ONE Persistent 3D Walnut Wooden Table World

**Every single station sits simultaneously on ONE continuous 3D Warm Dark Walnut Wooden Studio Table inside ONE persistent WebGL `<canvas>`. ONLY the 3D camera moves throughout the space — zero fake scene cuts, zero 3D-to-DOM newspaper swaps, zero cloned miniature Desk Hub!**

### 2.1 Spatial Table Coordinate Map (`Y = 0` = Wooden Table Top Surface, `+Z` = Down-Table, `+X` = Right)
Design a generous, cohesive walnut desk (`width: 11.0`, `depth: 13.5`, beveled wooden table edges with warm dark walnut procedural grain + overhead warm desk-lamp spotlight pool so cream paper pops with rich contrast):

```text
                       (X = 0, Z = -3.8)
              ┌─────────────────────────────────┐
              │  ACT 1: 3D RETRO PRINT-KIOSK    │  (ENUHRI PRESS · MK-IV)
              │  CRT screen + lower print mouth │
              └────────────────┬────────────────┘
                               │  printed newspaper extrudes onto wood
                               ▼
                      (X = 0, Z = -2.4 .. +2.1)
              ┌─────────────────────────────────┐     ╱ ╱ ╱ ╱ ╱
              │  ACT 2: 3D NEWSPAPER SHEET      │    ╱ ACT 3: REAL 3D
              │  "The Daily Enuhri"             │   ╱  HARDCOVER BOOK
              │  - Kuro + Scratch Foil          │  ╱   (+22.5° CW angled
              │  - UDM-RADAR + Scratch Foil     │ ╱    beside bottom-right
              │  - StudyQuest + Scratch Foil    │╱     of StudyQuest!)
              └─────────────────────────────────┘   (X ≈ +2.65, Z ≈ +2.25)
                                                      ╲  [w] [w]
                                                       ╲ [w] [w] ← 4 SHAKING
                       (X ≈ +2.8, Z ≈ +4.35)             3D CRUMPLED WADS
              ┌───────────────────────┬───────────────────┐ (just outside book
              │ ACT 4 LEFT:           │ ACT 4 RIGHT:      │  bottom-right!)
              │ 4 Shaking 3D Crumpled │ 3D Wooden         │
              │ Paper Wads            │ Clipboard         │
              │ (Smaller Builds)      │ (Hub Experiments) │
              └───────────────────────┴───────────────────┘
                                      │
                                      ▼
                       (X ≈ +2.8, Z ≈ +6.15)
              ┌───────────────────────────────────────────┐
              │ ACT 5: 3D STRIPED AIRMAIL ENVELOPE        │
              │ (below Act 4 on the same walnut table;    │
              │  open room to right for unfolded résumé)  │
              └───────────────────────────────────────────┘
```

*(Exact coordinates may be refined slightly during layout so no two meshes clip or collide — including when the 3D Book swings its front cover open `-180°` leftward on the walnut desk! Reserve clean wood clearance left of the Book's open cover, or gently lift/shift the Book slightly right/down onto clean walnut wood as its cover swings open so it never overlaps the Newspaper!)*

### 2.2 Locked 60+ FPS (64+ FPS High-Refresh) Performance Laws (NON-NEGOTIABLE)
Act 2 lagged previously because CSS `filter: drop-shadow(...)` and live `feTurbulence` SVG noise forced full-sheet alpha re-rasterization on every scroll frame. Enforce ALL 6 performance laws strictly:
1. **ZERO expensive CSS filters on large or projected surfaces:** Strictly BAN `filter: drop-shadow(...)`, `backdrop-filter: blur(...)`, and live SVG `feTurbulence` on `.broadsheet`, `.nb-page`, `.physical-book`, `#world-dom-layer`, and every projected interactive surface!
2. **Baked Contact Shadows (Zero Dynamic PCF Shadow Maps):** Keep `renderer.shadowMap.enabled = false` and ground every 3D prop with a lightweight baked soft contact-shadow `PlaneGeometry` decal (`y = 0.002`, pre-baked radial/rounded-box alpha gradient canvas texture) + clean directional/hemisphere + warm desk-lamp light pools.
3. **Pre-Baked Procedural Textures (Generated ONCE at Init):**
   - **Warm Dark Walnut Table Texture (`1024×1024` tiled / `1024×1024` wood grain + subtle roughness map):** Rich horizontal/vertical walnut planks, warm espresso/umber wood grain (`#2A1E17`, `#38281E`, `#1F1611`), subtle satin sheen (`roughness: 0.68`) illuminated by a warm overhead brass-lamp light pool (`#FFF0D4` tint).
   - **Paper & Passport Grain:** Baked ONCE onto tiny static bitmap/canvas textures (never live SVG filter recalculation per frame!).
4. **Capped DPR & Smart Loop Sleep:** `dpr = Math.min(window.devicePixelRatio || 1, 1.5)`; `powerPreference: 'high-performance'`; render smoothly at native display refresh (`60/64/120Hz`) while camera, print, book turn, or shaking wads are moving, and sleep at `0 FPS` when completely idle & off-animation (and pause on `document.hidden`).
5. **Zero Layout Thrashing in `rAF`:** Never read `getBoundingClientRect()` or `offsetWidth` inside `rAF`; pre-cache container dimensions on `resize` and project ONLY the **single active focused station's** interactive DOM plane via GPU-composited `transform: matrix3d(...)` (`will-change: transform; contain: layout style;`).
6. **Verified `rAF` Scroll Budget:** QA must record `requestAnimationFrame` delta times while scrolling smoothly down Act 2 Newspaper and assert zero severe jank (median frame time smoothly near display refresh, zero `filter: drop-shadow` on `.broadsheet`).

---

## 3. Station-by-Station Pass 1 Specification

### 3.1 Station 01 — 3D Retro Print-Kiosk (`ENUHRI PRESS · MK-IV`)
- Carry forward the proven straight-on retro putty/charcoal desktop CRT Print-Kiosk from Iteration 4 (internal paper coil with zero rear penetration, beveled red press button + raycast click, rotating rollers, subtle ABS micro-grain, glowing LED, crisp 4-corner homography CRT overlay with **`JENDRICK CONICONDE`**, **`TAP TO PRINT`**, **`Skip to Desk Hub ↗`**).
- Resting cleanly on the **Warm Dark Walnut Wooden Table** with a soft baked contact shadow + realistic desk props (subtle brass/steel ruler or vintage pen resting quietly beside it on the wood).
- **Print Animation → Seamless Camera Glide Into Act 2 (ZERO CUT!):**
  1. Clicking **`TAP TO PRINT`** (or 3D red button / `Enter` / scrolling down) runs straight-on ignition & gravity-bend-to-flat extrusion right onto the walnut table (`y = 0.012`).
  2. **The extruded 3D Newspaper IS the real Act 2 3D Newspaper mesh!** As the sheet finishes flattening onto the walnut table (extending seamlessly down `+Z`), the **3D camera glides smoothly into aerial view directly over the masthead (`The Daily Enuhri`)** — **ZERO scene swap, ZERO crossfade, ZERO jump cut!**

### 3.2 Station 02 — 3D Scrollable Newspaper (`The Daily Enuhri`) on the Walnut Table
- **Real 3D Paper Mesh on the Wood:** A crisp physical 3D broadsheet mesh (`width ~ 2.45`, `length ~ 4.4`, subtle deckle edges, subtle baked paper grain & contact shadow) lying directly on the walnut table right below the Print-Kiosk!
- **Native Scroll = Smooth 3D Camera Glide Along `+Z`:**
  - Scrolling wheel, trackpad, touch drag, or arrow/PageDown keys drives a smooth damped **Scroll Conductor** (`0.0 → 1.0`) that glides the 3D aerial camera cleanly down the length of the 3D newspaper:
    - `scroll = 0.00`: Top masthead **`The Daily Enuhri`** + lead intro + start of **`01 Kuro`** (still seeing the lower chin/tray edge of the Print-Kiosk just above the top edge of the paper — genuine physical continuity!).
    - `scroll = 0.35`: **`01 Kuro`** + HiDPI interactive **Scratch-Off Foil** (`How It Was Built`, `0px` reflow!).
    - `scroll = 0.68`: **`02 UDM-RADAR`** + HiDPI **Scratch-Off Foil**.
    - `scroll = 1.00`: **`03 StudyQuest`** + HiDPI **Scratch-Off Foil**, stopping cleanly with **~`90px` of warm walnut wood below the paper's bottom edge** — while the **GIANT angled `+22.5°` clockwise real 3D Navy Hardcover Book** sits visibly right there on the walnut table in the bottom-right foreground!
- **Hybrid Projected Live DOM Surface (`A1`):**
  - While the camera is inside Act 2 (`aerial` over the newspaper), a single crisp GPU-projected HTML surface (`matrix3d` locked to the 3D newspaper's 4 world corners — clipped cleanly to viewport, **ZERO `filter: drop-shadow`**, **ZERO `feTurbulence`**!) renders razor-sharp selectable Newsreader/IBM Plex typography, real verified captures (`kuro.webp`, `udm-radar.png`, `studyquest.png`), working GitHub/Live links, and interactive HiDPI coin-scratch foils (`0px` height reflow!).
  - Meanwhile, the 3D newspaper mesh itself carries a matching crisp baked canvas texture so whenever the camera pulls out to the **Overhead 3D Desk Hub** or glances sideways from the Book, the newspaper ALWAYS looks rich and printed right on the walnut wood!

### 3.3 Station 03 — Real Three.js 3D Hardcover Field Notebook (`book-3d.js`)
Build a **100% genuine Three.js 3D hardcover book** resting on the walnut wood beside/below StudyQuest (angled `+22.5°` clockwise so its thick gold-ribbed spine runs top-right → bottom-left, bleeding generously at bottom-right just like the owner's reference — zero horizontal page scrollbar!):
- **True Physical 3D Book Construction (following `build-readable-3d-books/SKILL.md`):**
  - **Real 3D geometry:** Rigid navy linen **Front Cover Board** (pivoted strictly at its left spine hinge!), rigid navy **Back Cover Board**, rounded curved **Spine Barrel** with 4 raised gold ribs & riveted brass corner guards, **Left Page Block** + **Right Page Block** whose 3D Z-thickness dynamically shifts across Spreads 1 / 2 / 3 (`2/12 → 7/7 → 12/2`), and a **40-segment arc-length-preserving flexible Turning Leaf mesh** (`turnLeaf` from `build-readable-3d-books/scripts/turn-leaf.mjs`!) with independent front (`2n`) and back (`2n+1`) printed canvas UVs!
- **Camera-Only Opening Sequence (Act 2 → Act 3 — ZERO Modal, ZERO Duplicate Cover!):**
  1. Visitor clicks the angled 3D navy book on the walnut table (raycast hit on cover OR clean hovering `Open Book →` 3D-projected badge!).
  2. **The ACTUAL 3D book's hinged front hardcover swings open `0° → -180°` smoothly** (gently shifting/aligning cleanly on the walnut surface so the opened left cover clears the newspaper edge cleanly!), **while ONLY the 3D camera smoothly glides, rotates, and descends into aerial view directly centered over the opened 3D book spread!**
  3. **Spread 1 (`Pages 1–2`) appears IMMEDIATELY on that single cover flip:**
     - **Left (Page 1, Inside Front Cover):** Aged, creased **Developer Passport** (guilloché pattern, portrait, 5 weathered **name-only** clickable rubber stamps: `UDM BSIT`, `TESDA NC II`, `AWS PROMPT`, `UMAK ITSO`, `SLAY HACKS`).
     - **Right (Page 2):** Native graph-paper **Journey Diary** (ink rules, NO white SaaS boxes!) where clicking any left Passport stamp slams **`PASSED · SIGNED`** + verified date (`JUN 2023`, `OCT 2026`, `NOV 2026`, `DEC 2026`) or **`PENDING · IN PROGRESS`** + live today's date (`0px` reflow!).
- **Real 3D Curved Page Turns Across All 3 Spreads (`1 ↔ 2 ↔ 3`):**
  - Clicking the peeled bottom-right/left dog-ear curl OR the **leaf-bound top index tabs** (`Passport & Diary`, `UI & Front-End`, `QA & Systems` — physically riding with their leaves RIGHT→LEFT!):
    - Temporarily hides the active projected HTML spread cleanly (zero floating text during the curl!),
    - Bends the **real 40-segment Three.js `turnLeaf` mesh (`0 → 1` over `~650ms`)** with crisp baked canvas textures of the outgoing right page (front) and incoming left page (back) so you literally see the curved paper arch & shadow sweep across the spine while left/right 3D page-block thickness transfers!
    - The moment the 3D leaf lands flat (`t = 1`), locks the crisp live projected HTML spread cleanly onto **Spread 2** (`Page 3: 01 · UI Systems` covering Left Passport + `Page 4: 02 · Front-End & 3D`) or **Spread 3** (`Page 5: 03 · QA & Verification` + `Page 6: 04 · Systems & AI`)!
- **Look Outside the Opened Book's Bottom-Right Corner on the Same Walnut Table:**
  - Framing the open 3D book slightly comfortably inside the viewport lets the **4 scattered 3D crumpled paper wads** resting just outside the bottom-right corner of the book remain **visibly peeking on the walnut wood**, doing a subtle periodic **gentle quiver/shake** (`~1.5–2°` little wiggle every ~2.5s when idle, paused on reduced-motion) inviting you to click them!

### 3.4 Stations 04 & 05 — Real 3D Table Landmarks & Smooth Camera Flights (Wired in Pass 1, Deep 3D Physics in Pass 2!)
Place the **actual 3D meshes** for Acts 4 & 5 directly on the walnut table right now so the world is 100% continuous from day one:
- **Station 04 (Bottom-Right Outside Book → Act 4 Table Area):**
  - **Left Side:** **4 real 3D crumpled/faceted paper wad meshes** (`IcosahedronGeometry` displaced into 4 unique organic paper-ball silhouettes with cream matte paper shading + subtle baked shadows on the wood), gently shaking/quivering subtly to invite clicks!
  - **Right Side:** **Real 3D Wooden Clipboard** (warm walnut/maple backboard, brushed steel spring clip clasp at top, stack of crisp white Hub Experiment sheets resting on it!).
  - Clicking the shaking wads from Act 3 (or clicking Station 04 from Desk Hub) **smoothly flies the 3D camera directly overhead to the Act 4 Table Area** (Left: 4 crumpled wads; Right: Wooden Clipboard). In Pass 1, mount clean interactive projected/docked inspection controls for the 4 smaller builds (`Audiary`, `Mini PCS`, `LAYA`, `Waffle's Nine Lives`) and 5 Hub Experiments (`Sandbox`, `Cyber Defender`, `DevPath`, `Art Gallery`, `Explore CRT`) — **Pass 2 will upgrade Act 4 to full 3D raycast collision pushing/bumping wads & interactive clipboard page flipping!**
- **Station 05 (Directly Below Act 4 on the Walnut Table):**
  - **Real 3D Striped Airmail Envelope mesh** (classic red/blue border stripe texture, hinged triangular flap, resting directly below Act 4 so its upper edge peeks invitingly at the bottom of Act 4!).
  - Clicking the Airmail Envelope smoothly **flies the 3D camera straight down to Act 5** (in Pass 1, opens the clean interactive Email/Copy postmark + Résumé preview/PDF card cleanly projected over the wood — **Pass 2 will upgrade Act 5 to the full 3D hinged envelope + 3D horizontal/vertical quarter-fold big pannable Résumé!**).

### 3.5 Real 3D Overhead Desk Hub (Camera Pull-Back Over the Actual Table!)
- **Delete the fake cloned HTML Desk Hub bento boxes completely!**
- Pulling the ceiling-anchored top kraft **Pull-Ribbon** (`≥ 52px`), clicking it, or pressing **`Esc` / `M`** literally **flies the ONE 3D camera straight UP & OUT (`y ≈ 7.8–8.8`, pitched down onto the whole walnut table)**!
- From Overhead Desk Hub view, you see the **actual live 3D Print-Kiosk, 3D Newspaper, 3D Field Notebook (open or closed in its real state!), 4 gently shaking 3D Crumpled Wads, 3D Wooden Clipboard, and 3D Airmail Envelope** all resting together on the same warm walnut table!
- Lightweight 3D-to-2D projected **masking-tape station tags** float cleanly beside each real 3D prop (`01 Print Kiosk`, `02 Newspaper · X/3 scratched`, `03 Field Notebook · X/5 verified`, `04 Drafts & Clipboard`, `05 Airmail & Résumé`). Clicking **either the 3D prop itself (raycast) OR its masking-tape tag** smoothly glides the camera straight down to that station!
- Keep quiet top-right mini step dots (`01–05`) + clean links back to `/` (Classic Portfolio) and `/explore/` (CRT Hub).

### 3.6 Responsive Mobile (`390×844` / `320×667`) & `prefers-reduced-motion: reduce`
- Under `prefers-reduced-motion: reduce` or if WebGL fails/loses context: provide a clean, instant 2D walnut-surface static/accessible fallback covering all 5 stations (`0` console errors, `0px` horizontal overflow).
- On Mobile (`390×844` & `320×667`): adjust camera FOV/height cleanly per station (`book-3d` enlarges active single page cleanly on narrow screens per `build-readable-3d-books`!), ensure `>= 44px` touch targets, `0px` horizontal overflow, and readable Passport `<dd>` (`> 120px` wide).

---

## 4. Mandatory Pass 1 Verification Gate (Headless Chromium)

Before committing, run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath` validation (`283/283`) + engine tests (`24/24`), and execute a headless Chromium QA suite verifying:
1. **Unified 3D World & Zero Cut Proof (`1440×900` & `1280×800`):**
   - Assert **1 single WebGL canvas** renders the warm dark walnut table containing ALL 5 physical 3D landmarks simultaneously (Print-Kiosk, Newspaper, Angled 3D Book, 4 Shaking Crumpled Wads + 3D Clipboard, 3D Airmail Envelope).
   - Click `TAP TO PRINT`: verify printer extrudes the 3D newspaper straight-on onto the walnut table (`minPaperZ >= -0.30`), camera glides smoothly into aerial view over the **same** 3D newspaper (NO `#act-kiosk` → `#act-newspaper` DOM swap!), and scrolling moves `camera.position.z` smoothly down to StudyQuest while revealing the giant angled 3D book bottom-right!
2. **60+ FPS Scroll Performance Proof:**
   - Assert **`0`** elements on the active Act 2 newspaper/book layers use CSS `filter: drop-shadow(...)`, `backdrop-filter: blur(...)`, or live SVG `feTurbulence`!
   - Measure `requestAnimationFrame` deltas while smoothly scrolling Act 2 (`0.0 → 1.0`): report median & p95 frame time (and confirm `renderer.shadowMap.enabled === false` with baked shadows + `rafActive === false` when idle!).
3. **Real 3D Book Opening & Curved `turnLeaf` Proof:**
   - Click the angled 3D book on the walnut table: capture opening frames at **`0%`**, **`40%`**, and **`100%`** — assert the real 3D front cover swings open ONCE (`0° → -180°`) while ONLY the camera glides overhead straight onto **Spread 1 (Aged Passport + Journey Diary)** (ZERO duplicate cover, ZERO blank modal!).
   - Stamp `UDM BSIT` (`PENDING` + today's date) & `SLAY HACKS` (`PASSED` + signature + `DEC 2026`); flip Spread `1 → 2 → 3` capturing mid-turn curved `turnLeaf` mesh (`t ≈ 0.5`) — assert real 3D curved leaf bends across spine, left/right 3D page-block thickness shifts, tabs move RIGHT→LEFT, and **`0px` layout reflow**!
4. **Shaking Crumpled Wads, Act 4/5 Camera Flights & Real 3D Overhead Hub Proof:**
   - On Act 3 Spread 1, assert the 4 3D crumpled paper wads are visibly seated outside the book's bottom-right on the walnut wood and show active subtle shake rotation delta over `2s` (and `0` shake under `prefers-reduced-motion`).
   - Click the shaking wads → camera smoothly flies to Act 4 (4 wads left + 3D Clipboard right); click Airmail Envelope below → camera smoothly flies to Act 5!
   - Pull top ceiling-anchored Pull-Ribbon (`>= 52px`) or press `Esc` → **same 3D camera** flies up to real Overhead Desk Hub showing all 5 real 3D props on the walnut table; clicking any prop flies smoothly straight back down!
5. **Responsive, Accessibility & Zero-Regression Matrix:**
   - Test `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, and `prefers-reduced-motion: reduce`: **`0` console errors**, **`0` uncaught exceptions**, **`0` HTTP >= 400**, **`0px` horizontal overflow**, `/?entry=0` and `/explore/` smoke-load clean.
6. **Visual Screenshot Inspection Required:** Visually inspect PNGs of:
   - `01-walnut-kiosk-idle-1440.png` (Act 1 Kiosk on warm walnut desk)
   - `02-walnut-newspaper-scroll-top-1440.png` & `03-walnut-newspaper-bottom-3dbook-1440.png` (3D newspaper + giant angled 3D book bottom-right)
   - `04-3dbook-open-40pct-1440.png` & `05-3dbook-spread1-passport-shaking-wads-1440.png` (3D book mid-open + Spread 1 showing aged Passport, stamped Diary, and shaking crumpled wads peeking outside bottom-right!)
   - `06-3dbook-leaf-curl-midturn-1440.png` & `07-3dbook-spread2-toolkits-1440.png` (real 40-segment curved `turnLeaf` mid-bend + Spread 2!)
   - `08-act4-wads-and-clipboard-1440.png` (Act 4 camera over 4 crumpled wads left + 3D Wooden Clipboard right + Airmail peeking below!)
   - `09-real-3d-desk-hub-overhead-1440.png` (Real 3D camera pulled high over the whole warm walnut table!)
   - `10-mobile-390-and-320.png`

---

## 5. Commit, Push & Handoff Format
- Keep scratch QA scripts/PNGs strictly outside the repo worktree.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): unify world on 3D walnut table with camera-only scroll, real 3D book leaf turns, and 60fps budget`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA & Act 2 `rAF` frame-time proof, visual inspection notes across all 10 captures, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain completely untouched.

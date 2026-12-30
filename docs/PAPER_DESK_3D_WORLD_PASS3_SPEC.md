# Paper Desk 3D World — Pass 3 Specification (100% Zero-Pop 3D Canvas Textures, Big Empty 3D Clipboard w/ 4 Stackable Taped Papers, Closed 5-Act Rectangular Desk Loop, Cozy Late-Night Manila Indie Dev Room & 3D CRT/Chair Props)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (verify clean base HEAD `3fcfafa` + this spec commit; PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (STRICTLY ISOLATED TO `experiments/paper-desk/`):**
  - `experiments/paper-desk/room-3d.js` *(new — cozy late-night Manila indie dev room, rectangular walnut desk + legs, framed wall posters, pegboard, wall shelf, articulated amber desk lamp, 3D CRT PC + mechanical keyboard + 3D studio chair, reserved left `PLAYGROUND` mat/prop zone)*
  - `experiments/paper-desk/world-scene.js` *(closed 5-act spatial loop, 3D UV raycasting + live 3D Newspaper scratch-off foil, camera-only up-vector alignment, widescreen Overhead Hub framing full rectangular desk + chair, Act 5 view showing Printer, loop-back to Act 1)*
  - `experiments/paper-desk/book-3d.js` *(100% 3D texture-native Book spreads rendered directly at `1024×1440` per page with real portrait & live ink-stamp redraws + 3 physical 3D colored cardstock bookmark tabs — ZERO visual DOM overlay!)*
  - `experiments/paper-desk/kiosk-scene.js` *(3D Print Kiosk rotated to face `-X` along desk + crisp recessed 3D CRT canvas texture & UV click raycast)*
  - `experiments/paper-desk/act4-3d.js` *(4 shaking/colliding 3D wads with pre-printed unfolding 3D creased sheets + BIG empty 3D wooden clipboard with 4 separate draggable, peel-lifting, 3D Z-stackable taped experiment papers!)*
  - `experiments/paper-desk/act5-3d.js` *(100% 3D texture-native striped hinged Airmail envelope stationery with live `MANILA · COPIED ✓` ink postmark redraw + true 4-quadrant 3D quarter-fold big Résumé — ZERO visual DOM overlay!)*
  - `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, `experiments/paper-desk/desk-data.js` *(invisible `opacity: 0` accessible `<button>`/`<a>` hit-targets with `:focus-visible` outlines only, 2D reduced-motion/no-WebGL fallback gated strictly on `!webglActive`, continuous scroll-detent rail across the closed loop, `Tidy Board` button)*
- **Hard Exclusions (NEVER TOUCH):** `professional/**`, `explore/**`, `sandbox/**`, `art-gallery/**`, `cyberdefender/**`, `devpath/**`, `vercel.json`, `assets/**`, `README.md`, canonical `C:\Users\Jendrick\PORTFOLIO` (`main`), or `C:\Users\Jendrick\HACKATHON PROJECT`.
- **Performance Invariant (60+ FPS Locked):** `renderer.shadowMap.enabled = false` (baked contact/radial shadows + baked amber lamp pool + baked CRT phosphor bounce decal ONLY), `dpr <= 1.5`, **ZERO** CSS `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence`, `0 FPS` idle sleep when settled, and ~`16.7ms` Act 2 scroll `rAF`!

---

## 0. Mandatory Skills to Load Before Editing

Read from `C:\Users\Jendrick\.gemini\config\skills\`:
1. `build-threejs-scroll-worlds` (`SKILL.md` + `references/realtime-architecture.md`)
2. `build-readable-3d-books` (`SKILL.md` + `scripts/turn-leaf.mjs`)
3. `3d-paper-material` (`SKILL.md`)
4. `threejs-labels`, `threejs-materials`, `threejs-lighting`, `threejs-fundamentals`
5. `spatial-3d-paper-director` (`SKILL.md` + `references/*.md`)

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 3)

- **`room-and-world-architect`** → owns `experiments/paper-desk/room-3d.js`, `experiments/paper-desk/world-scene.js`, and `experiments/paper-desk/kiosk-scene.js` *(cozy late-night Manila indie dev room + rectangular walnut table + 3D CRT/Keyboard/Chair + reserved left Playground zone; exact closed 5-act spatial loop coordinates; 100% 3D texture-native Newspaper with live 3D UV scratch-off foil; Act 1 perspective view showing CRT side profile & decorated wall; Act 5 view showing Printer; widescreen Overhead Desk Hub framing full desk + chair; 3D UV raycast router + invisible hit-rect projection)*.
- **`book-and-props-3d`** → owns `experiments/paper-desk/book-3d.js`, `experiments/paper-desk/act4-3d.js`, and `experiments/paper-desk/act5-3d.js` *(100% 3D texture-native Book spreads with live ink-stamp canvas redraws + 3 physical 3D cardstock bookmark tabs; Act 4 pre-printed unfolding 3D crumpled sheets + BIG empty 3D wooden clipboard with 4 separate draggable/peel-lifting/3D Z-stackable taped papers; Act 5 100% 3D texture-native open envelope stationery with live `MANILA · COPIED ✓` ink postmark redraw + big 3D quarter-fold Résumé)*.
- **`surface-and-a11y-engineer`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js` *(remove ALL visible DOM paper/card/book/clipboard/letter overlays over WebGL; wire clean invisible `opacity: 0` accessible `<button>`/`<a>` hit-targets + `:focus-visible` rings; adapt continuous scroll-detent rail across the closed loop including optional loop-back to Printer; wire `Tidy Board` button & CRT Easter Egg `"Open CRT Hub ↗"` action; keep 2D/reduced-motion/mobile fallback strictly gated behind `!webglActive`)*.
- **`qa-verifier`** → read-only Chromium frame-sequence, 3D geometry, stacking, loop-visibility, & performance verifier asserting every gate in Section 6.

---

## 2. CRITICAL ARCHITECTURAL UPGRADE — 100% ZERO-POP 3D TEXTURE-NATIVE PROPS (NO VISUAL DOM SLABS OVER 3D!)

### Root Cause Confirmed in Owner Video (`3fcfafa`)
Even with smoothstep arrival crossfades, Pass 2 still rendered simplified/blank placeholder textures on the 3D Book, 3D Clipboard, and 3D Unfolded Wad while moving, and then popped separate HTML DOM layouts on top (`00:05.3`, `00:06.0`, `00:10.0`, `00:12.0`) — causing color shifts, double-text ghosting during leaf turns, tabs appearing out of thin air, and blank sheets popping into HTML cards!

### Pass 3 Mandate: Every Physical Desk Object Paints Its Own Final High-Res 3D Texture
**DELETE / DISABLE all visible HTML overlay slabs over WebGL** (`#projected-newspaper-plane`, `#projected-book-plane`, `#projected-wad-unfolded`, `#projected-clipboard-sheet`, `#projected-mail-letter` must NEVER paint visible paper, cards, text, screenshots, or tabs over the 3D WebGL scene when `webglActive === true`!).
Wait for `document.fonts.ready` (plus async `<img>` asset decode) and render every station's final crisp UI **directly onto real 3D Three.js `CanvasTexture`s** (`SRGBColorSpace`, `anisotropy = renderer.capabilities.getMaxAnisotropy()`, `LinearMipmapLinearFilter`):

1. **Act 1 — 3D Print Kiosk Screen (`kiosk-scene.js`):**
   - Crisp `1024×700` recessed CRT canvas texture (`ENUHRI PRESS · ISSUE 04`, `JENDRICK CONICONDE`, `UI · Front-end · QA · Systems · Manila`, `TAP TO PRINT` amber button, `Skip to Desk Hub` button) directly on the 3D curved CRT glass mesh! Hovering either button highlights cleanly on the 3D screen texture; clicking triggers directly via UV raycast (zero DOM box popping over the screen!).
2. **Act 2 — 3D Broadsheet Newspaper (`The Daily Enuhri`) w/ Live 3D UV Scratch-Off Foil (`world-scene.js`):**
   - Render the complete high-resolution broadsheet directly onto **2 seamlessly stitched `1536×1920` 3D `CanvasTexture`s** (top half + bottom half = `1536×3840`, ~2.1× supersampled crispness at 1440p — safe on every GPU!).
   - Include real verified captures (`/assets/projects/kuro.webp`, `/assets/projects/udm-radar.png`, `/assets/projects/studyquest.png`), crisp typography, `View repository` / `Launch Live App` / `Quick reveal` pill buttons, AND the 3 `"How It Was Built"` 3-column insight panels covered by **3 real metallic halftone scratch-off foil canvases composited directly onto the 3D Newspaper canvas texture**!
   - **Live 3D UV Scratching:** Dragging the pointer over any scratch-off foil region raycasts exact `(u, v)` coordinates onto the 3D Newspaper mesh, erases metallic foil (`destination-out` + subtle stippled coin grain) directly on that box's foil mask, updates the 3D Newspaper texture in real time (`tex.needsUpdate = true`), and auto-reveals the full `"How It Was Built"` panel at `>= 48%` scratched (or instantly on clicking `Quick reveal`)!
   - **Real Persistence:** Because scratches live physically on the 3D Newspaper texture, **your actual scratch marks remain visible** underneath the opened 3D Book cover in Act 3 and in the Overhead Desk Hub!
3. **Act 3 — Stationary Giant `+22.5°` 3D Field Notebook (`book-3d.js`):**
   - **3 Real Physical 3D Colored Cardstock Bookmark Tabs** (`Passport & Diary` crimson `#9e2c26`, `UI & Front-End` cobalt `#1f4b8f`, `QA & Systems` forest green `#235f43`) attached physically as 3D rounded cardstock meshes protruding cleanly from the top edge of the book! They exist permanently in 3D space (visible during cover open, leaf turns, and Overhead Desk Hub — NEVER popping in out of thin air!) and switch spreads directly via 3D raycast!
   - **All 3 Spreads Rendered Directly at `1024×1440` Per Page (`2048×1440` Spread) on Both the Static Book Pages AND the 40-Segment `turnLeaf` Curling Mesh:**
     - **Spread 1 Left:** Authentic aged warm-tan **Developer Passport** card (`#EFE4C8` with stitched border, subtle crease lines, `REPUBLIC OF THE WEB · MANILA`, `ENU-04`), real portrait photo `/assets/profile/jendrick-profile-4x5.webp`, profile table (`Jendrick A. Coniconde`, `UI · Front-end · QA · Systems`, `Universidad de Manila · BSIT`, `Completing 486-hr OJT`), **5 distinct name-only Passport seals** (`UDM BSIT`, `TESDA NC II`, `AWS PROMPT`, `UMAK ITSO`, `SLAY HACKS` in circle/rect/oval/octagon ink), and MRZ footer!
     - **Spread 1 Right:** Crisp gridded **Journey Diary** (`X / 5 verified`) with all 5 milestone cards, active selection frame, and live slammed **`PASSED`** (green, with date) / **`PENDING · IN PROGRESS`** (amber, today's date) ink stamps, plus subtle folded bottom-right corner curl cue (`Toolkits 01–02`).
     - **Spreads 2 & 3:** Full crisp gridded **Toolkits 01–04** (`01. UI Systems & Layout Craft`, `02. Front-End & 3D Web Engineering`, `03. QA, Testing & Reliability`, `04. Systems Integration & Deployment`) with project evidence tags and bottom page-turn corner cues!
   - **Live 3D Stamp Interaction:** Clicking any Passport seal or Diary row raycasts the 3D page UV, marks that milestone verified/selected, and **redraws the 3D page canvas texture immediately (`< 4ms`, `tex.needsUpdate = true`)** — ZERO DOM pop-in, ZERO double-text ghosting, ZERO visual mismatch when a leaf curls!
4. **Act 4 — Pre-Printed Unfolding 3D Crumpled Paper Sheet (`act4-3d.js`):**
   - Paint the clicked draft's full crisp `1024×1240` `CanvasTexture` (`Audiary` w/ `/assets/evidence/supporting/audiary-explore.webp`, `Mini PCS`, `LAYA`, `Waffle's Nine Lives`, description, notes, `View repository` & `Refold` pill buttons) onto the creased 3D paper sheet mesh **BEFORE `unfoldProgress` starts (`0 → 1`)**! As the 3D mesh unfolds from the wad (`0 → 1`), the real printed ink and screenshot unfold organically with its 3D crease lighting — ZERO blank-sheet-then-DOM-pop!
5. **Act 5 — 100% 3D Envelope Stationery & Quarter-Fold Résumé (`act5-3d.js`):**
   - Paint the open envelope's complete crisp stationery card (`OPEN LETTER · CONTACT`, `Jendrick A. Coniconde`, `UI · Front-end · QA · Systems · Manila`, `conicondejendrick@gmail.com`, `Copy email` dark pill button, and 4 perforated postage stamps: `GH GitHub`, `IN LinkedIn`, `01 Classic /`, `CRT Explore`) **directly onto the 3D `1024×686` envelope front texture**!
   - Clicking `Copy email` copies to clipboard and immediately redraws the 3D envelope texture with the physical crimson/cobalt **`MANILA · COPIED ✓`** cancellation postmark stamped cleanly onto the letter!
   - Keep the **4-quadrant 3D Quarter-Fold Résumé** 100% pure 3D (`2048px` crisp `/assets/resume/Jendrick_Coniconde_Resume-preview.webp`, zero HTML `<img>` overlay, zero PNG ghost-drag!).
6. **Invisible Accessible Hit-Target Layer (`index.html`, `style.css`, `main.js`):**
   - For every interactive button/link/stamp/tab on the currently active station, project lightweight **visually invisible (`opacity: 0; background: transparent; color: transparent; border: 0;`)** `<button>` / `<a href>` hit-rects synced over their exact 3D button coordinates, showing a crisp focus outline **ONLY on `:focus-visible`** (keyboard Tab)!
   - Also keep native 3D UV raycasting working cleanly for mouse hover (`cursor: pointer` / `grab` / `grabbing`) and clicks so mouse, touch, keyboard, and screen readers all work seamlessly without putting a single visible DOM rectangle over the 3D scene!
   - Keep the 2D semantic fallback strictly hidden while `webglActive === true` (`display: none`), activating ONLY if WebGL fails or `2D` fallback mode is triggered!

---

## 3. ACT 4 UPGRADE — BIG EMPTY 3D WOODEN CLIPBOARD + 4 SEPARATE DRAGGABLE & 3D-STACKABLE TAPED PAPERS (`act4-3d.js`)

1. **Bigger Empty 3D Wooden Clipboard:**
   - Enlarge the beveled warm maple/walnut wooden clipboard backing to **`BOARD_W = 2.45`, `BOARD_H = 3.15`, `BOARD_DEPTH = 0.055`** with rounded corners, realistic warm wood grain, soft baked drop shadow on the dark walnut desk, and a detailed **uncovered 3D brushed-steel spring clamp** at the top center!
   - **CRITICAL:** The wooden clipboard surface beneath the steel clip is **EMPTY bare wood** — **REMOVE the pre-printed white paper stack & `Interactive Clippings` HTML sheet!**
2. **4 Separate Re-Stickable, Physically 3D-Stackable Taped Experiment Papers:**
   - Build **4 distinct 3D cardstock paper meshes** (`PAPER_W = 1.04`, `PAPER_H = 1.26`, subtle organic `±3°` initial rotation) pinned onto the empty wooden clipboard for the 4 Hub Experiments from `desk-data.js`:
     1. **`01 Sandbox`** (`/assets/projects/sandbox-workstation.webp`, `/sandbox/`, GitHub)
     2. **`02 Cyber Defender`** (`/assets/evidence/supporting/cyberdefender.png`, `/cyberdefender/`, GitHub)
     3. **`03 DevPath`** (`/assets/evidence/supporting/devpath.webp`, `/devpath/`, GitHub)
     4. **`04 Enuhri Art Gallery`** (`/assets/evidence/supporting/art-gallery-exhibition.webp`, `/art-gallery/`, GitHub)
     *(Note: `Explore CRT` now lives as its own physical 3D CRT PC right on the right side of the desk!)*
   - Each paper mesh features:
     - Its own crisp **`768×960` 3D `CanvasTexture`** (warm cotton card stock, subtle top tape shadow, real verified screenshot thumbnail, index tag, bold title, honest 2-line summary, and distinct **`Open ↗`** + **`GitHub`** button pills!).
     - **2 real 3D semi-translucent masking-tape corner strips** (`#e5d6b2`, `opacity: 0.86`, matte paper roughness) tilted naturally across its top-left and top-right corners!
     - Its own **soft baked rectangular drop-shadow decal mesh** sitting immediately underneath it (`shadowOffsetY = -0.005`) so when one paper overlaps another paper, it casts a realistic soft paper shadow directly onto the paper below it!
   - **Tactile 3D Drag, Peel-Lift & Real Physical Z-Stacking:**
     - Initial home arrangement: neat relaxed 2×2 spread across the empty wooden board below the metal clip (zero overlap at start, all 4 clearly readable!).
     - **Pointer Down:** Raycast all 4 taped papers sorted by descending `stackRank` (topmost wins!).
     - **Drag (`>= 7px`):** Immediately promotes that paper to top (`stackRank = 3`, shifting others down cleanly `0..2`), **lifts the 3D paper upward (`+0.095 Y`)**, softens & offsets its drop-shadow decal underneath, applies gentle velocity-coupled 3D tilt (`rotation.x / rotation.z`), and lets the visitor drag it anywhere across the big empty wooden clipboard (clamped neatly inside board bounds + subtle `0.22` artistic overhang)!
     - **Drop (Pointer Up):** Smoothly settles the paper down to **`BOARD_TOP_Y + 0.010 + stackRank * 0.016`** (real stepped physical 3D elevation — zero Z-fighting!) and slightly flattens its tape/shadow as it re-sticks on top of any papers underneath!
     - **Click (`< 7px`):** Clicking the `Open ↗` UV button region navigates to the experiment (`href`); clicking the `GitHub` UV button region opens `repoUrl` in a new tab; clicking anywhere else on a buried paper simply brings it cleanly to the top of the 3D stack (`+0.04` micro-hop & re-stack)!
     - Add a quiet **`Tidy Board`** button in the Act 4 micro-hint bar that smoothly glides all 4 taped papers back to their clean 2×2 home positions.

---

## 4. COZY LATE-NIGHT MANILA INDIE DEV ROOM + RECTANGULAR WALNUT DESK + EXACT CLOSED 5-ACT LOOP (`room-3d.js`, `world-scene.js`)

Build the complete studio room and exact spatial layout matching all 4 owner sketches with **ZERO bounding-box collisions**:

### 4.1 Cozy Late-Night Manila Indie Dev Room (`room-3d.js`)
- **Rectangular Warm Dark Walnut Desk (`Y = 0`, surface `TABLE_Y = 0.012`):**
  - Exact finite rectangular slab: **`DESK_W = 24.0`** (`X: -12.0 .. +12.0`), **`DESK_D = 11.4`** (`Z: -5.7 .. +5.7`), **`DESK_THICKNESS = 0.36`**, beveled walnut rim, and **4 tapered dark-steel/walnut legs** descending to a warm dark-stained hardwood studio floor at **`Y = -3.2`**.
- **Late-Night Manila Indie Dev Walls & Decor:**
  - Deep muted charcoal-slate plaster walls (`#161920`–`#1E222C` with subtle procedural plaster grain canvas texture, warm dark baseboard trim):
    - **Back wall (`Z = -6.4`)** & **Right side wall (`X = +13.0`, directly behind the CRT PC in Act 1's `+X` eye-level perspective!)**:
    - **3 Real 3D Wood-Framed Art & Typography Posters** on the right wall (`X = +12.88`, facing `-X` so they frame cleanly behind the Printer & CRT in Act 1!) + 2 subtle framed prints on the back wall (`Z = -6.28`) — procedural editorial canvas art (Manila architectural linework, warm retro geometric print, minimal typography poster — zero external downloads!).
    - **Dark Perforated Metal Pegboard** mounted beside the right-wall frames with miniature 3D studio accessories (minimalist headphones hook, coiled cable silhouette, tiny sticky-note accent).
    - **Floating Dark Walnut Wall Shelf** holding miniature books, a small ceramic coffee mug, and a low-poly trailing potted studio plant.
    - **Articulated Brass / Matte-Black Studio Desk Lamp** clamped near `(X = +4.6, Z = -4.6)` casting a warm amber practical pool (`#FFB86B` soft PointLight + subtle baked warm wood-sheen glow decal across the desk workspace).
- **Right Zone (`X: +5.2 .. +11.4`) — 3D Retro CRT PC + Mechanical Keyboard + 3D Studio Chair:**
  - **3D Retro CRT PC Monitor (`X = +7.90, Z = -2.20`, facing `+Z` toward Chair!):**
    - Chunky retro off-white/beige CRT workstation monitor (`width ~ 2.9` along `X`, `depth ~ 2.5` along `Z`, `height ~ 2.55`): curved dark phosphor screen facing `+Z` displaying a subtle dim emerald/amber `ENUHRI CRT · EXPLORE` standby terminal canvas texture, beveled bezel, tiny amber power LED, and distinctive narrower **rear cathode-ray tube housing facing `-Z`**!
    - **Why this orientation is magic:** In **Act 1** (camera looking `+X` straight at the Printer at `Z = -2.20`), the CRT sits **directly behind the Printer at the exact same `Z = -2.20`**, seen in unmistakable **side profile** (rear CRT tube on the left `-Z`, monitor housing in the middle, curved glass screen bulging right `+Z`) against the decorated right wall (`Frames & Pegboard`)!
    - Soft baked **emerald phosphor glow spill decal** on the dark walnut wood & keyboard right in front of the CRT screen!
    - Clicking the 3D CRT PC in the Overhead Hub (or room) opens a clean toast/action `"Explore CRT Workstation ↗"` launching `/explore/` (reserving the in-room interactive CRT screen cleanly for Pass 4!).
  - **3D Mechanical Keyboard (`X = +7.90, Z = +1.35`, facing `+Z`):** Sculpted retro keycap rows + subtle coiled cable running toward the CRT.
  - **3D Studio Chair (`X = +7.90, Z = +7.20`, `Y = -3.2 .. +0.85`):** Round cushioned dark charcoal/leather seat + curved backrest + 5-star caster base tucked naturally in front of the CRT side of the desk (visible in the widescreen Overhead Desk Hub!).
- **Left Zone (`X: -11.4 .. -4.8`) — Reserved Clean `PLAYGROUND` Area (For Pass 4):**
  - Recessed matte charcoal-slate drafting mat (`5.0 × 7.6`, `Y = TABLE_Y + 0.002`) with a subtle etched corner legend (`PLAYGROUND · PASS 4`), small wooden pencil & brass drafting ruler resting along one edge — clean, inviting, and ready for Pass 4 interactive toys!

### 4.2 Exact Closed 5-Act Spatial Loop in the Center Zone (`world-scene.js`)
For **Acts 2–5** aerial camera views, set **`camera.up = (+1, 0, 0)`** (so Screen UP = `+X`, Screen DOWN = `-X`, Screen RIGHT = `+Z`, Screen LEFT = `-Z`!). For **Overhead Desk Hub**, smoothly ease `camera.up` to **`(0, 0, -1)`** so the wide `24 × 11.4` rectangular table + `PLAYGROUND` (left) + `5-Act Loop` (center) + `CRT + Keyboard + Chair` (right) fills the `16:9` viewport!

Verify these exact collision-free world coordinates:
1. **Station 01 — 3D Print Kiosk (`Printer`):**
   - Anchor: `(X = +3.35, Z = -2.20)`, rotated `rotation.y = -Math.PI / 2` so its front screen & paper slot face **`-X`**.
   - **Act 1 Front Perspective Camera:** Positioned around `(X = +0.15, Y = 1.52, Z = -2.20)` looking `+X` at `(X = +3.35, Y = 1.02, Z = -2.20)` (`camera.up = (0, 1, 0)`): frames the Print Kiosk front-and-center with the **3D CRT side profile** clearly visible behind it and the **decorated Manila indie dev wall (wood frames, pegboard, shelf, warm glow)** in the background!
2. **Station 02 — 3D Broadsheet Newspaper (`The Daily Enuhri`):**
   - Extrudes straight out of the Printer's `-X` mouth along `-X`, centered at `Z = -2.20`, spanning `X = +2.45` (top masthead) down to `X = -3.35` (bottom of StudyQuest), width `2.50` (`Z = -3.45 .. -0.95`).
   - Scrolling down glides the aerial camera (`camera.up = (+1, 0, 0)`) smoothly from `X = +1.30` down to `X = -2.20` (`~16.7ms` 60+ FPS).
3. **Station 03 — Stationary Giant `+22.5°` CW 3D Field Notebook (`B`):**
   - **100% Permanently Stationary** at **down-right** of the Newspaper bottom: spine hinge anchored at `(X = -2.55, Z = -0.35)`, `y = TABLE_Y + 0.018`, rotated `+22.5°` CW relative to the Newspaper frame (`rotation.y = (-Math.PI / 2) - (22.5 * Math.PI) / 180`).
   - Closed cover (`1.98 × 2.68`) peeks dramatically in the bottom-right foreground of Act 2 bottom scroll without blocking StudyQuest's scratch foil.
   - Opening (`0° → -180°`) swings ONLY `frontCoverPivot` (naturally overlapping the bottom-right corner of the Newspaper at `Z ∈ [-2.25, -0.95]`!), while ONLY the camera glides & tilts `camera.up` by `+22.5°` so Spreads 1–3 read 100% horizontally straight on screen!
4. **Station 04 — Up-Right From Book: 4 Shaking/Colliding 3D Wads + BIG Empty 3D Wooden Clipboard w/ 4 Stackable Taped Papers:**
   - **4 Shaking/Colliding 3D Crumpled Wads:** Centered at `(X = -1.65, Z = +2.15)` (playfully peeking outside the opened book's right edge in Act 3, zero clipping with open book!).
   - **BIG Empty 3D Wooden Clipboard (`2.45 × 3.15`):** Centered at `(X = -1.45, Z = +4.20)` (angled subtly `-5°` in XZ plane), holding the 4 draggable/3D-stackable taped experiment papers!
   - When Act 4 is framed, the **3D Striped Airmail Envelope** visibly peeks at the **upper-left / top** edge of the Act 4 frame!
5. **Station 05 — Up-Left From Clipboard (Next to Printer!): 3D Striped Hinged Airmail Envelope + Big 3D Quarter-Fold Résumé:**
   - **3D Striped Hinged Airmail Envelope:** Centered at `(X = +2.35, Z = +1.15)` (flap hinges cleanly toward `+X` back onto walnut wood!).
   - **Big 3D Quarter-Fold Résumé (`2.28 × 2.96`):** Slides rightward (`+Z`) beside the open Envelope to center `(X = +2.05, Z = +3.65)` (clears Envelope by `0.43`, Clipboard by `0.45`, and CRT by `1.67` — zero overlap anywhere!).
   - **THE CLOSED LOOP PAYOFF:** When Act 5 frames the Airmail Envelope (initial Act 5 camera centered around `(X = +2.45, Z = +0.55)` or framing Envelope + Printer corner), the **real 3D Print Kiosk (`X = +3.35, Z = -2.20`) sits visibly right in the upper-left corner of the Act 5 viewport!!** Clicking the peeking 3D Printer (or pressing a quiet `↺ Back to Printer` pill / continuing scroll-detent loop!) smoothly glides the camera right back to Act 1 (`Printer`), closing the full physical desk loop!

---

## 5. CONTINUOUS SCROLL-DETENT RAIL (PRESERVED & ORIENTED TO CLOSED LOOP)

Keep the complete Pass 2 tactile scroll-detent rail (`detentCharge` decay, `480ms` + animation cooldown, quiet right-edge tension gauge, reverse scroll support, Act 5 smart wheel handoff to 3D Résumé panning, and immunity while scratching 3D foil / dragging 3D wads / dragging 3D taped papers):
- `Act 2 bottom` → **Pause #1 (`~280px`)** → opens stationary giant 3D Book (`Spread 1`)
- `Act 3 Book` → step-by-step scroll through `Spread 1 → 2 → 3` (1 curved 3D leaf turn per push; scroll up reverses & closes cover back to Act 2!)
- `Act 3 Spread 3` → **Pause #2 (`~300px`)** → camera glides up-right to `Act 4` (4 wads + big empty clipboard w/ 4 stackable taped papers)
- `Act 4 (idle)` → **Pause #3 (`~300px`)** → camera glides up-left to `Act 5` (Airmail Envelope with 3D Printer visibly peeking upper-left!)
- `Act 5` → downward detent opens 3D flap & unfolds big 3D Résumé; once unfolded, mouse wheel seamlessly pans the 3D camera down/up across the tall 3D Résumé (while free-grab dragging pans 2D across Résumé & Envelope, and clicking the peeking Printer closes the loop back to Act 1!).

---

## 6. MANDATORY PASS 3 VERIFICATION GATE (HEADLESS CHROMIUM)

Run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath/tests/validate_graph.mjs` (`283/283`) + `devpath/tests/test_graph_engine.mjs` (`24/24`), and execute a headless Chromium QA suite verifying:
1. **ZERO Visual DOM Overlay Pop-In & 60+ FPS Proof (`1440×900`):**
   - Assert **ZERO** visible DOM slabs painting paper/text/cards over WebGL across Act 1 Kiosk, Act 2 Newspaper, Act 3 Book, Act 4 Wads & Clipboard, and Act 5 Envelope & Résumé (only invisible `opacity: 0` accessible hit-targets!).
   - Assert `renderer.shadowMap.enabled === false`, `0` forbidden CSS filters (`filter: drop-shadow`, `backdrop-filter`, `feTurbulence`), and Act 2 scroll `rAF` median/p95 (`~16.7ms` smooth 60+ FPS!).
2. **Act 1 Cozy Room & CRT Side-Profile Proof:**
   - In Act 1 (`kiosk`), project the 3D CRT monitor center and right-wall framed posters to screen coordinates: assert **both the 3D CRT monitor AND decorated room wall frames are inside the visible Act 1 viewport behind the Printer**!
3. **Act 2 Live 3D UV Scratch-Off Foil Persistence Proof:**
   - Drag pointer directly across Kuro's silver scratch foil on the 3D WebGL canvas → assert `scratchPct` rises (`> 0%`), `Quick reveal` reveals `"How It Was Built"` directly on the 3D broadsheet texture, and the revealed state remains painted on the 3D mesh in the Overhead Desk Hub!
4. **Act 3 100% 3D Book + Physical 3D Bookmarks + Live 3D Stamp Redraw Proof:**
   - Assert `bookPositionDelta === 0.000`, `bookRotationDelta === 0.000`, closed `coverW >= 1.85`, 3 physical 3D bookmark tab meshes present, clicking a Passport seal directly increments the 3D book's `stampVersion` (live 3D canvas redraw with zero DOM pop-in), and clicking the `UI & Front-End` 3D bookmark tab turns the 40-segment 3D leaf to Spread 2!
5. **Act 4 Big Empty Clipboard + 4 Separate Draggable & 3D-Stackable Taped Papers + Pre-Printed Unfolding Wads Proof:**
   - Assert empty wooden clipboard `boardW >= 2.40`, `boardH >= 3.05`, and **4 separate taped paper meshes** (`sandbox`, `cyberdefender`, `devpath`, `art-gallery`).
   - Raycast-drag taped paper 0 (`sandbox`) directly on top of taped paper 1 (`cyberdefender`) and drop → assert `paper0` moved cleanly to the new position, `paper0.stackRank === 3 > paper1.stackRank`, and **`paper0.worldY > paper1.worldY`** (real physical 3D elevation stacking with zero Z-fighting!). Click `Tidy Board` → papers glide back cleanly.
   - Drag 3D wad 0 into wad 1 → assert wad 1 displaces `>= 0.15` world units and settles to `0 FPS` sleep; click wad 0 → assert its 3D creased sheet texture is ALREADY populated with the draft title/content at `unfoldProgress = 0.25` (mid-unfold, ZERO blank-sheet-then-DOM-pop!).
6. **Act 5 Closed Spatial Loop (Printer Visible in Mail View!) + 3D Envelope + Big Quarter-Fold Résumé + Camera Pan Proof:**
   - In Act 5 initial view (`contact`), project the **3D Print Kiosk center** to screen NDC → assert the **Printer is visibly inside the Act 5 viewport (`0 <= sx <= width`, `0 <= sy <= height`)**, proving the closed physical desk loop!
   - Open 3D hinged flap (`-176°`), click `Copy email` (assert 3D envelope texture stamps `MANILA · COPIED ✓` directly in WebGL), click peeking folded Résumé → unfolds `X → Y` to **`>= 700px`** projected width, drag + wheel pans 3D camera cleanly (`0` PNG `dragstart`, `0px` overflow), and clicking the peeking Printer loops cleanly back to Act 1!
7. **Continuous Scroll-Detent Rail + Responsive & Zero-Regression Matrix:**
   - Verify Pause #1 (`Act 2 → Book`), `Spread 1 → 2 → 3`, Pause #2 (`Book → Act 4`), Pause #3 (`Act 4 → Act 5`), and reverse scroll (`Act 5 → Act 4`, `Spread 1 → Act 2`).
   - Verify `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`, `/?entry=0`, and `/explore/`: **`0` console errors, `0` uncaught exceptions, `0` HTTP >= 400, `0px` horizontal overflow, `>= 44px` mobile touch targets**.
8. **Visual Screenshot Inspection Required (Inspect EVERY ONE of all 10 PNGs):**
   - `01-act1-printer-crt-manila-room-1440.png` (Act 1 Print Kiosk front view showing 3D CRT side profile & cozy dark Manila wall w/ frames + pegboard + warm lamp glow!)
   - `02-act2-3d-newspaper-scratched-giant-book-1440.png` (Crisp 100% 3D Newspaper w/ live scratched foil & giant `+22.5°` 3D book bottom-right!)
   - `03-act3-3d-book-passport-3d-bookmarks-1440.png` (100% 3D Passport & Diary spread w/ real portrait, live ink stamps, 3 physical 3D colored bookmark tabs, newspaper peeking angled underneath!)
   - `04-act3-3d-book-mid-leaf-turn-1440.png` (Mid-curl 40-segment 3D leaf turning WITH the exact same aged Passport/Diary texture — ZERO mismatch or double text!)
   - `05-act4-wads-and-big-empty-clipboard-4-taped-1440.png` (4 real 3D wads left + BIG empty wooden clipboard w/ uncovered steel clip & 4 separate 3D taped papers right!)
   - `06-act4-3d-stacked-taped-papers-and-unfolding-wad-1440.png` (Taped paper physically stacked ON TOP of another paper in 3D w/ shadow + pre-printed 3D creased sheet unfolded!)
   - `07-act5-mail-loop-seeing-printer-1440.png` (Act 5 open 3D striped envelope w/ `MANILA · COPIED ✓` ink postmark + peeking folded Résumé + **3D Printer visibly peeking in upper-left closing the loop!!**)
   - `08-act5-unfolded-big-resume-panned-1440.png` (Big crisp `>= 740px` 3D quarter-fold Résumé beside open 3D envelope!)
   - `09-widescreen-desk-hub-room-chair-crt-playground-1440.png` (Widescreen Overhead Desk Hub framing the full rectangular walnut table in the dark room: `PLAYGROUND` left, closed 5-act loop w/ opened book overlapping Newspaper center, `CRT PC + Keyboard + Studio Chair` right!)
   - `10-mobile-390-and-320.png`

---

## 7. Commit, Push & Handoff Format
- Delete all scratch QA scripts/PNGs outside the worktree before committing.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): pass 3 zero-pop 3D canvas textures, stackable taped clipboard papers, closed desk loop, and cozy late-night room`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA metrics across all 7 gates, visual inspection notes for all 10 PNGs, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain untouched.

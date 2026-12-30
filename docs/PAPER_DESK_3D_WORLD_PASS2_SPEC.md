# Paper Desk 3D World — Pass 2 Specification (True 3D Continuity, Seamless Inset Projections, Stationary Giant 3D Book, Full 3D Act 4 Wads/Clipboard & 3D Quarter-Fold Act 5 Résumé)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (base HEAD: `e5ba7c5`, PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (STRICTLY ISOLATED TO `experiments/paper-desk/`):**
  - `experiments/paper-desk/world-scene.js`
  - `experiments/paper-desk/book-3d.js`
  - `experiments/paper-desk/kiosk-scene.js`
  - `experiments/paper-desk/act4-3d.js` *(new optional sub-builder for 3D colliding/unfolding crumpled wads & 3D wooden clipboard)*
  - `experiments/paper-desk/act5-3d.js` *(new optional sub-builder for 3D hinged airmail envelope & true 3D nested quarter-fold résumé)*
  - `experiments/paper-desk/index.html`
  - `experiments/paper-desk/style.css`
  - `experiments/paper-desk/main.js`
  - `experiments/paper-desk/paper-physics.js`
  - `experiments/paper-desk/desk-data.js`
- **Hard Exclusions (NEVER TOUCH):** `professional/**`, `explore/**`, `sandbox/**`, `art-gallery/**`, `cyberdefender/**`, `devpath/**`, `vercel.json`, `assets/**`, `README.md`, canonical `C:\Users\Jendrick\PORTFOLIO` (`main`), or `C:\Users\Jendrick\HACKATHON PROJECT`.
- **Performance Invariant (60+ FPS Locked):** Maintain `renderer.shadowMap.enabled = false` with baked shadows, `dpr <= 1.5`, **ZERO** CSS `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence` on scrolling or projected surfaces, `0 FPS` idle sleep, and verified ~`16.7ms` Act 2 scroll `rAF` frame times!

---

## 0. Mandatory Skills to Load Before Editing

Read from `C:\Users\Jendrick\.gemini\config\skills\`:
1. `build-threejs-scroll-worlds` (`SKILL.md` + `references/realtime-architecture.md`)
2. `build-readable-3d-books` (`SKILL.md` + `scripts/turn-leaf.mjs`)
3. `3d-paper-material` (`SKILL.md`)
4. `threejs-labels`, `threejs-materials`, `threejs-lighting`, `threejs-fundamentals`
5. `spatial-3d-paper-director` (`SKILL.md` + `references/*.md`)

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 2)

- **`world-core-architect`** → owns `experiments/paper-desk/world-scene.js`, `experiments/paper-desk/book-3d.js`, and `experiments/paper-desk/kiosk-scene.js` *(giant stationary `+22.5°` 3D book overlapping newspaper bottom-right, camera-up-aligned book framing, continuous-projection overlay hook with zero delayed pop-in, unobstructed Hub tag offsets, integration of `act4-3d.js` + `act5-3d.js` + Act 5 3D camera pan)*.
- **`props-3d-builder`** → owns `experiments/paper-desk/act4-3d.js` and `experiments/paper-desk/act5-3d.js` *(4 real 3D shaking/bumping/unfolding crumpled paper wads with elastic table-plane collisions + 3D wooden clipboard with brushed steel spring clip; real 3D hinged airmail envelope + true nested 3D 4-quadrant quarter-fold big résumé mesh)*.
- **`surface-engineer`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js` *(seamless sRGB-matched inset projected overlays with zero opaque slabs covering 3D hardware and zero double-text ghosting, crisp ink/links/stamps/scratch-foil, Clipboard clipped-sheet interaction strictly below the 3D steel clip, Act 5 inset envelope stationery + bottom PDF controls, mobile `390/320` + `prefers-reduced-motion` fallback)*.
- **`qa-verifier`** → read-only Chromium frame-sequence & performance verifier checking every numeric & visual gate in Section 6.

---

## 2. CRITICAL FIX A — ELIMINATE DELAYED OPAQUE HTML POP-IN OVER 3D OBJECTS

### Root Cause in `e5ba7c5`
In `world-scene.js:1871–1955`, projected DOM planes were strictly gated on `!cameraFlight` (`showNewspaper`, `showBookSpread`, `showAct4`, `showAct5`), so every time the camera flew to a station, the visitor saw the 3D scene for ~1 second and then an **opaque flat HTML slab suddenly popped on top of the 3D objects**, hiding the 3D lighting, wood, clipboard clip, and envelope!

### Required Fix (True 3D First, Seamless Inset Projections — Zero Pop-In & Zero Double-Text Ghosting)
1. **Never Cover 3D Hardware — Inset Matching-Luminance Printable Zones Only (No Double-Text Ghosting!):**
   - **Critical optical rule:** Do NOT place transparent HTML text directly on top of painted 3D canvas text (even a `1–2px` subpixel offset causes blurry double-vision ghosted text), AND do NOT place huge opaque HTML boxes over 3D wooden borders, metal clips, book covers, wads, or envelopes!
   - Instead, match each active station's **inner printable paper surface** to exact sRGB luminance parity with its 3D paper mesh (`toneMapped: false` or calibrated cream `#f4ecd8` / `#fbf7ee` with **zero outer box-shadow / zero outer border**), inset strictly **inside** the real 3D hardware rim so all 3D geometry remains 100% exposed:
     - **Act 2 Newspaper (`#projected-newspaper-plane`):** Calibrate the 3D broadsheet mesh cream to exact sRGB parity (`#f4ecd8`) with `.broadsheet`; project continuously during Act 2 scroll with zero drop-shadow box so the 3D walnut table, baked paper shadow, and giant angled 3D book remain 100% unobstructed around it.
     - **Act 3 Book Spread (`#projected-book-plane`):** Inset strictly **inside the two inner cream page areas** (leaving the entire 3D navy hardcover rim, riveted brass corners, 3D stacked page-block edges, and 3D spine gutter shadow 100% uncovered WebGL 3D!), with page background calibrated to exact sRGB parity (`#fbf7ee`) with `book-3d.js`'s baked spread texture so crossfading over the final `8%` of cover-open / leaf-turn seamlessly sharpens the 3D page into interactive DOM with **ZERO brightness flash and ZERO double-text ghosting**!
     - **Act 4 Crumpled Wads & Clipboard:** **ZERO** HTML box over the 4 resting/colliding 3D crumpled wads! Only when a wad is clicked open does a crisp inset readable card align strictly inside the unfolded 3D creased paper border. On the **3D Wooden Clipboard**, inset `#projected-clipboard-sheet` **strictly inside the white clipped paper region below the real 3D brushed steel spring clip**, leaving the entire 3D walnut board border and 3D metal clamp 100% uncovered!
     - **Act 5 Envelope & Quarter-Fold Résumé:** **100% pure 3D WebGL** for both the striped hinged envelope and the big 4-quadrant quarter-fold Résumé! Bake crisp high-resolution `/assets/resume/Jendrick_Coniconde_Resume-preview.webp` (`2048px` sharp texture + `anisotropy = renderer.capabilities.getMaxAnisotropy()`) directly onto the 3D folded mesh (**ZERO HTML `<img>` overlay** = zero ghosting & impossible to trigger native PNG ghost-drag!). Project ONLY the small interactive stationery card (`conicondejendrick@gmail.com`, `Copy email`, perforated stamps) cleanly inset **inside** the open 3D striped envelope rim!
2. **Continuous Smooth Crossfade During Camera Flight (ZERO 1-Second Pop-In!):**
   - Replace the hard `!cameraFlight` binary gate in `world-scene.js` with a smooth eased crossfade (`opacity: smoothstep(0.45, 0.92, flightProgress)`) for **Newspaper**, **Clipboard Sheet**, and **Envelope Letter** (`envelopeOpen`), keeping projected coordinates synced every `rAF` frame during flight arrival so interactive content sharpens seamlessly as the camera settles instead of snapping in a second late!
   - For **Book Spread (`#projected-book-plane`)**: hide ONLY while the 3D cover is mid-swing (`bookOpenProgress < 0.92`) or a 3D leaf is mid-curl (`turnProgress` between `0.04` and `0.92`), crossfading `0 → 1` smoothly across the final `8%` (`~45ms`)!

---

## 3. CRITICAL FIX B — MUCH BIGGER STATIONARY `+22.5°` 3D BOOK THAT OVERLAPS THE NEWSPAPER (CAMERA-ONLY MOTION!)

### Root Cause in `e5ba7c5`
In `world-scene.js:952–964`, `book3D` was only `1.24` world units wide closed (half the `2.50` newspaper width — looking tiny in both Act 2 and the Overhead Hub!), AND clicking it slid and rotated the entire book mesh from `(bookClosedX, bookClosedZ, -22.5°)` over to `(bookOpenX: 2.85, bookOpenZ, 0°)`.

### Required Physical Reality (Owner Directive)
1. **Substantially Larger Real-Book Scale (`book-3d.js`, `world-scene.js`):**
   - Increase the closed 3D hardcover book dimensions by **~1.6×**:
     - Closed single cover width: **`BOOK_PAGE_W = 1.92`** (total cover width **`~1.98`**; opened 2-page spread width **`~3.96`**!)
     - Book height: **`BOOK_PAGE_H = 2.62`** (closed book `~1.98 × 2.68` — grand, dramatic, unmistakable next to the `2.50`-wide newspaper in BOTH Act 2 bottom-right AND the Overhead Desk Hub!).
     - Proportionally scale spine barrel radius, 4 gold spine ribs, riveted brass corners, and mass-conserving 3D page blocks (`2/14 → 7/14 → 12/14`) so the book feels weighty and tactile.
2. **Book NEVER Moves or Rotates on the Wooden Table When Clicked:**
   - Anchor `book3D.group` **permanently at ONE fixed world position & `+22.5°` clockwise angle** (`rotation.y = (-22.5 * Math.PI) / 180`) right beside the bottom-right of StudyQuest on the walnut table, at `y = TABLE_Y + 0.018` (strictly above the flat `y = TABLE_Y` newspaper so the opened left cover **cleanly overlaps the bottom-right corner of the newspaper** with a realistic soft baked shadow cast across the newsprint and ZERO Z-fighting!):
     - Closed cover top-left spine hinge sits near `(X ≈ +1.65, Z ≈ anchors.zBot - 0.55)` (verify visually in Act 2 bottom scroll so the bold `+22.5°` CW navy book fills the bottom-right foreground right beside StudyQuest without covering StudyQuest's scratch foil or buttons, AND when opened `0° → -180°`, its left cover naturally overlaps the bottom-right corner of the newspaper on the walnut desk!).
   - **When Clicked:**
     - `book3D.group.position` and `book3D.group.rotation.y` **STAY 100% FIXED (`0.000` translation, `0.000` base rotation)!**
     - **ONLY `frontCoverPivot` swings open `0° → -180°` around the stationary angled spine!**
     - **ONLY the 3D camera smoothly glides & rotates its `camera.up` vector** (`up = [Math.sin(angle), 0, -Math.cos(angle)]` smoothly interpolated from `[0, 0, -1]`) into a straight-down aerial view directly centered over the stationary opened angled book — so the opened Passport + Diary spread reads **100% horizontally straight on screen** while the world behind it (and the newspaper corner tucked right under the left cover!) stays truthfully angled at `+22.5°`!!
   - **Overhead Desk Hub Reality & Full-Width Walnut Table Framing:**
     - Widen the walnut wooden tabletop plane generously (`width >= 26`, `depth >= 28` with seamless tiled wood grain) and center the Overhead Hub camera over the actual bounding box of all 5 landmarks so the warm dark walnut desk **fills the entire `16:9` Overhead Hub viewport edge-to-edge** (eliminating the narrow floating slab with empty black sidebars!).
     - When pulling the top ribbon (`Esc` / `M`), the camera zooms straight up (`up` smoothly eases back to `[0, 0, -1]`), revealing the **actual large opened `+22.5°` angled 3D book sitting naturally overlapping the bottom-right corner of the newspaper on the walnut table!**
     - **Unobstructed Hub Tags:** Offset the 5 slim masking-tape `[data-hub-tag]` labels cleanly **beside/below** each 3D prop on open dark walnut wood (NEVER dead-center on top of the 3D prop!) so all 5 real 3D props are clearly visible in the Overhead Hub!

---

## 4. FULL 3D ACT 4 — SHAKING & COLLIDING 3D CRUMPLED PAPER WADS (LEFT) + 3D WOODEN CLIPBOARD (RIGHT) (`act4-3d.js`, `world-scene.js`)

Position Act 4 cleanly just outside the bottom-right of the stationary angled 3D book on the walnut table (adjusting coordinates cleanly relative to the enlarged stationary book so the 4 crumpled wads visibly peek just outside the opened book's bottom-right corner in Act 3 and never clip into the book cover!).

### 4.1 Left Side — 4 Real 3D Shaking, Grabbing, Colliding & Unfolding Crumpled Wads (`Audiary`, `Mini PCS`, `LAYA`, `Waffle's Nine Lives`)
1. **Shaking Invitation (Visible in Act 3 & Act 4):**
   - 4 distinct asymmetric crumpled paper ball meshes (`IcosahedronGeometry(0.24, 2)` with per-wad deterministic faceted vertex displacement + matte lined-notebook/sketch paper canvas texture + subtle flat-shaded creases + soft baked radial shadow decal underneath each wad).
   - While resting in Act 3 (outside book bottom-right) or Act 4 idle (unless `prefers-reduced-motion: reduce`), wads perform a playful staggered periodic **quiver/shake** (`~2–3.5°` subtle burst every `~2.2s`) inviting interaction!
2. **Real 3D Table-Plane Raycast Drag, Flick & Elastic Wad-to-Wad Collisions (in Act 4):**
   - Clicking the shaking wads from Act 3 smoothly flies **ONLY the 3D camera** over to the Act 4 Table Area (`Left: 4 crumpled wads` | `Right: 3D Wooden Clipboard`, with the **3D Airmail Envelope** visibly peeking below!).
   - In Act 4, pointer-down on any 3D wad raycasts onto the wooden table plane (`Y = 0.012`), lifts the wad slightly (`+0.08 Y`, subtle shadow offset), lets you drag/push/flick it across the left walnut zone, and solves **real 2D elastic circle-to-circle collisions** between all 4 3D wads (`restitution ~ 0.72`, table friction damping, realistic rolling quaternion/rotation as they slide, `80ms` stale-flick zeroing guard, soft boundary clamp inside the left walnut zone, `0 FPS` sleep when settled!).
3. **Click (Drag < 7px) Any 3D Wad → Unfolds Into a Real 3D Creased Paper Sheet!**
   - Clicking a wad smoothly unfolds a **real 3D creased/faceted paper sheet mesh** (`PlaneGeometry(1.42, 1.72, 6, 8)` with permanent gentle crumpled Z-relief creases & matte paper normal/shading!) right over the left walnut zone (`y = 0.14`, slight cast shadow over resting wads), with a crisp inset projected HTML card (`Audiary` real capture `/assets/evidence/supporting/audiary-explore.webp`, notes, GitHub link, and **`Refold`** button — transparent background over the **unprinted blank** 3D creased paper mesh so the 3D fold shading & crumpled border stay 100% visible with zero double-text!) aligned cleanly on the 3D creased paper surface! Clicking `Refold` (or clicking wood outside) folds it right back into its movable 3D wad!

### 4.2 Right Side — Real 3D Wooden Clipboard With Flippable Clipped Experiment Sheets (`Sandbox`, `Cyber Defender`, `DevPath`, `Art Gallery`, `Explore CRT`)
- **Real 3D Hardware Geometry (`act4-3d.js`):**
  - Beveled warm walnut/maple wooden clipboard backing (`width: 1.56, height: 2.18, depth: 0.045`), rounded corners, subtle wood grain, and a detailed **brushed steel spring-clamp clip** mounted at the top center (base plate, arched spring lever, riveted hinge bar — 100% visible 3D metal!).
  - Stacked slightly askew white paper sheets clipped under the metal clamp (`y = 0.052..0.068`).
- **Interactive Clipped Sheet Surface (Strictly Below the 3D Metal Clip!):**
  - Project a crisp interactive HTML sheet strictly onto the **blank white paper region below the 3D metal clip** (`background: transparent` over the unprinted 3D white clipped paper mesh so the 3D paper lighting, wooden clipboard border, and 3D brushed steel clamp stay 100% uncovered with zero double-text!).
  - Shows clean numbered index tabs/buttons along the sheet edge (`01 Sandbox`, `02 Cyber Defender`, `03 DevPath`, `04 Art Gallery`, `05 Explore CRT`) letting visitors flip smoothly through all 5 Hub Experiments (with real verified capture thumbnails, honest status descriptions, and working `Open →` + `GitHub` links — `0px` reflow!).

---

## 5. FULL 3D ACT 5 — 3D HINGED AIRMAIL ENVELOPE → 3D QUARTER-FOLD BIG PANNABLE RÉSUMÉ (`act5-3d.js`, `world-scene.js`)

Position the **real 3D Striped Airmail Envelope** directly below Act 4 on the walnut table (so its red/blue striped top edge peeks cleanly at the bottom of Act 4, and clicking it flies **ONLY the 3D camera** straight to Act 5!).

1. **Real 3D Hinged Airmail Envelope (`act5-3d.js`):**
   - Crisp striped cream airmail envelope body (`width: 1.85, depth: 1.24, thickness: 0.032`) with red/blue perimeter stripes, realistic triangular back-seam shading, and a **real 3D triangular hinged top flap** (`pivot` strictly joined at the top edge — ZERO gap, ZERO `z-index` teleportation because it is real 3D geometry!).
   - **Click Closed Envelope:**
     - Real 3D triangular flap swings cleanly open (`0° → -176°` laying back on the walnut wood behind the envelope!).
     - Reveals the crisp **Contact / Email Letter** resting inside/on the envelope mouth (`background: transparent` interactive DOM projected onto the unprinted blank cream stationery area inside the striped 3D rim: `conicondejendrick@gmail.com`, **`Copy email`** slamming a physical crimson/cobalt **`MANILA · COPIED ✓`** ink postmark onto both the live letter AND the 3D envelope texture, plus perforated `GitHub`, `LinkedIn`, `Classic /`, `CRT Hub` postage stamps!).
     - `260ms` after the flap clears `90°`, the **real 3D quarter-folded Résumé packet** slides upward ~`32%` out of the envelope pocket to peek invitingly (`"Pull out Résumé"` clickable badge / direct 3D raycast!).
2. **True Nested 3D Quarter-Fold Big Readable Résumé (`act5-3d.js`):**
   - Built as a **4-quadrant nested 3D hierarchical mesh** (full unfolded size **`2.28` wide × `2.96` tall** on the walnut desk — rendering at **`≥ 740px` wide** on desktop so every single word on `/assets/resume/Jendrick_Coniconde_Resume-preview.webp` is crisp & effortlessly readable!):
     - **Left Column (`1.14 × 1.48`):** Static top-left quadrant `q-tl` + bottom-edge Y-hinged `q-bl` (`pivot` at bottom of `q-tl`, folded `rotateX(+178°)` underneath).
     - **Right X-Hinged Leaf (`1.14 × 1.48`, `pivot` at right edge of `q-tl`, folded `rotateY(-178°)` on top):** Top-right quadrant `q-tr` + bottom-edge Y-hinged `q-br` (`pivot` at bottom of `q-tr`, folded `rotateX(+178°)`).
     - High-resolution (`2048px` max) UV-mapped texture of `/assets/resume/Jendrick_Coniconde_Resume-preview.webp` split cleanly across all 4 quadrants with **subtle physical vertical & horizontal center paper-fold crease shading** — **ZERO HTML `<img>` overlay, ZERO kraft modal bars bolted onto the paper, ZERO native browser PNG ghost-drag!**
   - **Choreographed Unfold & Camera-Follow Sequence (Clicking Peeking 3D Résumé):**
     1. Compact `1.14 × 1.48` 3D quarter-folded packet slides out of the envelope pocket and glides smoothly rightward onto the walnut wood directly beside the open 3D Envelope (`gap ≈ 0.36` world units so the open Envelope & Email Letter remain right beside it on the left!).
     2. **Stage A (`~480ms`):** Real 3D **Horizontal Unfold** (`rightLeafPivot.rotation.y: -178° → 0°`, opening `1.14 × 1.48 → 2.28 × 1.48`).
     3. **Stage B (`~540ms`):** Real 3D **Vertical Unfold** (both `bottomLeftPivot` and `bottomRightPivot` swing `+178° → 0°`, opening `2.28 × 1.48 → 2.28 × 2.96` flat on the walnut wood!).
     4. **Simultaneous Camera Follow:** ONLY the 3D camera glides smoothly rightward & zooms to frame the upper half of the big crisp 3D Résumé cleanly (`≥ 740px` projected width on `1440×900`) while keeping the open 3D Email Letter visibly peeking right beside it to the left!
3. **Free-Grab, Wheel & Arrow-Key 3D Camera Panning in Act 5:**
   - Once focused in Act 5 (especially after Résumé unfolds), dragging anywhere on the canvas (outside clickable letter links/stamps) OR scrolling **mouse wheel / trackpad** OR pressing **Arrow keys** smoothly pans the **real 3D camera `(camX, camZ)`** with gentle inertia over the entire tall 3D Résumé AND left back over to the adjacent 3D Email Letter (`0` PNG ghost-drag, `0px` page overflow, soft world bounds so neither object gets lost!).
   - Clean quiet fixed bottom bar (`>= 40px` desktop / `>= 44px` mobile): `Focus Letter` | `Focus Résumé` | `Open PDF ↗` | `Download` | `Refold`.

---

## 5B. CONTINUOUS SCROLL-DETENT RAIL (ACT 2 → PAUSE → BOOK COVER → BOOK PAGES → PAUSE → ACT 4 → PAUSE → ACT 5)

In addition to clicking physical props (`Open Book →`, page curls, shaking wads, envelope, Overhead Desk Hub, or `01–05` step pills), visitors can experience the **entire desk as one continuous scroll-driven narrative with tactile boundary pauses (detents)** so scrolling feels effortless yet never accidentally skips past a station:

1. **Detent Resistance Model (`main.js` + `world-scene.js`):**
   - Maintain a clean accumulated wheel/touch detent buffer (`detentCharge` in `[-1, 1]`, decaying smoothly back to `0` after `~260ms` of scroll inactivity so stray nudges never trigger accidental jumps).
   - **Transition Cooldown (`~480ms` or until active camera/leaf animation settles):** Ignore residual trackpad inertia right after crossing a boundary so one brisk scroll never skips two spreads or two acts at once!
   - **Visual Cue on the Quiet Right Scroll Rail:** Upgrade the subtle right-edge brass/cream scroll indicator into a clean **detent progress rail** showing the active station and filling a quiet hairline tension gauge (`0 → 100%`) as the visitor pushes past a boundary pause.
2. **Exact Forward & Backward Scroll Choreography:**
   - **Act 2 Bottom (`scrollProgress >= 0.995`) → Detent Pause #1 (`~280px` downward push):**
     - Slight tactile pause at the bottom of StudyQuest while the giant `+22.5°` 3D book sits in the bottom-right corner; continuing to scroll down past Pause #1 smoothly **opens the stationary 3D book cover (`0° → -180°`) and rotates/glides ONLY the 3D camera onto Spread 1 (Passport & Diary)**!
   - **Act 3 Inside the 3D Book (Page-by-Page Scroll):**
     - Downward push (`~240px` per step, 1 leaf per deliberate push) turns **Spread 1 → Spread 2** via the real 40-segment 3D curved `turnLeaf` curl, then **Spread 2 → Spread 3**!
     - Upward push turns **Spread 3 → Spread 2 → Spread 1**, and one more upward push at Spread 1 smoothly **closes the book cover (`-180° → 0°`) and returns the camera to Act 2 bottom**!
   - **Act 3 Spread 3 → Detent Pause #2 (`~300px` downward push):**
     - Slight tactile pause at Spread 3 (triggering one playful quiver burst on the 4 peeking 3D crumpled wads outside the book's bottom-right corner); pushing past Pause #2 glides **ONLY the 3D camera over to Act 4 (3D Crumpled Wads & 3D Wooden Clipboard)** while leaving the book open & stationary behind!
     - Upward push past a boundary detent in Act 4 (when not dragging a wad or reading an unfolded sheet) glides the camera cleanly back to Act 3 Spread 3.
   - **Act 4 → Detent Pause #3 (`~300px` downward push):**
     - Ignored while dragging a 3D wad or inspecting an unfolded creased paper sheet (`!isDraggingWad && !unfoldedWadOpen`), and never hijacks inner scrolling if a sheet scrolls.
     - Otherwise, downward scroll hits Pause #3 (subtly nudging the peeking 3D striped Airmail Envelope below); pushing past Pause #3 glides **ONLY the 3D camera down to Act 5 (3D Airmail Envelope)**!
   - **Act 5 Smart Wheel Handoff (Zero Conflict With Big Résumé Panning):**
     - At closed Act 5 Envelope: upward detent returns to Act 4; downward detent opens the 3D hinged envelope flap & peeks the 3D folded Résumé (a second downward push unfolds the big 3D Résumé beside the envelope!).
     - Once the **big 3D Résumé is unfolded**, wheel/trackpad scrolling **seamlessly pans the 3D camera vertically down/up across the tall crisp 3D Résumé** (and only an intentional upward push past the very top edge of Act 5 returns to Act 4!).
3. **Reduced-Motion & Touch Safety:**
   - Under `prefers-reduced-motion: reduce`, crossing each detent snaps immediately to the target station/spread without intermediate swing animation.
   - Never hijack horizontal scratch-off foil gestures in Act 2 or wad dragging in Act 4 (`e.target.closest('.scratch-box')` / active pointer drag stays immune).

---

## 6. MANDATORY PASS 2 VERIFICATION GATE (HEADLESS CHROMIUM)

Run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath` validation (`283/283`) + engine tests (`24/24`), and execute a headless Chromium QA suite verifying:
1. **No Delayed Opaque DOM Pop-In, Zero Double-Text Ghosting & 60+ FPS Proof (`1440×900`):**
   - Assert projected active sheets crossfade smoothly during arrival (`flightProgress >= 0.45`, NOT waiting for `!cameraFlight`), have **zero outer dark box-shadow / frame**, **`0` `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence`** across active sheets, and `renderer.shadowMap.enabled === false`.
   - Assert `#projected-book-plane` sits strictly **inside** the 3D hardcover rim (leaving 3D brass corners, spine ribs, and page-block edges uncovered), `#projected-clipboard-sheet` sits strictly **below** the uncovered 3D metal spring clip, **zero** HTML box covers resting 3D crumpled wads, and **zero** HTML `<img>` overlay covers the 3D quarter-fold Résumé!
   - Measure Act 2 scroll `rAF` across 120+ frames: report median & p95 frame time (`~16.7ms` smooth 60+ FPS!).
2. **Stationary Giant `+22.5°` 3D Book Overlapping Newspaper Proof:**
   - Assert `book3D` closed cover width `>= 1.85` world units (~1.6× Pass 1).
   - Record `book3D.group.position` and `book3D.group.rotation.y` BEFORE and AFTER clicking the book to open Act 3: assert **`positionDelta === 0.000`** and **`rotationYDelta === 0.000`** (book stays 100% stationary; ONLY front cover swings `0° → -180°` and ONLY camera moves/rotates `up`!).
   - Verify in Overhead Desk Hub screenshot (`09-real-3d-desk-hub-overhead-1440.png`) that the opened angled book naturally overlaps the bottom-right corner of the newspaper AND all 5 `[data-hub-tag]` labels sit beside (NOT covering the center of) each 3D prop!
3. **Full 3D Act 4 Colliding Crumpled Wads & 3D Wooden Clipboard Proof:**
   - Assert 4 real 3D crumpled wads shake subtly outside book bottom-right in Act 3 (`0°` under reduced motion).
   - In Act 4: raycast-drag wad 0 directly into wad 1 on the walnut wood → assert **wad 1 world position displaces from real 3D collision (`>= 0.15` world units)** and settles to `0 FPS` sleep; hold-still-release produces `~0` fling velocity.
   - Click wad 0 (`Audiary`) → assert real 3D creased paper sheet unfolds cleanly over left wood with transparent readable card & `Refold` folds it back.
   - Click Clipboard tabs (`Sandbox` → `Cyber Defender` → `Explore CRT`) → assert content updates cleanly below the uncovered 3D steel spring clip (`0px` reflow).
4. **Full 3D Act 5 Envelope, True 3D Nested Quarter-Fold Big Résumé & Free Camera Pan Proof:**
   - Click 3D Envelope → assert 3D hinged flap opens (`~-176°`) and 3D folded Résumé peeks out (`> 200ms` delay).
   - Click peeking Résumé → assert compact packet measures half-width before horizontal unfold (`X` then `Y`), unfolds to **`>= 700px` projected screen width** at `1440×900` beside the open 3D Envelope, and camera smoothly follows right!
   - Drag directly on top of the big 3D Résumé AND dispatch a mouse `wheel` event → assert **real 3D camera `(camX, camZ)` pans smoothly** (`0` native PNG `dragstart`, `0px` page overflow), and `Copy email` slams `MANILA · COPIED ✓` onto the letter & 3D envelope!
5. **Continuous Scroll-Detent Rail Proof (Pause → Break-Through → Reverse):**
   - At Act 2 bottom (`scrollProgress >= 0.995`): dispatch a small downward wheel nudge (`80px`) → assert it **pauses on Act 2** (does NOT accidentally open the book!). Then dispatch sustained downward wheel (`>= 320px`) → assert it **breaks through Pause #1 and opens the stationary 3D book to Spread 1**!
   - In Act 3: dispatch sustained downward wheel steps → assert **Spread 1 → Spread 2 → Spread 3** (1 spread per deliberate push, no multi-skip!), then a small nudge at Spread 3 stays on Spread 3, then sustained downward push **breaks through Pause #2 → Act 4**!
   - In Act 4 (idle, no wad unfolded): small nudge stays on Act 4, sustained downward push **breaks through Pause #3 → Act 5**!
   - Reverse check: upward push at Act 5 closed envelope returns to Act 4, and upward push at Spread 1 closes the book back to Act 2 bottom!
6. **Responsive, Reduced-Motion & Zero-Regression Matrix:**
   - Verify `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`, plus `/?entry=0` and `/explore/`: **`0` console errors**, **`0` uncaught exceptions**, **`0` HTTP >= 400**, **`0px` horizontal overflow**, `>= 44px` mobile touch targets.
7. **Visual Screenshot Inspection Required (Inspect EVERY PNG):**
   - `01-act2-bottom-giant-book-1440.png` (Newspaper bottom + giant `+22.5°` 3D book)
   - `02-act3-opened-stationary-book-1440.png` (Spread 1 horizontal on screen via camera-up alignment, newspaper edge peeking under left cover, 4 shaking wads bottom-right!)
   - `03-act4-3d-wads-collision-and-clipboard-1440.png` (4 real 3D wads left + real 3D wooden clipboard with uncovered steel clip right + peeking Airmail below!)
   - `04-act4-wad-unfolded-3d-creased-1440.png` (3D creased paper unfolded over left wood!)
   - `05-act5-envelope-open-peeking-1440.png` (Real 3D open envelope + peeking quarter-folded packet!)
   - `06-act5-unfolded-big-resume-beside-letter-1440.png` (Big `≥740px` crisp 3D Résumé right beside open 3D Envelope after camera follow!)
   - `07-act5-panned-resume-bottom-1440.png` (After wheel + drag pan down the big 3D Résumé!)
   - `08-desk-hub-overhead-overlap-1440.png` (Overhead Hub showing large opened angled book naturally overlapping bottom-right of newspaper + side-offset unobstructed tape labels!)
   - `09-mobile-390-and-320.png`

---

## 7. Commit, Push & Handoff Format
- Keep scratch QA scripts/PNGs strictly outside the repo worktree.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): pass 2 transparent 3D overlays, stationary giant angled book, 3D colliding wads/clipboard, and 3D quarter-fold pannable resume`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA proof (`bookPositionDelta === 0`, `bookRotationDelta === 0`, Act 2 `rAF` p95 ms, Act 4 3D wad collision displacement, Act 5 3D Résumé projected width & camera pan delta), visual inspection notes across all 9 captures, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain untouched.

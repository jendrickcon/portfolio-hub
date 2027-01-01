# Paper Desk 3D World — Pass 4A Specification (Direct Scroll-Scrubbed 3D Choreography, Natural Printer Paper Retraction Loop, Physically Accurate Raised-Passport Book, Bigger Room/CRT/Chair/Clipboard & Centered Tilted Mail)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (verify clean base HEAD `24f9c1a` + this spec commit; PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (STRICTLY ISOLATED TO `experiments/paper-desk/`):**
  - `experiments/paper-desk/room-3d.js`
  - `experiments/paper-desk/world-scene.js`
  - `experiments/paper-desk/kiosk-scene.js`
  - `experiments/paper-desk/book-3d.js`
  - `experiments/paper-desk/act4-3d.js`
  - `experiments/paper-desk/act5-3d.js`
  - `experiments/paper-desk/index.html`
  - `experiments/paper-desk/style.css`
  - `experiments/paper-desk/main.js`
  - `experiments/paper-desk/paper-physics.js`
  - `experiments/paper-desk/desk-data.js`
- **Hard Exclusions (NEVER TOUCH):** `professional/**`, `explore/**`, `sandbox/**`, `art-gallery/**`, `cyberdefender/**`, `devpath/**`, `vercel.json`, `assets/**`, `README.md`, canonical `C:\Users\Jendrick\PORTFOLIO` (`main`), or `C:\Users\Jendrick\HACKATHON PROJECT`.
- **Performance & Zero-Pop Invariants (Locked):**
  - `renderer.shadowMap.enabled = false` (baked contact/radial shadows + baked lamp pool + baked CRT phosphor bounce only), `dpr <= 1.5`, **ZERO** CSS `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence`, `0 FPS` idle sleep when settled.
  - **100% Zero-Pop 3D Texture-Native Props preserved:** ZERO visible DOM slabs painting paper, text, cards, or tabs over WebGL (`opacity: 0` accessible hit-targets only with `:focus-visible`).

---

## 0. Mandatory Skills to Load Before Editing

Read from `C:\Users\Jendrick\.gemini\config\skills\`:
1. `build-threejs-scroll-worlds` (`SKILL.md` + `references/realtime-architecture.md`)
2. `build-readable-3d-books` (`SKILL.md` + `scripts/turn-leaf.mjs`)
3. `3d-paper-material` (`SKILL.md`)
4. `spatial-3d-paper-director` (`SKILL.md` + `references/*.md`)
5. `threejs-materials`, `threejs-lighting`, `threejs-fundamentals`

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 4A)

- **`world-scroll-architect`** → owns `experiments/paper-desk/room-3d.js`, `experiments/paper-desk/world-scene.js`, and `experiments/paper-desk/kiosk-scene.js` *(1.5× bigger CRT moved down toward front edge + 1.55× bigger human-scale Chair; front-on Act 1 camera angled gently from opposite/left side so Printer leads and bigger CRT peeks right; closer Act 2 Newspaper camera + sharper typography; 1.45s Return-to-Printer glide retracting connected Newspaper back into Printer mouth; unified direct scroll-scrubbed timeline `S ∈ [0, 1]` driving 3D book cover half-flips, leaf curls, continuous camera glides across Acts 2→3→4→5, and full 360° scroll loop back to Act 1 from BOTH Mail and bottom of panned Résumé; centered camera on tilted Act 5 Mail; Clipboard + Wads both clickable from Act 3)*.
- **`book-and-props-craft`** → owns `experiments/paper-desk/book-3d.js`, `experiments/paper-desk/act4-3d.js`, and `experiments/paper-desk/act5-3d.js` *(real hardcover overhang `COVER 2.12×2.86` vs `PAGE 1.92×2.54`, zero spine/binder/tab Z-clipping, zero page-settle twitch via continuous thickness transfer, dark heavily-aged raised 3D physical Passport card mounted onto Page 1 with corner pockets + shadow, realistic die-cut archival paper divider tabs, `1280×1700`/page high-contrast crisp ink, crisp `~240ms` physical rubber-stamp slam animation on the right Diary page when clicking a Passport seal + static 3D vintage wooden rubber stamper decor resting just outside the right edge of the notebook, scroll-scrubbable `setOpenProgress()` & `setLeafProgress()`; Act 4 bigger empty wooden clipboard `3.05×3.75` allowed to overhang front-right desk edge slightly w/ larger `1.24×1.50` stackable taped papers, natural vertex-deformed 12×14 origami/crumple paper unfolding w/ dynamic normals, auto-rolling wad guarantee back into Act 3 bottom-right peek zone; Act 5 `-7°` tilted Airmail envelope + clean Copy SVG icon replacing `"Copy email"` button)*.
- **`rail-and-a11y-engineer`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js` *(replace discrete pause-step wheel handler with smooth continuous `worldScroll` scrubbing `S ∈ [0, 1]` + live progress rail showing Newspaper / Cover Flip / Spreads 1–3 / Act 4 / Mail / `↺ Rewind to Printer` loop progress; keep wheel immune during active 3D scratch/wad/taped-paper drags; wire Act 5 bottom-of-Résumé scroll-past loop-back; update accessible Copy Email SVG hit-target & clean micro-copy)*.
- **`qa-verifier`** → read-only Chromium verification asserting every single gate in Section 8 and visually inspecting all 11 PNG captures.

---

## 2. ROOM, CRT, CHAIR & ACT 1 HERO FRAMING (`room-3d.js`, `world-scene.js`, `kiosk-scene.js`)

1. **1.5× Bigger CRT PC Moved Down Toward Chair + 1.55× Bigger Human-Scale Chair (`room-3d.js`):**
   - Scale `crtPcGroup` up **`1.48×`–`1.50×`** (cabinet ~`4.25` wide × `3.25` tall, unmistakable chunky cathode-ray tube housing, glowing emerald standby screen + wider baked phosphor bounce decal on the wood!).
   - Shift `crtPcGroup` **forward down toward the front edge / chair**: from `(X = 7.90, Z = -2.20)` to **`(X = 8.45, Z = +0.55)`** (facing `+Z` toward Chair!).
   - Shift `kbGroup` (scaled ~`1.18×`) + `mousePad` + `retroMouse` down closer to the front desk edge at **`(X = 8.45, Z = +3.95)`** (mouse at `X = +10.25, Z = +3.95`), re-routing the coiled cable smoothly from keyboard to the new CRT base.
   - Scale `chairGroup` up **`1.55×`** (wide ergonomic padded seat, substantial curved backrest, proportional 5-star caster base on `Y = -3.2`) positioned naturally at **`(X = 8.45, Z = +7.35)`** so a real human clearly sits there in the Overhead Desk Hub!
   - Shift the Overhead Hub `"CRT WORKSTATION"` masking-tape tag cleanly onto open wood beside the CRT/keyboard (e.g. `(X = 5.45, Z = +3.85)`) so it never touches the keyboard or chair.
2. **Act 1 Hero Camera: Front-On Focus on Print Kiosk, Gently Angled From the *Opposite (Left)* Side (`world-scene.js`):**
   - Replace the skewed right-side Act 1 camera angle (which pushed the Printer sideways and let the CRT dominate center-right).
   - Place the Act 1 camera nearly straight front-on facing the Print Kiosk (`X = +3.35, Z = -2.20`), shifted gently to the **left/back-wall side of the Printer (`Z < KIOSK_Z`, e.g., `pos ≈ (-0.15, 1.48, -2.92)`, `lookAt ≈ (3.35, 1.00, -2.02)`, `fov ≈ 36`)** — only a subtle **`~10–13°`** hero angle!
   - **Result:** The **Enuhri Press Print Kiosk** commands the foreground squarely and crisply (`TAP TO PRINT` razor-sharp and unmistakable!), while looking gently past the Printer's right side reveals **part of the newly enlarged 1.5× 3D CRT Monitor (`X = 8.45, Z = +0.55`)** and the cozy late-night Manila framed-poster wall & pegboard naturally in the background!

---

## 3. CLOSER ACT 2 NEWSPAPER & NATURAL PRINTER RETRACTION LOOP (`world-scene.js`, `kiosk-scene.js`)

1. **Closer Act 2 Newspaper Camera + Crisper Readable Ink:**
   - Lower Act 2 aerial `camY` so the `2.50`-wide 3D Broadsheet fills **`~64–68%`** of a `1440px` desktop viewport (`~920–980px` screen width, up from ~`600px`!) and `~72%` on `1280px`.
   - Boost `1536×3840` Newspaper body typography slightly (+12–14% size, darker crisp archival ink `#1A1E24`, subtle high-contrast metadata) so every sentence, stack line, and `"How It Was Built"` note reads effortlessly without squinting.
2. **Natural `1.45s` Return-to-Printer Camera Glide + Connected Paper Retraction Into Printer Mouth:**
   - Keep the printed 3D Newspaper visually connected right up to the Printer's slot throat (`PAPER_X_TOP` meets the slot lip cleanly with zero floating gap).
   - Whenever returning/looping back to **Act 1 (`Printer`)** after having printed (`printMode === 'done'`):
     - Run a smooth **`1.45s`–`1.65s` cinematic ease-in-out camera glide** back to the Act 1 hero pose (never an instant cut!).
     - Simultaneously flip the 3D Kiosk CRT screen to a brief `"REWINDING EDITION..."` amber readout and **smoothly pull/retract the connected flat 3D Newspaper back up the curved J-bend right into the Printer mouth (`extrudeAmt: 1.0 → 0.05`)** over the first `~1.15s` of the glide, settling with just the fresh deckled paper lip peeking out of the slot and the screen returning cleanly to `READY · TAP TO PRINT`!
     - Under `prefers-reduced-motion: reduce`, snap directly to `extrudeAmt = 0.05` and the Act 1 hero pose.

---

## 4. DIRECT SCROLL-SCRUBBED 3D CHOREOGRAPHY ACROSS ALL ACTS (`world-scene.js`, `main.js`, `book-3d.js`)

Replace the discrete pause-then-trigger step machine with **ONE continuous damped scalar timeline `worldScroll` (`S ∈ [0.00, 1.00]`)** where scrolling directly scrubs physical 3D motion AND camera motion in real time (zero forced snap-away when you stop halfway through a flip!):

- **`S ∈ [0.00, 0.30]` — Act 2 Newspaper Scroll:** Aerial camera (`camera.up = (+1, 0, 0)`) glides smoothly from Masthead (`0%`) down to StudyQuest bottom (`100%`), bringing the giant closed `+22.5°` Book into the bottom-right foreground.
- **`S ∈ [0.30, 0.42]` — LIVE SCRUBBED 3D BOOK COVER FLIP (`openProgress = (S - 0.30) / 0.12`):**
  - Scrolling directly drives `book3D.setOpenProgress(openProgress)` (`frontCoverPivot`: `0° → -180°`) **simultaneously** with smoothly interpolating `camera.pos`, `camera.target`, and `camera.up` onto the stationary angled book!
  - **Mid-Flip Hang Guarantee:** If the visitor stops scrolling at `S = 0.36`, **`openProgress` stays parked cleanly at `0.50` (`-90°`) with the navy hardcover standing half-open in mid-air!** Scrolling slightly up lowers it; scrolling down finishes laying it gently onto the Newspaper corner!
- **`S ∈ [0.42, 0.47]` — Spread 1 Reading Plateau (`Passport & Diary`):** Smooth flat reading window (`openProgress = 1.0`, `leafProgress = 0.0`) so micro-scrolls never disturb Passport stamping.
- **`S ∈ [0.47, 0.56]` — LIVE SCRUBBED 3D LEAF 1 CURL (`Spread 1 → Spread 2`):**
  - `leaf1T = (S - 0.47) / 0.09` directly drives `book3D.setScrubLeaf(1, 2, leaf1T)` — the 40-segment curved 3D leaf rises, arches, and lands strictly under scroll control (pausing at `S = 0.515` leaves the curved leaf hovering gracefully mid-arch!).
- **`S ∈ [0.56, 0.60]` — Spread 2 Reading Plateau (`UI & Front-End`)**
- **`S ∈ [0.60, 0.69]` — LIVE SCRUBBED 3D LEAF 2 CURL (`Spread 2 → Spread 3`):**
  - `leaf2T = (S - 0.60) / 0.09` directly drives `book3D.setScrubLeaf(2, 3, leaf2T)`.
- **`S ∈ [0.69, 0.73]` — Spread 3 Reading Plateau (`QA & Systems`)**
- **`S ∈ [0.73, 0.83]` — LIVE SCRUBBED CAMERA GLIDE (`Book Spread 3 → Act 4 Wads & Big Empty Clipboard`):**
  - Smoothly interpolates `camera.pos`, `camera.target`, and `camera.up` across the walnut wood directly from Spread 3 to Act 4 (scrolling backward reverses the glide smoothly back to Spread 3!).
- **`S ∈ [0.83, 0.88]` — Act 4 Interaction Plateau (`Wads & Clipboard`):**
  - Wheel is ignored ONLY while dragging a 3D wad, dragging a 3D taped paper, or viewing an unfolded creased sheet (`!isAct4Busy`).
- **`S ∈ [0.88, 0.96]` — LIVE SCRUBBED CAMERA GLIDE (`Act 4 → Act 5 Centered Tilted Mail Envelope`):**
  - Smoothly glides `camera.pos`, `camera.target`, and `camera.up` from Act 4 up-left onto the centered tilted Airmail Envelope (with the 3D Printer peeking upper-left!).
- **`S ∈ [0.96, 1.00]` — Act 5 Mail + Résumé Smart 360° Scroll Loop-Back:**
  - **Envelope Closed or Open (Résumé NOT unfolded):** Scrolling down past `S = 1.00` charges a clean loop-back threshold (`~220px` extra scroll, shown subtly on the right rail as `↺ Rewind`) → triggers the **`1.45s` Return-to-Printer glide & physical paper retraction back into Act 1**!
  - **Big 3D Résumé Unfolded:** Mouse wheel smoothly pans the 3D camera top-to-bottom across the tall crisp 3D Résumé; **once pan reaches the very bottom of the Résumé**, continuing to scroll down past `~260px` automatically refolds/exits and triggers the exact same **`1.45s` Return-to-Printer loop-back to Act 1**! And scrolling UP past the very top of the Résumé (`~220px`) returns cleanly to `S < 0.96` (Act 4)!
- **Click Sync:** Clicking `01–05` step pills, clicking the closed Book cover, clicking a 3D divider tab, clicking the Clipboard, clicking the Envelope, or using the Overhead Desk Hub smoothly animates `targetScroll` directly to that exact bookmark coordinate on the SAME unified `S` rail (zero click-vs-scroll desync!).

---

## 5. PHYSICALLY ACCURATE 3D BOOK OVERHAUL (`book-3d.js`, `world-scene.js`)

Fix ALL 5 visual/geometric bugs caught in the owner's 16-second book video:

1. **Real Hardcover Overhang (`COVER` Larger Than `PAGE` Even Under Perspective Foreshortening!):**
   - Increase hardcover board dimensions to **`COVER_W = 2.12, COVER_H = 2.86`** while keeping page dimensions **`PAGE_W = 1.92, PAGE_H = 2.54`** (`0.16` true hardcover squares overhang top & bottom, `0.16` fore-edge overhang, `0.04` gutter inset!).
   - Result: Even when top pages sit elevated above the back board toward the perspective camera, the rich navy linen hardcover rim & riveted brass corners **ALWAYS frame the pages cleanly on every edge — pages NEVER look taller than the cover!**
2. **Zero Spine/Binder/Tab Clipping & Zero Page-Settle Twitch:**
   - **Eliminate `insideFrontFace` fighting `leftBlockMesh`!** Mount Spread 1 Left (Page 1 + raised 3D Passport card) cleanly on the single left-side page surface tied smoothly to `openProgress`, and smoothly interpolate `leftThickness` & `rightThickness` **continuously** as a direct function of `(openProgress, leaf1T, leaf2T)` — ZERO discrete thickness jumps at `t = 0.94` or `t = 1.0`, completely eliminating the settle twitch!
   - Keep strict Z-layer hierarchy with guaranteed clearance:
     - `Back/Front Navy Hardcover` (`z = 0..COVER_T`)
     - `Page Blocks` (`z = COVER_T..COVER_T + stack`)
     - `Raised 3D Physical Passport Card` (`+0.015` above Page 1, only visible on Spread 1 Left!)
     - `40-Segment Curling Leaf` (`+0.026` arch clearance above top stack, strictly clear of spine barrel & Passport card!)
     - `3 Realistic Paper Divider Tabs` positioned cleanly along non-overlapping `X` slots (`slotX` shifted clear of spine barrel `x >= 0.42`) and tucked cleanly at non-intersecting Z planes strictly behind the top edge of their respective spread sheets — ZERO clipping through the Passport or dark spine barrel!
3. **Darker, Heavily-Aged Raised 3D Physical Passport Card Stuck Onto Page 1:**
   - Build the **Developer Passport** as an **ACTUAL SEPARATE RAISED 3D CARD MESH** (`BoxGeometry(cardW, cardH, 0.016)` sitting slightly proud above Page 1's cream graph paper, tilted gently **`-0.8°`** for tactile handmade realism) with:
     - A soft baked paper **drop-shadow decal** underneath the card onto Page 1's white graph grid!
     - **4 tiny vintage dark-navy/kraft photo-mount corner pockets** (or two small translucent archival tape strips) physically holding the Passport card onto Page 1!
   - Paint the Passport card in **noticeably darker, deeply aged vintage parchment/manila cardstock** (`#D5BC8E` center → `#BFA170` darkened worn edges, rich organic paper fiber grain, subtle vintage speckles/foxing, faint diagonal paper crease marks, worn double-line security guilloché border, crisp dark charcoal typography `#181A1F`, real portrait `/assets/profile/jendrick-profile-4x5.webp`, and bold high-contrast ink stamps)!
4. **Realistic Archival Paper Divider Tabs (NOT Raw Flat HTML Rectangles!):**
   - Replace the bright flat rounded-rect tabs with **custom die-cut trapezoidal binder divider tabs** (`ShapeGeometry` / `ExtrudeGeometry` with softly sloped shoulders and thin `0.006` cardstock depth!).
   - Texture each tab with **muted archival dyed cardstock** (weathered oxblood `#7A3631`, dusty slate-indigo `#304868`, muted sage-olive `#385746`), authentic fibrous paper tooth, subtle inked edge wear & top fold crease, soft shadow line where the tab emerges from the page block, and crisp vintage stamped monospace lettering (`01 PASSPORT`, `02 UI · FE`, `03 QA · SYS` or `Passport & Diary`, `UI & Front-End`, `QA & Systems` in slightly warm cream `#EFE6D4` ink) — looking 100% like real physical cardstock tabs!
5. **Closer Book Camera Zoom + `1280×1700` Crisp High-Contrast Typography:**
   - Zoom the Act 3 Book camera **~18% closer** so the opened 2-page spread fills **`~84–88%`** of the viewport width cleanly (still revealing the angled scratched Newspaper corner tucked under the left cover and at least one crumpled paper wad peeking bottom-right!).
   - Upgrade each book page canvas to **`1280×1700`** (`2560×1700` spread, `maxAnisotropy`), darken body ink to deep crisp archival charcoal (`#16191F` titles, `#252B33` body — zero washed-out pale gray!), and bump Diary & Toolkit body text sizes **+18–22%** so every word is razor-sharp!
6. **Physical Stamp-Slam Animation on Diary Page + Static 3D Vintage Rubber Stamper Decor (`book-3d.js`):**
   - **Stamp-Slam Animation:** Clicking any Passport seal on the left card (or matching Diary row on the right page) triggers a punchy **`~240ms` physical rubber-stamp slam animation** directly on that Diary slot on the 3D right page (`scale: 1.55 → 0.96 → 1.00`, `opacity: 0.15 → 1.0`, crisp rotational settle + brief subtle ink-impact pulse, updating the 3D right-page canvas cleanly during the 240ms burst and settling immediately back to `0 FPS` sleep; instant snap under `prefers-reduced-motion: reduce`)!
   - **Static 3D Wooden Rubber Stamper Decor:** Build a charming, static low-poly **3D vintage wooden-handle rubber stamper** (turned walnut/cherry grip knob, brass collar ferrule, beveled wooden base block, dark crimson/charcoal rubber die pad + soft baked shadow decal, optionally paired with a tiny closed tin ink pad) resting peacefully on the walnut desk **just outside the right fore-edge of the Field Notebook** (positioned cleanly clear of the open right cover, crumpled wads, and clipboard — visible right beside the right edge of the opened book in Act 3 and in the Overhead Desk Hub!).

---

## 6. ACT 4 CRAFT UPGRADES (`act4-3d.js`, `world-scene.js`)

1. **Both Clipboard AND Crumpled Wads Clickable From Act 3 (or Hub) to Focus Act 4:**
   - Make raycast clicks on **either the peeking 3D Wooden Clipboard OR any of the 4 Crumpled Wads** smoothly glide `targetScroll` straight to Act 4 (`S = 0.855`)!
2. **Natural Auto-Rolling Crumpled Wad Guarantee Back Near Book Corner:**
   - Whenever transitioning backward from Act 4 toward Act 3 (`S` crosses below `0.78` or `focusStation('notebook')` is called from `scrapbook`):
     - Check whether at least 1 of the 4 wads currently sits inside the Act 3 bottom-right peek radius (near `(BOOK_PEEK_WAD_X, BOOK_PEEK_WAD_Z)`).
     - If the visitor previously pushed all 4 wads away out of sight, pick the nearest wad and apply a **natural gentle rolling physics impulse** (rolling across the walnut wood with realistic quaternion tumble and settling naturally right inside the Act 3 bottom-right peek corner!) so the Book scene ALWAYS shows at least one crumpled paper invitingly nearby!
3. **Genuine Multi-Stage Vertex-Deformed Paper Uncrumpling (`act4-3d.js`):**
   - Subdivide the unfolding draft paper mesh (`PlaneGeometry(SHEET_W, SHEET_H, 12, 14)`) and animate its **actual vertex positions** across `unfoldProgress ∈ [0, 1]`:
     - At `t = 0`: crumpled 3D accordion/star pocket clustered at the clicked wad's exact world position (inward-folded corners, crinkled high-Z ridges, compressed footprint).
     - `t ∈ [0.0, 0.55]`: core folds expand outward organically while outer corners stay curled upward toward the camera (`+Z`).
     - `t ∈ [0.55, 1.0]`: the 4 corners uncurl asynchronously (staggered per-corner spring ease!) down onto the desk plane into the lightly creased readable paper sheet, updating `computeVertexNormals()` each active frame so the warm lamp highlight ripples authentically across the uncrumpling paper folds!
4. **Even Bigger Empty 3D Wooden Clipboard (Allowed to Overhang Front-Right Desk Edge Slightly!):**
   - Scale the empty wooden clipboard up generously to **`BOARD_W = 3.05, BOARD_H = 3.75, BOARD_DEPTH = 0.058`**, positioned cleanly around `(X = -1.55, Z = +4.48, rotY ≈ -0.09 rad)` so its top-right corner boldly overhangs the front walnut edge (`Z = +5.7`) slightly with realistic depth over the dark room floor!
   - Scale the **4 separate draggable & 3D-stackable taped experiment papers** (`Sandbox`, `Cyber Defender`, `DevPath`, `Enuhri Art Gallery`) proportionally larger (**`PAPER_W = 1.24, PAPER_H = 1.50`**, `900×1100` crisp `CanvasTexture` each) so thumbnails, titles, summaries, and `Open ↗` / `GitHub` pills read crisply and stack comfortably in 3D!

---

## 7. ACT 5 CRAFT UPGRADES (`act5-3d.js`, `world-scene.js`)

1. **Slightly Tilted Airmail Envelope + Centered Act 5 Camera:**
   - Give the 3D Striped Hinged Airmail Envelope a natural tabletop tilt (**`ENV_ROT_Y = -0.12` rad ≈ `-7°`** around its desk normal) and **center the Act 5 initial camera directly on the tilted Envelope** (with the 3D Print Kiosk & Newspaper masthead still comfortably peeking in the upper-left corner of the viewport so the closed loop stays unmistakable!).
2. **Replace Bulky `"Copy email"` Button With a Clean Inline Copy SVG Icon:**
   - Remove the dark `[ Copy email ]` pill button from the 3D envelope stationery completely!
   - Render a clean, crisp **two-overlapping-sheets Copy SVG icon** (drawn neatly with crisp vector strokes right beside `conicondejendrick@gmail.com` on the 3D stationery canvas, with a subtle hover ring on UV hover and clean **emerald checkmark ✓** morph when clicked — while still slamming the physical crimson/cobalt **`MANILA · COPIED ✓`** ink cancellation postmark onto the envelope corner!).
   - Keep an invisible `>= 44×44` accessible `<button aria-label="Copy email address">` hit-target aligned right over the inline Copy icon.
3. **360° Scroll Loop From BOTH Mail AND Bottom of Panned 3D Résumé:**
   - Verified in Section 4 above: scrolling past the end of Mail OR scrolling down past the very bottom of the unfolded/panned 3D Résumé smoothly loops back to **Act 1 (`Printer`)** with the `1.45s` cinematic glide & connected paper retraction!

---

## 8. MANDATORY PASS 4A VERIFICATION GATE (HEADLESS CHROMIUM)

Run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath/tests/validate_graph.mjs` (`283/283`) + `devpath/tests/test_graph_engine.mjs` (`24/24`), and execute a headless Chromium QA suite verifying:
1. **Room, Bigger CRT, Bigger Chair & Front-On Act 1 Framing:**
   - Assert CRT scale `>= 1.45`, CRT `Z >= +0.30` (moved closer to chair), Chair scale `>= 1.50`.
   - In Act 1: assert Printer screen is near-front-on & centered-left, AND the bigger CRT + framed Manila room wall are visibly inside the right background viewport!
2. **Closer Act 2 Newspaper & Connected Retraction Loop:**
   - Assert 3D Newspaper projected screen width at `1440×900` is **`>= 880px`** (`~61–68%` viewport width, significantly closer than Pass 3's ~`600px`!).
   - Trigger Return-to-Printer loop from Act 5 → assert smooth multi-frame retraction (`extrudeAmt` smoothly drops `1.0 → 0.05` during the `~1.45s` glide) and settles back at Act 1 `READY · TAP TO PRINT`!
3. **Direct Scroll-Scrubbed 3D Choreography Proof (Mid-Flip Hang!):**
   - Scrub `worldScroll` via wheel events to `S ≈ 0.36` (halfway between Act 2 and Spread 1) and wait `400ms` → assert **`0.35 <= openProgress <= 0.65`** (3D hardcover literally hangs half-open in mid-air without snapping away!).
   - Scrub to `S ≈ 0.515` → assert 40-segment 3D leaf hangs mid-curl (`0.30 <= leaf1T <= 0.70`) with continuous non-jumping block thickness!
   - Scrub continuously `S: 0.73 → 0.83` (Book → Act 4) and `0.88 → 0.96` (Act 4 → Act 5) → assert smooth camera interpolation at intermediate values!
4. **Physically Accurate Book Overhaul, Stamp Slam & 3D Stamper Proof:**
   - Assert `COVER_W >= 2.10`, `COVER_H >= 2.82`, `PAGE_W <= 1.94`, `PAGE_H <= 2.56` (`COVER_H - PAGE_H >= 0.28`), raised 3D Passport card mesh present (`passportCardMesh.position.z > pageSurfaceZ`), 3 trapezoidal archival cardstock divider tab meshes present with zero spine/passport intersection, and opened Book spread fills **`>= 80%`** of `1440×900` width!
   - Assert static **3D wooden rubber stamper mesh** sits outside the right fore-edge of the book and projects inside the Act 3 viewport without clipping the cover/wads; clicking a Passport seal triggers the `~240ms` slam animation (`stampAnimActive === true` mid-slam, settling cleanly to `stampAnimActive === false` and `stampVersion++`)!
5. **Act 4 Bigger Overhanging Clipboard, Click-to-Focus, Wad Auto-Roll & Origami Unfold Proof:**
   - Assert Clipboard `boardW >= 3.00`, `boardH >= 3.70`, clickable from Act 3 to focus Act 4, and 3D paper stacking (`worldY` strictly increases on top paper!).
   - Push all 4 wads far away from Book corner in Act 4, then transition back to Act 3 → assert **at least 1 wad naturally rolls back into the Act 3 bottom-right peek zone (`inAct3PeekZone === true`)**!
   - Click a wad → assert vertex-deformed 12×14 sheet exhibits real non-flat 3D corner curl during `unfoldProgress ≈ 0.35` (`maxVertexZ > 0.08`) before flattening cleanly!
6. **Act 5 Centered Tilted Mail, Inline Copy SVG Icon & Full Scroll Loop From Bottom of Panned Résumé:**
   - Assert Envelope `|rotY| >= 0.08`, Envelope screen center sits within `±140px` of viewport horizontal center (`720px` at `1440×900`) while 3D Printer stays inside viewport!
   - Assert `"Copy email"` dark pill button is removed and replaced with the inline Copy SVG icon hit-target (`copy-email`), stamping `MANILA · COPIED ✓` on click!
   - Unfold big 3D Résumé, wheel-pan all the way to the bottom, then dispatch sustained downward wheel → assert it **smoothly loops back to Act 1 (`kiosk`) with paper retraction**!
7. **Zero-Pop, 60+ FPS & Responsive Matrix:**
   - `shadowMap.enabled === false`, `0` visible DOM slabs over WebGL, `0` forbidden CSS filters, `0` console/page/HTTP `>= 400` errors, `0px` horizontal overflow across `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`, `/?entry=0`, and `/explore/`.
8. **Visual Screenshot Inspection Required (Inspect EVERY ONE of all 11 PNGs):**
   - `01-act1-front-printer-bigger-crt-room-1440.png` (Hero front-on Printer angled gently from left so bigger CRT peeks right!)
   - `02-act2-closer-crisp-newspaper-1440.png` (Much closer, effortlessly readable 3D Newspaper!)
   - `03-act2-to-act3-half-flipped-book-midair-1440.png` (Scroll-scrubbed 3D book cover literally hanging half-open at ~-90°!)
   - `04-act3-raised-aged-passport-paper-tabs-1440.png` (Zoomed-in crisp Spread 1 w/ dark raised physical Passport card + corner mounts, realistic trapezoidal paper tabs, true navy hardcover overhang all around, stamped Diary entry, static 3D wooden rubber stamper decor outside right edge, and peeking wad bottom-right!)
   - `05-act3-toolkits-sharp-text-no-clip-1440.png` (Crisp Spread 2 Toolkits with zero tab/spine clipping & zero page height overflow!)
   - `06-act4-bigger-overhanging-clipboard-4-taped-1440.png` (Bigger empty clipboard subtly overhanging front-right desk edge w/ 4 larger stackable taped papers!)
   - `07-act4-mid-uncrumple-3d-origami-wad-1440.png` (Mid-unfold vertex-deformed 3D crumpled paper sheet uncurling naturally!)
   - `08-act5-centered-tilted-mail-copy-svg-printer-1440.png` (Centered tilted Airmail envelope w/ clean Copy SVG icon + peeking Printer upper-left!)
   - `09-act5-big-resume-and-rewind-loop-1440.png` (Mid-retraction return-to-Printer capture showing Newspaper pulling smoothly back into Printer mouth!)
   - `10-widescreen-hub-bigger-crt-and-chair-1440.png` (Overhead Hub showing 1.5× bigger CRT moved down toward 1.55× bigger human-scale Chair & bigger overhanging Clipboard!)
   - `11-mobile-390-and-320.png`

---

## 9. Commit, Push & Handoff Format
- Delete all temporary scratch scripts/PNGs outside the worktree before committing.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): pass 4a scroll-scrubbed 3D choreography, paper retraction loop, raised aged passport book, bigger CRT/chair/clipboard, and centered tilted mail`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA proof across all 7 gates, visual inspection notes for all 11 captures, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain untouched.

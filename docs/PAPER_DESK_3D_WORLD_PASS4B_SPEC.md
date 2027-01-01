# Paper Desk 3D World — Pass 4B Specification (Moody Lamp Focus, Zero-Lag 3D Scratching, Authentic Press Newspaper & Image Hover-Zoom, Zero-Twitch Bound Spine & Real 3D Stamp Slam, Center-Screen 3D Paper Inspect Mode, Physical Prop Collision Walls, Stacked Mail, Smooth Résumé Refold & Interactive Orbit/Zoom Desk Hub)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (verify clean base HEAD `98f4ad3` + this spec commit; PR #28; do NOT merge or deploy production)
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
  - `renderer.shadowMap.enabled = false`, `dpr <= 1.5`, **ZERO** visible HTML DOM slabs over WebGL, **ZERO** CSS `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence`, **ZERO `getImageData()` readbacks during scratching**, `0 FPS` idle sleep when settled.

---

## 0. Mandatory Skills to Load Before Editing

Read from `C:\Users\Jendrick\.gemini\config\skills\`:
1. `build-threejs-scroll-worlds` (`SKILL.md` + `references/realtime-architecture.md`)
2. `build-readable-3d-books` (`SKILL.md` + `scripts/turn-leaf.mjs`)
3. `3d-paper-material` (`SKILL.md`)
4. `spatial-3d-paper-director` (`SKILL.md` + `references/*.md`)
5. `threejs-materials`, `threejs-lighting`, `threejs-fundamentals`

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 4B)

- **`lighting-world-camera`** → owns `experiments/paper-desk/room-3d.js`, `experiments/paper-desk/world-scene.js`, and `experiments/paper-desk/kiosk-scene.js` *(Act 1 moody lamp aimed toward Printer/camera darkening the CRT side; remove Printer cursor-follow motion completely; fix Newspaper tray-lip clipping + zoom Newspaper closer + editorial ink-printed press links + remove project-image tape + `1.5s` hover-to-zoom camera on project images; **ZERO-LAG 60 FPS scratching** via 3 dedicated `512×128` overlay foil meshes + O(1) 32×8 bit-grid + rAF-coalesced upload; smooth `760ms` camera flights between EVERY station and Desk Hub both ways; closer interactive Desk Hub w/ wheel zoom & drag angle tilt; bidirectional reverse scroll from Act 1 Printer back to Act 5 Mail after first loop; smooth Résumé fold-back before leaving Act 5; Act 4 straight-edge pen/ruler prop placement & Act 5 stacked mail peek framing)*.
- **`book-act4-act5-craft`** → owns `experiments/paper-desk/book-3d.js`, `experiments/paper-desk/act4-3d.js`, and `experiments/paper-desk/act5-3d.js` *(delete ALL 3 top bookmark tab markers; remove highlight circle behind clicked Passport seals; add unmistakable **3D dropping/squishing rubber-stamp impact plane** on right Diary page [`380ms` drop → squish/pulse → bake]; eliminate page-flip twitch & hollow center gap by hinging left block, right block, and curling leaf strictly on `x = 0` with continuous bound center spine crease; Act 4 **Center-Screen 3D Paper Inspect Mode** w/ cursor-following ±7° tilt for BOTH unfolded crumpled sheets [2nd click] and clipboard papers [single click], click-again/outside returns smoothly; **ONE unique masking tape strip** per clipboard paper in distinct handmade positions; limit Act 3 wad roll-in strictly to the zone **above the ink pad & stamper** and roll back to `preBookPos` when returning to Act 4; replace invisible Act 4 bounding box with **real physical collision walls** against Notebook, straight-edge Pen/Ruler props, Stacked Mail, and Clipboard; Act 5 **messy 3-envelope mail stack** w/ main Airmail on top peeking into Act 4 top-left red zone + clean `refoldSmooth()` Promise/callback hook)*.
- **`controls-and-a11y`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js` *(wire bidirectional Act 1 reverse scroll to Mail after first loop, Desk Hub wheel-zoom & drag-angle hint copy, Esc/click-outside dismissal for 3D Paper Inspect Mode, remove deleted bookmark tab hit-targets, ensure smooth Hub entry/exit never snaps through `worldScroll`, keep `390/320` mobile & `prefers-reduced-motion` clean)*.
- **`qa-verifier`** → read-only Chromium verification asserting every single gate in Section 8 and visually inspecting all 12 PNG captures.

---

## 2. ACT 1 LIGHTING, DARKER CRT SIDE & ROCK-SOLID PRINTER (`room-3d.js`, `world-scene.js`, `kiosk-scene.js`)

1. **Aim Desk Lamp Toward Printer / Camera, Darkening the CRT Side:**
   - Rotate the articulated brass desk lamp shade & head (`room-3d.js`) so its warm cone aims directly **toward the front of the Print Kiosk & slightly toward the camera** (casting a focused dramatic warm amber pool on the Print Kiosk face, deckled paper lip, and nearby walnut wood!).
   - Dial down the right-wall bounce light (`wallBounceLight` intensity reduced by ~65–70%) and ambient fill so the **right/CRT side of the room falls into moody late-night charcoal shadow** (keeping the CRT's dark emerald screen softly legible without its bright beige cabinet stealing focus from the Printer!).
2. **Stop Printer From Moving With Cursor:**
   - Remove all idle cursor-follow rotation / tilt (`kioskRig.setIdleTilt(0, 0)` permanently, zero pointer-NDC rotation on `kioskRig.group` or `camera` in Act 1!). The heavy desktop Print Kiosk sits 100% planted and solid on the walnut table.

---

## 3. ACT 2 NEWSPAPER CRAFT, ZERO-LAG 60 FPS SCRATCHING & 1.5s IMAGE HOVER-ZOOM (`world-scene.js`, `kiosk-scene.js`)

1. **Fix Top-of-Newspaper Clipping Inside Printer Tray:**
   - Ensure `PAPER_W` is cleanly narrower than the inner dark metal feed slot aperture on `kioskRig` so zero cream paper clips through the left/right metal tray brackets or outer bezel lip!
   - Shift the top rule & `MANILA · VOL. 04 / The Daily Enuhri` masthead down cleanly clear of the horizontal tray exit lip so the paper emerges seamlessly from inside the dark slot throat with zero clipping!
2. **Zoom Slightly Closer + Authentic Newspaper-Printed Links + Zero Tape on Project Images:**
   - Zoom Act 2 aerial camera ~`8–10%` closer (`broadsheet fills ~72–76%` of `1440px` width ≈ `1040–1095px`, keeping crisp legibility!).
   - **Remove HTML-wrapper button boxes** (`[ View repository ]`, `[ Launch Live App ]` rounded pill frames): redraw them as **authentic ink-printed broadsheet editorial press links** (e.g., classic ink double-rule / bold archival serif/mono press cross-references like `■ LAUNCH LIVE APP ↗` and `VIEW REPOSITORY ↗` set in crisp editorial hairline rules / woodcut newsprint ink — subtle ink-underline/fill accent on hover, zero rounded web-app button wrappers!).
   - **Remove the masking tape strips** from all 3 Newspaper project screenshots (`Kuro`, `UDM-RADAR`, `StudyQuest`) — keep clean crisp ink-ruled editorial photo borders!
3. **1.5-Second Hover-to-Zoom on Project Images:**
   - Track continuous pointer hover over any of the 3 Newspaper project image rectangles (`Kuro`, `UDM-RADAR`, `StudyQuest`) while `activeStation === 'newspaper'`, `printMode === 'done'`, and not scrolling or scratching.
   - After **`1.50 seconds`** (`1500ms`) of steady hover on a project image, smoothly zoom & glide the 3D camera closer onto that project image (`~1.55×` closer focal zoom centered on the screenshot plate, `~420ms` ease-out cubic!).
   - Moving the pointer outside that project image (or starting a wheel scroll / scratch) immediately cancels the timer and smoothly eases the camera right back to the normal Act 2 Newspaper view!
4. **CRITICAL PERFORMANCE FIX — ZERO-LAG 60 FPS SCRATCHING (ELIMINATE `getImageData` & 12 MB TEXTURE RE-UPLOADS!):**
   - **Root cause in `98f4ad3`:** Scratching called `getImageData()` on mousemove AND re-composited + re-uploaded an entire `1536×1920` (11.8 MB) mipmapped canvas texture on every pointermove!
   - **Mandatory Architecture Fix:**
     - Paint the static `"How It Was Built"` 3-column insight text permanently onto the base `1536×1920` Newspaper canvas (NEVER re-uploaded during scratching!).
     - Place **3 separate lightweight 3D Foil Quad Meshes** (`512×128` `CanvasTexture` each — **0.25 MB**, `48×` smaller!, `tex.generateMipmaps = false`, `tex.minFilter = THREE.LinearFilter`, `tex.magFilter = THREE.LinearFilter`) floating `+0.002` cleanly above the 3 `"How It Was Built"` boxes!
     - Track cleared percentage with an **O(1) `32×8` (`256`-cell) `Uint8Array` grid** updated directly inside `stampCoinCluster()` — **ZERO `ctx.getImageData()` calls EVER!**
     - Coalesce `foilTex.needsUpdate = true` strictly to **at most ONCE per `requestAnimationFrame`** via a dirty flag (never per raw `pointermove` burst)!
     - Auto-reveal cleanly fades/hides that foil mesh at `>= 48%` (or on `Quick reveal`). Result: **locked 60+ FPS zero-lag coin scratching!**

---

## 4. ACT 3 BOOK PERFECTION — ZERO TABS, REAL 3D STAMP SLAM, ZERO TWITCH & BOUND SPINE (`book-3d.js`)

1. **Remove ALL Bookmark Tab Markers Altogether:**
   - Completely remove all 3 top divider tabs (`01 PASSPORT`, `02 UI · FE`, `03 QA · SYS`) and their meshes/hit-targets so the hardcover notebook silhouette is 100% pure and uncluttered! *(Bottom corner page-turn buttons & direct scroll-scrubbing still navigate Spreads 1–3 seamlessly.)*
2. **Remove Selection Highlight Circle Behind Clicked Passport Seals + Unmistakable 3D Right-Page Stamp Slam Animation:**
   - Remove the pale cream circular highlight halo (`isSelected` glow) behind clicked seals on the Passport card!
   - Build a **dedicated 3D Animated Ink Stamp Mesh** (`PlaneGeometry` carrying the crisp `PASSED` / `PENDING` rubber-stamp graphic with alpha transparency) positioned directly over the clicked Diary row slot on the 3D right page, running a punchy **`380ms` physical stamp-slam animation**:
     - **`0 → 160ms` (Drop-In):** Drops physically downward from **`z = +0.34`** onto the page surface (`scale: 1.75 → 0.94`, slight rotation snap `-10° → targetAngle`, `opacity: 0.25 → 1.0`, ease-in-quad impact!).
     - **`160 → 270ms` (Impact Squish & Ink Ring Pulse):** Crisp rubber squish rebound (`scale: 0.94 → 1.04 → 1.00`) + brief subtle expanding ink-impact halo ring on the paper!
     - **`270 → 380ms` (Bake & Sleep):** Permanently paints the verified stamp onto the right Diary page `CanvasTexture` ONCE (`tex.needsUpdate = true`), hides the 3D animation plane, and returns immediately to `0 FPS` idle sleep!
   - Guarantee `world-scene.js` runs `book3D.update(dt, nowMs)` continuously whenever `stampAnimActive === true`!
3. **Eliminate Page-Flip Twitch & Hollow Center Spine Gap Completely:**
   - **Root cause in `98f4ad3`:** `leftBlockMesh` (`-GUTTER_INSET`) and `rightBlockMesh` (`+GUTTER_INSET`) left a visible dark `2 * GUTTER_INSET` gap down the center, AND `leafGroup` hinged at `+GUTTER_INSET` instead of `0` — causing every flipped leaf to snap/twitch leftward by `2 * GUTTER_INSET` at `t = 1.0`!
   - **Exact Geometric Fix:**
     - Hinge **`leftBlockMesh` inner edge, `rightBlockMesh` inner edge, AND `leafGroup` pivot STRICTLY at `x = 0.000`** (`GUTTER_INSET = 0`) so a turning leaf sweeps seamlessly from `[0, +PAGE_W]` to `[-PAGE_W, 0]` and lands **pixel-exact** on top of `leftBlockMesh` with **ZERO horizontal jump or twitch!**
     - Add a **continuous physical stitched center binding valley strip** (curved cream paper gutter crease + subtle stitched signature shadow bridging `x ∈ [-0.035, +0.035]` right down `x = 0`) so all 3 spreads visibly connect cleanly at the center spine with **ZERO hollow gap!**

---

## 5. ACT 4 — CENTER-SCREEN 3D PAPER INSPECT MODE, SINGLE UNIQUE TAPE, BOUNDED WAD ROLL-BACK & PHYSICAL PROP COLLISION WALLS (`act4-3d.js`, `room-3d.js`, `world-scene.js`)

1. **Tighter Wad Peek Range (Above Stamper Only!) + Roll Back to Original Spot When Returning to Act 4:**
   - When returning from Act 4 to Act 3 (`Book`), if no crumpled wad sits inside the Act 3 peek zone, roll ONE wad ONLY up to the clean **open wood zone strictly ABOVE the ink pad & wooden stamper** (NEVER below the stamper!).
   - Record that wad's exact **`preBookPos`** before rolling it into the peek spot, AND when the visitor transitions **back from Act 3 (`Book`) to Act 4 (`Clipboard`)**, smoothly roll that wad **right back to its `preBookPos`** in the Act 4 cluster!
2. **Center-Screen 3D Paper Inspect Mode (With Cursor-Following 3D Tilt!) for BOTH Unfolded Crumpled Papers & Clipboard Papers:**
   - Zoom Act 4 slightly closer overall so the board and wads frame crisply.
   - **Crumpled Paper Flow:**
     - **Click #1 on 3D crumpled wad:** Uncrumples organically (`12×14` vertex-deformed sheet) onto the walnut desk.
     - **Click #2 on the unfolded sheet** (anywhere outside `View repository` / `Refold`): smoothly **lifts & floats that real 3D creased sheet straight to the center of the camera viewport, much closer to the lens (`~60–68%` viewport height, effortlessly readable!)** over a subtle darkening vignette!
   - **Clipboard Taped Paper Flow:**
     - **Drag (`>= 7px`):** Still peels, lifts, moves anywhere on the big empty clipboard, and **physically 3D-stacks** on top of other sheets!
     - **Single Click (`< 7px`, outside `Open ↗` / `GitHub`):** Smoothly **lifts & floats that real 3D taped sheet straight to the center of the camera viewport, much closer to the lens** (`~60–68%` viewport height) with its single masking tape strip still clinging naturally to it!
   - **Cursor-Following 3D Tilt & Easy Dismiss:**
     - While ANY sheet (crumpled OR clipboard) is in Center-Screen Inspect Mode, gently tilt its 3D pitch & yaw (**`±7°` damped spring**) following pointer position so warm studio lamp light glides organically across the paper surface!
     - `Open ↗`, `GitHub`, `View repository`, and `Refold` work cleanly right inside Inspect Mode!
     - **Clicking the paper body again OR clicking anywhere outside it OR pressing `Esc`** smoothly floats the 3D sheet right back down to its exact original desk/clipboard position & stack elevation!
     - Scroll wheel is cleanly paused while Inspect Mode is open (no accidental scene drift while reading!).
3. **ONE Unique Masking Tape Strip Per Clipboard Paper:**
   - Replace the twin identical top-left/top-right tapes with **ONE single masking tape strip per paper**, uniquely positioned & angled for handmade authenticity:
     - `01 Sandbox`: top-center strip, `-3°`
     - `02 Cyber Defender`: diagonal across **top-right corner**, `+28°`
     - `03 DevPath`: diagonal across **top-left corner**, `-24°`
     - `04 Enuhri Art Gallery`: slightly off-center top-right, `+6°`
4. **Physical Desk-Prop Borders + Messy Stacked Mail Peeking at Top-Left of Act 4 (Zero Invisible Box Barrier!):**
   - **Straight-Edge Desk Props (Blue-Circle Zone — Left of Wads / Above Opened Notebook):** Place a realistic **3D brushed-steel drafting ruler & matte-black fountain pen / wooden pencil** resting cleanly on the walnut desk along the open edge above the Notebook & left of the crumpled wads!
   - **Messy 3-Envelope Stacked Mail Peeking Into Act 4 Top-Left (Red-Circle Zone):** Upgrade Act 5's Mail into a **tactile messy 3-letter stack** (2 slightly askew vintage kraft/cream sealed letters underneath + our main striped hinged **Airmail Envelope sitting right on top**!), and adjust its position/tilt slightly toward Act 4 so a **crisp red/blue striped corner of the mail stack visibly peeks right into the upper-left red zone of the Act 4 viewport** — **clickable directly from Act 4 to fly to Act 5!**
   - **Real Physical Prop Colliders (Delete Invisible Floating Barrier!):** Replace the arbitrary rectangular invisible wad clamp with **real 2D OBB/segment collision walls matching the physical edges of the Opened Notebook, the Straight-Edge Ruler/Pen props (blue zone), the Messy Mail Stack (red zone), and the Big Wooden Clipboard** (plus a generous outer desk safety clamp only at the actual walnut table rim!). Flicking a crumpled paper physically **bounces it cleanly off the ruler/pen, clipboard wood, notebook cover, and mail stack!**

---

## 6. ACT 5 SMOOTH RÉSUMÉ FOLD-BACK & BIDIRECTIONAL LOOP (`act5-3d.js`, `world-scene.js`)

1. **Smooth 3D Résumé Refold Before Leaving Act 5 (Never Disappears Instantly!):**
   - Whenever transitioning out of Act 5 (via scroll loop-back to Act 1 Printer, reverse scroll to Act 4, clicking step pills `01–04`, clicking the peeking Printer, or opening Desk Hub) while the big 3D Résumé is unfolded or unfolding:
     - **NEVER hide or snap-delete the Résumé!**
     - Trigger the real reverse 3D quarter-fold sequence (**`unfolded → refoldY → refoldX → slide back into envelope pocket`** over ~`520–620ms`, or smoothly paired with the first half of the `1.55s` Return-to-Printer glide!) so you literally watch the big crisp 3D Résumé fold neatly back into the envelope before/while the camera glides away!
2. **Bidirectional Full Loop After First Loop (Scroll Back From Act 1 Printer → Act 5 Mail!):**
   - Track `hasCompletedLoop` (becomes `true` once the visitor has printed and returned/looped back to Act 1 at least once, or after printing once).
   - While at Act 1 (`kiosk`) with `hasCompletedLoop === true`:
     - Scrolling **DOWN** starts the Print Sequence cleanly as usual (`Act 1 → Act 2`).
     - Scrolling **UP** past a brief intentional threshold smoothly **glides the camera backward straight into Act 5 (`Mail`, `S = 0.985`, restoring the printed Newspaper cleanly on the desk!)** — completing a true **two-way 360° loop!**

---

## 7. SMOOTH DESK HUB TRANSITIONS FROM ALL STATIONS + INTERACTIVE ZOOM & GRAB-ANGLE HUB (`world-scene.js`, `main.js`)

1. **Smooth `760ms` 3D Camera Pan & Zoom Between EVERY Station (01–05) and Overhead Desk Hub — Both Ways!**
   - Fix the bug where entering/exiting Desk Hub from Acts 2, 3, 4, or 5 jumped abruptly instead of smoothly panning & zooming like Act 1!
   - Entering Desk Hub from ANY station (`kiosk`, `newspaper`, `notebook`, `scrapbook`, `contact`) captures the exact live `camPos`, `camTarget`, `camUp`, and `camFov` and runs a continuous **`760ms` cubic ease-in-out `startCameraFlight` up into the Overhead Desk Hub** (and clicking `Resume Station` or any station in the Hub runs a matching **`760ms` smooth 3D dive-in flight** back down onto that exact station's `worldScroll` pose!).
2. **Closer Interactive Desk Hub (Scroll Zoom + Grab-to-Tilt Angle!):**
   - Start Overhead Desk Hub zoomed **`~14–16%` closer** so the full rectangular walnut desk, Playground, 5-act loop, CRT + Keyboard, and Chair fill the screen boldly.
   - **Scroll-to-Zoom Inside Hub:** Mouse wheel inside Desk Hub smoothly adjusts `hubZoom ∈ [0.58, 1.25]` (`damped`, zero page scroll!) letting visitors zoom right down onto any desk zone or pull back to see the entire room.
   - **Grab-to-Orbit / Tilt Angle Inside Hub:** Pointer-drag (`>= 7px` on wood/room/background) smoothly adjusts lightweight clamped tabletop studio camera angles (`hubTiltX ∈ [-0.45, +0.45]` rad yaw/side-pan tilt, `hubTiltPitch ∈ [0.0, 0.58]` rad overhead-to-3/4 angle!) with gentle inertia — letting you admire the 3D depth of the Printer, CRT, Chair, Lamp, and Room from oblique studio angles! Clicking any station prop or `Resume Station` smoothly resets Hub orbit/zoom during the dive-in flight!

---

## 8. MANDATORY PASS 4B VERIFICATION GATE (HEADLESS CHROMIUM)

Run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath/tests/validate_graph.mjs` (`283/283`) + `devpath/tests/test_graph_engine.mjs` (`24/24`), and execute a headless Chromium QA suite verifying:
1. **Act 1 Moody Lamp Focus & Zero Cursor-Follow:**
   - Move mouse across full viewport in Act 1 → assert `kioskRig.group.rotation` and `camera.position` change **`0.000`**! Verify lamp points toward Printer/front & CRT side luminance is visibly moodier/darker than Printer face.
2. **Act 2 Zero-Clip Tray, Editorial Links, Zero Tape, `1.5s` Hover-Zoom & ZERO-LAG 60 FPS Scratching:**
   - Assert `0` `getImageData` calls during scratch strokes, dedicated 3D foil overlay meshes (`512×128`), and measure real scratch-drag frame loop p95 / delta showing smooth non-stalling updates!
   - Hover steadily over Kuro's Newspaper screenshot for `1.6s` → assert `hoverZoomActive === true` and `camY` drops cleanly (`camY < baseCamY - 0.5`), then move pointer away → returns smoothly to `baseCamY`!
   - Assert Newspaper projected width at `1440×900` is **`>= 1000px`**, zero tape strips on project images, and editorial printed links (no rounded HTML wrappers).
3. **Act 3 Zero Tabs, No Seal Highlight, Real 3D Stamp Slam & Zero Spine Gap / Twitch:**
   - Assert `bookmarkTabsCount === 0` (all top tabs removed!).
   - Click `udm-bsit` seal → assert **no selection halo drawn on Passport** AND the **3D animated stamp plane drops from `z > 0.15` → `0`** (`stampAnimActive === true` mid-slam → bakes onto right Diary page & sleeps!).
   - Scrub Leaf 1 from `0.0 → 0.99 → 1.0` → assert **`GUTTER_INSET === 0`**, center spine valley mesh exists at `x = 0`, and **zero horizontal jump (`deltaX === 0.000`)** between `p = 0.999` and `p = 1.0`!
4. **Act 4 Inspect Mode (Cursor Tilt), Single Unique Tape, Bounded Wad Roll-In/Roll-Back & Physical Prop Colliders:**
   - Assert each of the 4 clipboard papers has **exactly 1 masking tape strip** with distinct `(x, angle)` placements!
   - Click clipboard paper `sandbox` → assert `inspectMode.active === true`, paper floats to screen center (`>= 52%` viewport height!), moving mouse tilts its 3D rotation (`|rotX| + |rotY| > 0.02`), and clicking outside returns it smoothly to its exact original clipboard position!
   - Click wad `audiary` once (unfolds on desk) → click unfolded sheet a 2nd time → assert `inspectMode.active === true` centered & zoomed with cursor tilt, click outside returns cleanly!
   - Push wads away → go to Act 3 → assert 1 wad rolls ONLY into the **red-circle zone strictly above the ink pad & stamper** (`not below stamper!`) → return to Act 4 → assert that wad **rolls smoothly back to `preBookPos`**!
   - Assert straight-edge ruler/pen props sit in the blue-circle zone, messy 3-envelope mail stack peeks visibly into Act 4 top-left viewport (`mailPeekInAct4 === true`) and is clickable into Act 5, and flicking a wad toward the ruler/clipboard bounces off physical prop bounds!
5. **Act 5 Smooth Résumé Refold + Bidirectional Act 1 ↔ Act 5 Loop:**
   - Unfold big 3D Résumé, then trigger loop-back to Act 1 → assert `resumeStage` visibly transitions through **`refoldY → refoldX → refoldSlide`** (never snaps straight to `hidden`!), then retracts Newspaper back into Printer!
   - After completing 1 loop back to Act 1, dispatch upward wheel on Act 1 → assert it **smoothly glides backward to Act 5 (`contact`)**!
6. **Smooth Desk Hub Transitions From Every Station + Interactive Zoom & Grab-Tilt:**
   - Open Desk Hub from **Act 2, Act 3, Act 4, and Act 5** → assert **`cameraFlight` runs smoothly (`flightActive === true` at `150ms`)** BOTH entering AND exiting Hub!
   - Inside Desk Hub: dispatch wheel → assert `hubZoom` changes smoothly; drag on open wood → assert `hubTiltPitch / hubTiltYaw` changes smoothly (`> 0.05 rad`) with zero errors!
7. **Zero-Pop, Responsive & Zero-Regression Matrix:**
   - `shadowMap.enabled === false`, `0` visible DOM slabs over WebGL, `0` forbidden CSS filters, `0` console/page/HTTP `>= 400` errors, `0px` horizontal overflow across `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`, `/?entry=0`, and `/explore/`.
8. **Visual Screenshot Inspection Required (Inspect EVERY ONE of all 12 PNGs):**
   - `01-act1-moody-lamp-printer-focus-dark-crt-1440.png` (Warm lamp illuminating Printer front; CRT moody darker right background!)
   - `02-act2-closer-press-newspaper-clean-tray-no-tape-1440.png` (Zero tray clipping, editorial press links, zero image tape, closer zoom!)
   - `03-act2-project-image-hover-zoom-1440.png` (1.5s hover-zoom smoothly framing Kuro screenshot plate!)
   - `04-act3-book-no-tabs-bound-spine-3d-stamp-slam-1440.png` (Clean tab-free book, connected center spine crease, zero Passport seal highlight, stamped Diary entry, wad strictly ABOVE stamper!)
   - `05-act3-leaf-mid-curl-zero-gap-1440.png` (40-segment leaf mid-curl cleanly joined at `x = 0` with zero center gap!)
   - `06-act4-single-tapes-pen-ruler-stacked-mail-peek-1440.png` (1 unique tape per clipboard paper, straight-edge pen/ruler left of wads, messy 3-letter mail stack peeking upper-left!)
   - `07-act4-center-3d-inspect-clipboard-paper-tilted-1440.png` (Clicked clipboard sheet floating close in center screen with subtle cursor-following 3D tilt!)
   - `08-act4-center-3d-inspect-crumpled-sheet-tilted-1440.png` (2nd-clicked unfolded crumpled sheet floating close in center screen with cursor-following 3D tilt!)
   - `09-act5-stacked-tilted-mail-and-refold-mid-1440.png` (Messy 3-envelope stack w/ main Airmail on top + mid-refold capture of Résumé folding smoothly back!)
   - `10-hub-closer-and-angled-orbit-1440.png` (Interactive closer Overhead Desk Hub after drag-tilting to an oblique 3/4 studio angle!)
   - `11-hub-zoomed-in-detail-1440.png` (Interactive Desk Hub wheel-zoomed closer onto desk props!)
   - `12-mobile-390-and-320.png`

---

## 9. Commit, Push & Handoff Format
- Delete all scratch QA scripts/PNGs outside the worktree before committing.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): pass 4b moody lamp focus, 60fps scratch foil, bound spine & 3d stamp slam, center paper inspect mode, prop walls, stacked mail, and interactive hub`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA proof across all 7 gates, visual inspection notes for all 12 captures, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain untouched.

# Paper Desk Prototype — Iteration 4 Full Physical Realism Specification

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (strictly isolated):**
  - `experiments/paper-desk/kiosk-scene.js`
  - `experiments/paper-desk/paper-physics.js`
  - `experiments/paper-desk/desk-data.js`
  - `experiments/paper-desk/index.html`
  - `experiments/paper-desk/style.css`
  - `experiments/paper-desk/main.js`
- **Hard Exclusions (NEVER TOUCH):** `professional/**`, `explore/**`, `sandbox/**`, `art-gallery/**`, `cyberdefender/**`, `devpath/**`, `vercel.json`, `assets/**`, `README.md`, canonical `C:\Users\Jendrick\PORTFOLIO` (`main`), or `C:\Users\Jendrick\HACKATHON PROJECT`.
- **Stack & Anti-Slop Invariants:** Zero build step, zero new packages, zero external CDNs, zero emojis as UI icons, zero `transition: all`, zero `:hover { transform: translateY(...) }` edge-flicker traps, and **zero layout height reflow (`0px` delta)** on any scratch, stamp, page turn, or wad unfold.

---

## 0. Mandatory Skills to Load Before Editing

All skills below are already installed globally in `C:\Users\Jendrick\.gemini\config\skills\`:
1. **`spatial-3d-paper-director`** — read `SKILL.md` plus all 3 reference docs (`references/camera-handoff-math.md`, `references/book-and-fold-invariants.md`, `references/tabletop-framing-and-qa.md`).
2. **`build-readable-3d-books`** — read `SKILL.md` (binding anatomy, spine hinge, cover boards, endpapers, thickness transfer, mid-turn z-index).
3. **`3d-paper-material`** — read `SKILL.md` (organic torn edges, fiber fray, thickness, ink wicking, raking light).
4. **`design-motion-for-shot-transitions`** — read `SKILL.md` (4-corner surface registration & mandatory unblurred frame-stepping seam QA).
5. **`threejs-fundamentals`** — read `SKILL.md` (renderer alpha, tone mapping, clean disposal & idle sleep).

---

## 1. Recommended `/swarm` Disjoint File Ownership

If running with `/swarm`, keep file ownership strictly non-overlapping:
- **`kiosk-animator`** → owns `experiments/paper-desk/kiosk-scene.js` ONLY.
- **`physics-engineer`** → owns `experiments/paper-desk/paper-physics.js` and `experiments/paper-desk/desk-data.js` ONLY.
- **`desk-sculptor`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, and `experiments/paper-desk/main.js` ONLY.
- **`qa-verifier`** → read-only Chromium frame-sequence & multi-viewport verifier; reports defects back by owner name without editing runtime files.

---

## 2. ACT 1 → ACT 2: ZERO-SEAM MASTHEAD-ONLY LOCK → 1-FRAME SWAP → LIVE DOM PAN-OUT

### 2.1 Root Causes Eliminated from `e248d7a`
1. Full-fold framing exposed `Kuro` on canvas with 45–60px vertical text/photo drift vs live DOM (`kiosk-scene.js:317–588`).
2. Flat 3D paper top edge lacked the `18px` top deckle cut (`index.html:178` vs `kiosk-scene.js:354–408`).
3. PBR `MeshStandardMaterial` under `ACESFilmicToneMapping` (`exposure: 1.08`) looked visibly dimmer than unlit CSS `#F6F1E5` / `#181A1F`.
4. 3D cutting-mat plane drew ~`85px` cells + crosshairs + fog vs CSS `28px / 112px` gridlines.
5. Unhiding tall `#act-newspaper` injected a ~`17px` Windows scrollbar mid-fade, shifting `.sheet-wrap` left by `~8.5px`.
6. Hardcoded mobile target rect (`vw - 32`, `topY: 68`) mismatched `@media (max-width: 640px)` (`padding: 64px 10px`).
7. `180ms` alpha crossfade caused double-vision ghosting while `.kiosk-footer-bar` vanished abruptly.
8. At idle (`extrudeAmt = 0.09`), `marchPaperProfile()` let the hidden newsprint tail shoot **24cm straight out the back of the printer** (`z = -0.6656` behind `z = -0.425` plinth), `slotShade` (`y = 0.216, z = 0.415`) cut through the emerging paper (`y = 0.210, z = 0.390`), and the idle `rAF` loop burned 60 FPS continuously instead of sleeping.

### 2.2 Exact Implementation Spec (`kiosk-scene.js`, `main.js`, `style.css`)
1. **Scrollbar Stability & 3D Hardware Fixes:**
   - Add `html { scrollbar-gutter: stable; }` in `style.css` so scrollbars never shift horizontal center on act transitions.
   - In `kiosk-scene.js`: for `outDist < 0` in `marchPaperProfile(outDist)`, coil hidden paper vertices smoothly downward/back around an internal cavity roll (`z >= -0.25`) so **zero paper protrudes behind the plinth at idle or mid-extrusion** (`minZ >= -0.30`). Move `slotShade` behind `tearBarMesh` above `y = 0.235` so emerging paper passes cleanly underneath without Z-clipping.
   - **0 FPS Idle Sleep:** In idle mode, stop `rafId` once pointer smoothing (`smoothPX`, `smoothPY`, `smoothTwitch`) settles (`delta < 0.0005` and `!hoverPrint`); wake immediately on `pointermove`, `hoverPrint` change, `resize`, or `triggerPrint()`.
   - **CRT Glass Realism:** Give `#kiosk-screen-overlay` `border-radius: 14px`, deep top/side bezel inset shadow, and faint diagonal glass specular sheen.
   - **Optional Material Polish (P1):** Add a subtle `128×128` procedural roughness/bump ABS micro-grain canvas texture to `puttyMat`/`puttyTrimMat`, bevel the red `pressButton` slightly, and add subtle masthead ink lines to the 2D fallback `.fb-paper-lip`.
   - **Mobile `320px` CRT Target Guard:** Frame portrait kiosk closer on narrow widths, allow tapping anywhere on the CRT screen surface to trigger printing, and keep `Skip to Desk Hub` at `>= 44px` inside the unscaled footer bar on mobile (`<= 640px`).
2. **Pre-Measure Live DOM Masthead Metrics (`document.fonts.ready`):**
   - Expose a clean callback `getTargetMastheadMetrics()` from `main.js` that measures (using a temporary off-screen/visibility-hidden measurement if needed):
     - `B_w`: exact `#broadsheet-card` width (`Math.round(rect.width)` — e.g. `980px` desktop, `vw - 20` on `<= 640px`)
     - `P_top`: exact `.act-newspaper` `paddingTop` (`68px` desktop, `64px` on `<= 640px`)
     - `M_h`: exact masthead band height = `(.masthead-rule-bot bottom - #broadsheet-card top)` (`~285–296px` desktop, `~340px` at `390px`), plus exact top deckle height (`18px`) and exact CSS font sizes/line positions of `MANILA · VOL. 04`, `The Daily Enuhri`, and the 3-line subtitle.
   - Repaint `createNewspaperTexture` masthead (`y = 0..M_h`) directly from those measured live ratios AND alpha-cut the **exact top `18px` organic deckle silhouette** (`alphaTest: 0.5`) so the 3D paper's top silhouette is pixel-identical to live `.deckle-top`!
3. **Seamless Transparent WebGL Ground & Unlit Tone Match (Stage 3):**
   - Initialize `WebGLRenderer({ canvas, alpha: true, antialias: true })`. Keep `scene.background` / clear alpha opaque `#151A20` during Stages 1–2.
   - During Stage 3 (`t ∈ [0.45, 0.92]`): smoothly fade `tableMesh.material.opacity` (`1 → 0`), glide `rulerMesh` off-screen, and reduce `renderer.setClearAlpha(1 - t_bg) → 0` so the **live CSS `body` cutting-mat grid** is already visible behind the 3D paper well before the swap!
   - Fade `.kiosk-footer-bar` cleanly to `opacity: 0` over Stage 3 `t ∈ [0, 0.4]`.
   - During Stage 3 (`t ∈ [0.55, 1.0]`): fade an unlit `MeshBasicMaterial({ map: paperTex, toneMapped: false, transparent: true, alphaTest: 0.5 })` overlay plane (`+0.0004 Y` locked to the same deformed geometry) from `opacity: 0 → 1` so 3D masthead RGB matches unlit CSS `#F6F1E5` / `#181A1F` to **`ΔRGB ≤ 2`**!
4. **Phase A — Masthead-Only Frustum Lock Math (Stage 3 End, `Kuro` 100% Off-Screen Below `y = vh`):**
   - Keep camera strictly straight-on (`x = 0` throughout idle, extrude, and aerial!).
   - With `FLAT_SHIFT_Z = 1.32` (so kiosk front `z = 0.4655` sits `~1.0` world units above viewport top, 100% off-screen):
     ```js
     const S_lock = Math.min(1.55, Math.max(1.02, (vw * 0.90) / B_w));
     const lockedWidthPx = B_w * S_lock;
     const topY_lock = Math.max(P_top + 12, Math.round(vh - (M_h - 6) * S_lock));
     const aerialFov = portrait ? 32 : 22;
     const tanH = Math.tan(THREE.MathUtils.degToRad(aerialFov / 2));
     const aerialDist = (paperW * vh) / (2 * lockedWidthPx * tanH);
     const aerialY = TABLE_Y + aerialDist;
     const visH = 2 * aerialDist * tanH;
     const aerialTargetZ = zTopFinal + (vh * 0.5 - topY_lock) * (visH / vh);
     // aerialPos = [0, aerialY, aerialTargetZ + 0.0005]
     // aerialTarget = [0, TABLE_Y, aerialTargetZ]
     ```
   - At `t = 1.0` of Stage 3, ONLY the `The Daily Enuhri` masthead + top deckle + subtitle sit in the lower-center frame; `.masthead-rule-bot` sits right at `y ≈ vh + 6px`, so **ZERO `Kuro` article is visible yet**!
5. **Phase B — 1-Frame Invisible Swap + Smooth `780ms` Live DOM Pan-Out (`main.js`):**
   - At Stage 3 end:
     1. Temporarily set `#act-newspaper` to `height: 100vh; overflow: hidden;` and set `#broadsheet-card` (`transform-origin: 50% 0%`) to:
        `transform: translate3d(0, ${topY_lock - P_top}px, 0) scale(${S_lock})`
     2. **Swap in 1 single frame** (delete the `180ms` alpha crossfade!): `#act-newspaper.hidden = false; opacity: 1;`, `#act-kiosk.hidden = true;`, `kioskController.pause()`.
     3. On the very next `rAF`, animate `#broadsheet-card` → `translate3d(0, 0, 0) scale(1)` over **`780ms cubic-bezier(0.22, 0.78, 0.20, 1)`** — smoothly panning the masthead upward (`topY_lock → P_top`) and zooming out (`S_lock → 1.0`) to reveal **`Kuro`** and the full broadsheet in crisp live DOM!
     4. On `transitionend` (with a safe `880ms` fallback timeout), clear inline `transform`/`transition`, unlock vertical scroll (`height: auto; overflow: clip;`), and fade `.act-mini-nav` in (`200ms`).
   - Under `prefers-reduced-motion: reduce`: skip pan-out and show `#act-newspaper` immediately at `scale(1)` with `0` console errors.

---

## 3. ACT 2: MAX-SCROLL CLAMP (`92px`), GIANT `+22.5°` CLOCKWISE ANGLED BOOK, AND HIDPI SCRATCH FOIL

### 3.1 Exact Bottom Scroll Clamp (Eliminate `674px` Dead Cutting-Mat Void)
- On desktop (`> 960px`):
  - Take `.book-peek-dock` completely out of vertical flow:
    ```css
    .book-peek-dock {
      position: absolute;
      inset: 0;
      pointer-events: none;
      margin: 0;
      padding: 0;
      min-height: 0;
    }
    ```
  - Set `#act-newspaper` (`.act-newspaper`): `position: relative; padding: 68px 16px 92px; overflow: clip;` (clips BOTH axes cleanly — `0px` horizontal scrollbar AND `0px` phantom vertical scroll — without making `#act-newspaper` an inner scroll container).
  - Set `.sheet-wrap { padding-bottom: 0; }`.
  - Result: max scroll stops at **exact `92px` dark cutting mat below `.deckle-bot`** (StudyQuest remains prominently visible at bottom scroll, matching `b4f7ce38.jpg`!).

### 3.2 Giant `+22.5°` CLOCKWISE Angled Hardcover Book (Exact Match to Owner's Purple Reference)
- **Fix rotation sign bug:** Change `rotateZ(-26deg)` (CCW) to **`rotateZ(+22.5deg)`** (**CLOCKWISE**, `transform-origin: 0 0`) so the thick navy spine runs from top-right **down-and-left**, grazing the bottom-right corner of `.broadsheet`, while the oversized navy linen cover bleeds dramatically off BOTH the right and bottom edges of the viewport:
  - `vw >= 1680` (e.g. `1920×954`): `width: 760px; height: 1080px; left: calc(50% + 715px); bottom: -168px;` *(spine crosses `.broadsheet` bottom at `~115px` left of `bs_right`, zero StudyQuest photo/button occlusion!)*
  - `1340px <= vw < 1680` (e.g. `1440×900`): `width: 680px; height: 960px; left: calc(50% + 605px); bottom: -258px;`
  - `960px < vw < 1340px` (e.g. `1280×800`): `width: 600px; height: 860px; left: calc(50% + 560px); bottom: -310px;`
- **Typography & Hit-Testing:**
  - Position embossed gold/cream `ENUHRI PRESS · FIELD NOTEBOOK` inside the visible upper-left/mid quadrant of the oversized cover so it stays legible inside the viewport.
  - Keep `.book-peek-dock` `pointer-events: none` and set `pointer-events: auto` ONLY on the rotated `.angled-book-3d` (so StudyQuest's scratch foil and buttons stay 100% clickable!).
  - Place `.book-peek-cta` (`Open Book →`) cleanly beside the lower visible spine (`bottom: ~170px`, `>= 44px` hit target); subtle hover shift `translate3d(-10px, -12px, 0) rotateZ(22.5deg)` (no height reflow!).
- **Mobile (`<= 960px`):** Revert to compact in-flow `240×310px` book tilted `+14deg` peeking bottom-right below `.broadsheet` inside `overflow: clip` (`0px` overflow at `390px` & `320px`).

### 3.3 Act 2 Scratch-Off Foil & Paper Materiality Fixes
- **HiDPI Crispness (`paper-physics.js`):** Multiply scratch canvas backing store by `Math.min(window.devicePixelRatio || 1, 2)` and scale context so Retina text & halftone lines stay razor-sharp.
- **Unclipped Fixed Heights (`style.css`):** Size `.scratch-box` to `height: 196px` on desktop (and `height: 356px` at `<= 420px`) so Kuro's longest `Workflow` paragraph NEVER clips while maintaining **strict `0px` height delta** before vs after scratching!
- **Tactile Coin Scratch + Mobile Scroll Safety:** Replace `cursor: crosshair` with a tactile coin-edge SVG cursor; use irregular clustered multi-circle stipple erasing + subtle metallic foil flecks. On touch devices, avoid trapping vertical page scroll by distinguishing horizontal scratch intent (`|dx| > |dy|`) or leaving a clean thumb scroll gutter; raise `.scratch-quick-btn` to `>= 40px` desktop / `>= 44px` touch.
- **Organic Deckle Edge & Tape (`index.html`, `style.css`):** Replace the repetitive zig-zag sawtooth SVG `.deckle-top`/`.deckle-bot` with a finer irregular torn-fiber SVG path (matching the 3D alpha-cut top deckle!), add a subtle horizontal broadsheet fold crease + faint fibrous paper grain, and give `.taped-photo` / `.clipping-tape` subtly torn translucent ends.

---

## 4. ACT 2 → ACT 3 & ACT 3: SINGLE SPINE-HINGED PHYSICAL 3D BOOK (ZERO DUPLICATE COVER, LEAF-BOUND TABS, TRUE DOG-EAR CURL, GRAPH-PAPER REALISM)

### 4.1 Delete `#book-flip-stage` Completely — Single Continuous Spine-Hinged Book
Delete `#book-flip-stage` (`index.html:59–89`, `style.css:756–846`, `main.js:243–256`) so there is **NEVER a second blue book cover or blank intermediate page**.

Build **ONE** physical CSS 3D book `<div id="notebook-spread" class="physical-book" data-book-state="closed|open" data-spread="1|2|3">`:
- **Container:** `width: min(1160px, 94vw); height: 656px; position: relative; perspective: 2400px; transform-style: preserve-3d;` — spine axis strictly at **`left: 50%`**.
- **Two-Board Anatomy (ZERO background board hanging in empty left air when closed!):**
  1. **`.nb-back-board`** (`left: 50%; width: 50%; height: 100%;`): rigid navy linen hardcover right board (`padding: 10px 10px 10px 0; border-radius: 0 14px 14px 0;`), statically holding **Page 6 (`04 · Systems & AI`)**.
  2. **`.nb-spine-barrel`** (`left: 50%; width: 18px; transform: translateX(-50%);`): realistic curved navy linen spine barrel bridging front and back boards (with optional woven satin ribbon tail hanging `20px` below center spine).
  3. **`.nb-front-cover`** (`left: 50%; width: 50%; height: 100%; transform-origin: left center; transform-style: preserve-3d;`):
     - **Front face (`rotateY(0deg)`):** exact navy linen hardcover (`ENUHRI PRESS · FIELD NOTEBOOK`, brass corner tabs, 4 gold spine ribs).
     - **Back face (`rotateY(180deg)` — Inside Front Cover):** navy cloth border frame (`padding: 10px 0 10px 10px; border-radius: 14px 0 0 14px;`) directly mounting **live `#nb-page-1` (Aged Developer Passport)**!
- **Single-Flip Opening Sequence (Act 2 → Act 3):**
  - On clicking Act 2's angled book, immediately show `#act-notebook` in `data-book-state="closed"`:
    - Closed pose: `.physical-book` starts at `translateX(-25%)` (or glides cleanly from Act 2's measured `angledBook.getBoundingClientRect()` center offset + `rotateZ(22.5deg)`), `.nb-front-cover` at `rotateY(0deg)` (`z-index: 20`), with **nothing visible to the left of the spine**.
  - On next `rAF`, set `data-book-state="open"`:
    - Over **`720ms cubic-bezier(0.24, 0.74, 0.22, 1)`**:
      - `.physical-book` glides smoothly to `translate3d(0, 0, 0) rotateZ(0deg)` (centering the spine as the book opens to `2×` spread width).
      - `.nb-front-cover` swings **ONCE** `rotateY(0deg) → rotateY(-180deg)` with `transition: transform 720ms cubic-bezier(0.24, 0.74, 0.22, 1), z-index 0ms linear 310ms` (`z-index: 20 → 1` cleanly at `90°`).
      - `0° → 90°`: Front navy cover lifts, immediately exposing **live Page 2 (Journey Diary)** already sitting underneath on the right!
      - `90° → 180°`: Inside front cover settles onto the left, directly revealing **live Page 1 (Aged Developer Passport)**!
  - Under `prefers-reduced-motion: reduce`: mount directly in `data-book-state="open"`.

### 4.2 Turning Leaves, Z-Index Matrix, Mass-Conserving Stacks & Leaf-Bound Index Tabs
- **Two Double-Sided Turning Leaves (`left: 50%; width: calc(50% - 10px); transform-origin: left center; transform-style: preserve-3d;`):**
  - **`.nb-leaf-1`**: Front = **Page 2 (Journey Diary)** | Back = **Page 3 (`01 · UI Systems`)**
  - **`.nb-leaf-2`**: Front = **Page 4 (`02 · Front-End & 3D`)** | Back = **Page 5 (`03 · QA & Verification`)**
  - **Static Base Right (`.nb-back-board`)**: **Page 6 (`04 · Systems & AI`)**
- **Strict Z-Index Discipline (zero clipping/popping):**
  - Spread 1 (`[1|2]`): `FrontCover (-180°, z:1)`, `Leaf1 (0°, z:6)`, `Leaf2 (0°, z:4)`, `BackBoard/P6 (z:2)`.
  - Spread 2 (`[3|4]`): `FrontCover (-180°, z:1)`, `Leaf1 (-180°, z:4)`, `Leaf2 (0°, z:5)`, `BackBoard/P6 (z:2)`.
  - Spread 3 (`[5|6]`): `FrontCover (-180°, z:1)`, `Leaf1 (-180°, z:4)`, `Leaf2 (-180°, z:6)`, `BackBoard/P6 (z:2)`.
  - During a `680ms` leaf turn, temporarily elevate the actively turning leaf to `z-index: 10` (stagger `110ms` when jumping `1 ↔ 3`).
- **Mass-Conserving Page-Edge Stacks (synced `680ms` transition via `[data-spread]`):**
  - Spread 1: Left stack `2px` | Right stack `12px`
  - Spread 2: Left stack `7px` | Right stack `7px`
  - Spread 3: Left stack `12px` | Right stack `2px`
- **Page-Bound Index Tabs (DELETE Detached Top-Left `.notebook-bookmarks` Bar!):**
  - Mount each colored index tab **physically onto its own leaf's top paper edge** (`top: -32px`, double-sided front/back labels, hidden/tucked while `data-book-state="closed"`):
    - **`Passport & Diary`** (crimson): mounted on `.nb-front-cover` back face (`Page 1`, `left: 28px`) → naturally sits on the **LEFT** once opened.
    - **`UI & Front-End`** (cobalt): mounted on **`.nb-leaf-1`** (`right: 170px` on front / mirrored on back) → sits physically on the **RIGHT** unturned stack on Spread 1, and **flips physically with Leaf 1 to the LEFT** on Spreads 2 & 3!
    - **`QA & Systems`** (verified): mounted on **`.nb-leaf-2`** (`right: 28px` on front / mirrored on back) → sits physically on the **RIGHT** on Spreads 1–2, and **flips physically with Leaf 2 to the LEFT** on Spread 3!

### 4.3 True Peeled Dog-Ear Curl, Outer Folios & Native Graph-Paper Realism
- **Fix Inverted Dog-Ear Corner Peel:**
  - Replace `.curl-br .page-curl-flap { clip-path: polygon(100% 0, 0 100%, 100% 100%); }` with a real corner cutaway exposing a shaded next-page triangle underneath, paired with a folded-back **upper-left** cream underside triangle `polygon(0 0, 100% 0, 0 100%)` casting a soft shadow inward across the diagonal crease (mirror symmetrically for bottom-left `.curl-bl` back curl!).
- **Consistent Outer-Corner Folios:**
  - Left pages (`03`, `05`) → bottom-left (`left: 20px`); Right pages (`02`, `04`, `06`) → bottom-right (`right: 20px`). Never put folios inside the center spine gutter.
- **Native Graph-Paper Ink Layout (Zero White Rounded SaaS Cards!):**
  - Remove opaque white rounded boxes & cobalt card outlines on `.diary-entry` and `.toolkit-row` so the graph-paper ruling runs cleanly through them; separate entries with crisp thin ink rules (`border-bottom: 1px solid rgba(24,26,31,0.18)`), arched-page gutter highlights, and subtle spine stitch marks.
  - Keep all 5 pre-existing **NAME-ONLY** weathered stamps (`UDM BSIT`, `TESDA NC II`, `AWS PROMPT`, `UMAK ITSO`, `SLAY HACKS`) on the aged/creased Passport (give `.passport-fullpage` a subtle exterior drop shadow, warm portrait tint, faint circular embossed dry-seal overlapping the portrait corner, varied stamp opacities `0.72–0.92`, and `PASSED` + signature + date / `PENDING` + today's live date diary slams with **`0px` height delta**!).
- **Mobile `<= 960px` / `320px` Fixes:**
  - Stack `.passport-fp-identity` vertically and reduce nested mobile book/passport padding (`<= 640px`) so `<dd>` identity values stay `> 120px` wide (NEVER crushed to `0px`!).
  - Remove the duplicate Spread-3 mobile back button (`#curl-spread3-prev-mobile` colliding with `#curl-s3-prev`).
  - Replace fourth-wall `"Open Act 04 →"` / `"Open Act 05 →"` labels with diegetic `"Crumpled Drafts →"` / `"Airmail & Résumé →"`.

---

## 5. ACT 4, ACT 5, PULL-RIBBON & DESK HUB REALISM FIXES

### 5.1 Act 4 — Irregular Faceted Crumpled Paper Wads & Cutting-Mat Realism
- **Distinct Silhouettes (Kill Cloned Cartoon Octagons):** Give each of the 4 crumpled wads (`Audiary`, `Mini PCS`, `LAYA`, `Waffle's Nine Lives`) a **unique irregular crumpled paper polygon** with subtle layered cream/taupe fold facets and soft drop shadow — remove the thick `2.2px` black cartoon outline, central red dot, and floating digital `<rect>` nameplate; print each build's hand-inked label tilted organically along an inner paper facet.
- **Physics & `320px` Arena Fixes (`paper-physics.js`):**
  - Zero fling release velocity if the pointer stayed stationary before release (`now - prevT > 80ms`); decay rotation gently while dragging.
  - Remove `Math.max(280, arenaEl.clientWidth)` so `320px` arenas (`264px` wide) keep all 4 wads cleanly inside bounds (`0px` clipping!); add `flex-wrap: wrap` to `.wad-sheet-head`.
  - Animate `.crumpled-sheet-card` unfolding cleanly from the clicked wad's coordinates while preserving creased/crumpled paper texture (`0px` height delta).
- **Kill Nested Dark SaaS Panels & Fake CRT Box:** Remove dark rounded card boxes around `.scrap-zone` and `.clippings-zone` in favor of subtle cutting-mat corner registration ticks; replace `.clipping-crt-art` fake green div with a crisp miniature retro CRT SVG illustration; ensure `.clipping-link` meets `>= 40px` desktop / `>= 44px` touch.

### 5.2 Act 5 — Midpoint Flap Z-Index, True Nested Quarter-Fold (`380×492 → 760×492 → 760×984`), Wheel/Arrow Panning & Mobile Clearance
- **Seamless Flap Opening (`style.css`, `main.js`):**
  - Transition `.airmail-flap-3d` `z-index` strictly at the `90°` midpoint (`transition: transform 520ms cubic-bezier(.22,.74,.24,1), z-index 0ms linear 210ms` when opening) so the flap never teleports behind the pocket at `t = 0ms`!
  - Delay `.folded-resume-peek` rise by `~280ms` until the flap clears; round/bevel flap shoulders with soft `filter: drop-shadow(...)`, and draw a crisp inner V-pocket throat shadow at the top of `.airmail-inner-sheet`.
- **True Nested Quarter-Fold Geometry (Zero `380px` Overhang Collision!):**
  - Replace the rigid `760px`-wide `.rq-half-bot` slab by nesting Y-folds INSIDE the two `380×492` X-fold columns:
    - **Left Column (`380×492`):** static top-left `q-tl` + Y-hinged bottom-left `q-bl` (`transform-origin: top center`).
    - **Right X-Hinged Leaf (`380×492`, `transform-origin: left center`, folded at `rotateY(-176deg)`):** top-right `q-tr` + Y-hinged bottom-right `q-br` (`transform-origin: top center`).
    - **Stage A (Horizontal Unfold):** Unfolds Right X-Leaf (`380×492 → 760×492`).
    - **Stage B (Vertical Unfold):** Drops BOTH `q-bl` and `q-br` together (`760×492 → 760×984`) with soft `20px` valley/ridge crease light bands!
  - Remove the redundant `bar-top` + `bar-bot` kraft modal bars bolted onto the white résumé sheet (keep `Open PDF ↗` & `Download` cleanly in the bottom desk controls bar — or a single tiny paperclip tab — so the paper looks like a real full-bleed résumé!).
  - Preserve `draggable="false"`, `-webkit-user-drag: none`, and `dragstart` prevention so dragging directly on top of the résumé image smoothly pans the desk camera.
- **Unlock Mouse Wheel, Trackpad & Arrow-Key Panning (`main.js`, `paper-physics.js`):**
  - Add a non-passive `wheel` event listener on `#act5-camera-viewport` mapping `deltaX` / `deltaY` smoothly into `applyAct5Camera(...)` (preventing dead-locked scroll!), plus `tabindex="0"` arrow-key panning and gentle velocity decay on drag release.
- **Mobile Act 5 Fix (`390×844` & `320×667`):**
  - Start mobile envelope lower (`top: -110px`) so the open flap never hits the Pull-Ribbon.
  - Dynamically place `.unfolded-resume-sheet` below the measured open envelope bottom (`>= envBottom + 24px`) so envelope & résumé **NEVER overlap**!
  - Keep `.act5-ctrl-btn` at `>= 11px` font and `>= 44px` height, cleanly clear of `#act-mini-nav` (with dynamic bottom clearance passed into pan bounds).

### 5.3 Pull-Ribbon Ceiling Continuity, Props-On-Mat Desk Hub & Universal Hit Targets
- **Pull-Ribbon (`style.css`, `paper-physics.js`):** Extend `.pull-cord` woven ribbon `72px` above `top: 0` (`margin-top: -62px`) so dragging downward reels continuous fabric ribbon out of the viewport ceiling (never detaching into mid-air!), and close `.pull-tab`'s top border with a brass grommet eyelet. Add horizontal-dominance guard (`|dx| > |dy| * 1.5`) to the cutting-mat shake detector so mobile touch scrolling never misfires Desk Hub.
- **Overhead Desk Hub (`style.css`, `index.html`, `main.js`):** Remove dark glass SaaS card wrappers around the 5 desktop/tablet Hub stations so the 5 miniature physical props sit and cast shadows **directly on the cutting mat** with masking-tape labels beside them; sync mini-envelope open/résumé visual state.
- **Universal Hit Targets (`AGENTS.md` §5):** Ensure EVERY interactive button/link meets `>= 40px` desktop and `>= 44px` mobile touch (`.scratch-quick-btn`, `.clipping-link`, `.kiosk-skip-anim`, `.kiosk-classic-link`, `.act5-ctrl-btn`, `.act-mini-nav button`).

---

## 6. MANDATORY FRAME-SEQUENCE & REALISM QA GATE (HEADLESS CHROMIUM)

Run `node --check` on all 4 JS modules, run `node devpath/tests/validate_graph.mjs` (`283/283`) + `test_graph_engine.mjs` (`24/24`), and execute a headless Chromium QA suite capturing **unblurred transition frame sequences** + numeric assertions:

1. **Act 1 → Act 2 Frame-Sequence & Hardware Proof (`1440×900` & `1280×800`):**
   - Assert idle paper containment `minZ >= -0.30` (zero rear-wall protrusion!) and idle `rafActive === false` after settle (`0 FPS` idle sleep).
   - Capture **`t-1`** (Stage 3 end, 3D masthead lock), **`t`** (1-frame swap to live DOM masthead), **`t+1`** (mid pan-out), and settled Act 2:
     - Assert `Kuro` top is strictly `>= vh` at `t-1` and `t` (ONLY `The Daily Enuhri` masthead band visible at swap!).
     - Assert masthead `width` and `topY` delta between `t-1` and `t` **`<= 2px`**, **`0px`** horizontal scrollbar shift, and `rafActive === false` post-handoff.
2. **Act 2 Max-Scroll Clamp & Giant `+22.5°` Book Proof (`1920×954`, `1440×900`, `1280×800`):**
   - Scroll to absolute bottom of `#act-newspaper`: assert cutting mat below `.deckle-bot` is **`84–100px`** (NOT `674px`!).
   - Assert `.angled-book-3d` has positive clockwise `+22.5°` rotation, desktop width `>= 600px` (`760px` at `1920`), `0px` horizontal overflow, and Kuro scratch-off keeps **`0px`** broadsheet height delta with zero clipped text.
3. **Act 2 → Act 3 Single-Cover Opening & 3-Spread Book Proof (`1440×900`):**
   - Assert `document.getElementById('book-flip-stage') === null` (deleted!).
   - Capture book opening frames at **`0%`**, **`40%`**, and **`100%`**: verify ZERO second blue cover, ZERO blank page, front cover opens ONCE straight onto **Spread 1 (Left Aged Passport + Right Journey Diary)**.
   - Verify `UI & Front-End` and `QA & Systems` tabs sit physically on the **RIGHT** on Spread 1 and **flip to the LEFT** on Spreads 2 & 3; verify `.nb-edge-left` / `.nb-edge-right` shift (`2/12 → 7/7 → 12/2`), folios sit on outer bottom corners, and **`0px`** height delta across all 3 spreads + diary stamps (`PASSED` + signature + date, `PENDING` + live date).
4. **Act 4, Act 5, Hub & Mobile Matrix (`1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`):**
   - Act 4: 4 distinct irregular wads collide cleanly, hold-still-and-release produces `~0` flick velocity, unfolded card keeps crumpled texture (`0px` delta), zero right-edge clipping at `320px`.
   - Act 5: Flap stays cleanly layered across `90°`, quarter-folded packet measures `<= 390px` wide (zero `380px` overhang!), `wheel` event pans camera smoothly down the `984px` résumé, direct drag on image pans cleanly (`0` native dragstart), mobile `390×844` & `320×667` have `0px` overlap between open envelope & résumé.
   - `320×667`: Passport `<dd>` width **`> 120px`** (zero collapse!), all interactive hit targets `>= 44px`, **`0px` horizontal overflow** across every viewport and Act.
   - Global hygiene: **`0` console errors**, **`0` uncaught exceptions**, **`0` HTTP >= 400**, `/?entry=0` and `/explore/` smoke-load cleanly, scratch files strictly outside the repo worktree.
5. **Visual Inspection Required:** Visually inspect EVERY captured frame-sequence and viewport PNG before committing and pushing to `origin/concept/paper-desk-prototype` (PR #28).

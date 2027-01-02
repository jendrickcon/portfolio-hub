# Paper Desk 3D World — Pass 4C Specification (Final Pre-Pass-5 Craft, Precision & Camera Polish: Lamp & Screen Cleanup, Zero-Clip Tray, Passive 1.5s Hover-Zoom, Equal-Height Book w/ 3D Dog-Ears & Canonical "How I Contribute" Toolkit, Sealed Prop Arena, Bigger Center Inspect Papers, Pure Scroll Résumé → Fold-Back Loop, Reliable Desk Hub Ribbon & Spherical Orbit / Logarithmic Pinch-Zoom Hub Camera)

- **Worktree:** `C:\Users\Jendrick\PORTFOLIO-paper-desk`
- **Branch:** `concept/paper-desk-prototype` (verify clean base HEAD `4dbbb0d` + this spec commit; PR #28; do NOT merge or deploy production)
- **Prototype Route:** `/experiments/paper-desk/`
- **Allowed Runtime Files (STRICTLY ISOLATED TO `experiments/paper-desk/`):**
  - `experiments/paper-desk/room-3d.js`
  - `experiments/paper-desk/kiosk-scene.js`
  - `experiments/paper-desk/world-scene.js`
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
  - `renderer.shadowMap.enabled = false`, `dpr <= 1.5`, **ZERO** visible HTML DOM slabs over WebGL, **ZERO** CSS `filter: drop-shadow` / `backdrop-filter` / live `feTurbulence`, **ZERO `getImageData()` calls**, `0 FPS` idle sleep when settled.

---

## 0. Mandatory Skills to Load Before Editing

Read from `C:\Users\Jendrick\.gemini\config\skills\`:
1. `build-threejs-scroll-worlds` (`SKILL.md` + `references/realtime-architecture.md`)
2. `build-readable-3d-books` (`SKILL.md` + `scripts/turn-leaf.mjs`)
3. `3d-paper-material` (`SKILL.md`)
4. `spatial-3d-paper-director` (`SKILL.md` + `references/*.md`)
5. `threejs-materials`, `threejs-lighting`, `threejs-fundamentals`

---

## 1. Recommended `/swarm` Disjoint File Ownership (Pass 4C)

- **`scene-camera-architect`** → owns `experiments/paper-desk/room-3d.js`, `experiments/paper-desk/kiosk-scene.js`, and `experiments/paper-desk/world-scene.js` *(reposition desk lamp clear of Printer bezel with soft warm pool; simplify Act 1 screen to big **`JENDRICK`** + single **`PRINT DAILY ENUHRI`** button, remove `Skip to Desk Hub` & fix Act 1 `crt-pc` hit-rect overlap; fix `trayLip` clipping/phasing completely; remove Quick Reveal + `%` pill and raise foil auto-reveal to **`72%`**; fix **passive `1.5s` hover-zoom** via `setTimeout` without holding click and returning to CURRENT `worldScrollSmooth`; replace Act 5 grab-pan with **pure continuous scroll down the Résumé → live smooth reverse quarter-fold → seamless scroll loop into Act 1** with zero abrupt scroll-threshold jumps; delete Desk Hub rectangular scene-name masking-tape labels `hubTapeGroup`; fix unprinted Newspaper blinking into view on `Act 1 → Desk Hub` + symmetric `850ms` flights; upgrade Desk Hub camera to **Spherical `(radius, phi, theta)` damped orbit + symmetric logarithmic `ctrlKey` pinch/wheel zoom**)*.
- **`book-and-props-artisan`** → owns `experiments/paper-desk/book-3d.js`, `experiments/paper-desk/act4-3d.js`, and `experiments/paper-desk/act5-3d.js` *(balance left/right page-block thickness `0.075–0.105` so Spread 1 & Spread 3 have **equal top/bottom heights**; 3D **hover-floating Passport seals** rising `+0.035 Z` w/ drop shadow on hover; remove right-page blue vertical line & row highlight on click; remove all colored vertical accent bars on Field Toolkit pages + bolder/larger darker ink; replace Field Toolkit content w/ exact canonical 6 **"How I contribute"** capabilities from `professional/script.js`; delete flat rectangular `"Toolkits 01–02 →"` / `"← Passport & Diary"` UI boxes and replace w/ **real curved 3D folded dog-ear corner meshes**; start **1 crumpled wad already above the ink pad & gently twitching even on the very first loop**; rotate fountain pen vertically/steeply tilted in blue zone + seal BOTH red-circle gaps w/ real desk props [messy stacked mail shifted into top-center red zone + pencil/eraser/clip-tin in bottom-left red zone] so wads can NEVER escape off-frame; shift Clipboard slightly up (`+X`) so vertically centered; enlarge Center-Screen 3D Inspect Papers to **`~76–82%`** viewport height; expose scrubbable/smooth `setResumeFoldProgress()` for continuous scroll fold-back!)*.
- **`ux-controls-sync`** → owns `experiments/paper-desk/index.html`, `experiments/paper-desk/style.css`, `experiments/paper-desk/main.js`, `experiments/paper-desk/paper-physics.js`, and `experiments/paper-desk/desk-data.js` *(add exact canonical 6 `HOW_I_CONTRIBUTE` capabilities into `desk-data.js`; fix `"Resume Station"` pull-ribbon state desync so clicking `Pull for Desk Hub` / `Resume Station` ALWAYS syncs and works cleanly from EVERY station; prevent browser hijack on `e.ctrlKey` touchpad pinch inside Desk Hub and normalize pinch/wheel zoom symmetrically; remove `"Skip to Desk Hub"` & `"Quick reveal"` hit-targets; remove leftover rectangular next-scene UI prompts cleanly; keep `390/320` mobile & `prefers-reduced-motion` parity)*.
- **`qa-verifier`** → read-only Chromium verification asserting every single gate in Section 8 and visually inspecting all 12 PNG captures.

---

## 2. ACT 1 LAMP PLACEMENT, CLEANER SCREEN & ZERO CRT CLICK-HIJACK (`room-3d.js`, `kiosk-scene.js`, `world-scene.js`)

1. **Reposition Desk Lamp Cleanly (`room-3d.js`):**
   - Move the articulated brass desk lamp base back-left (`(X = 4.25, Z = -4.95)`) and lift/pull the shade cleanly higher & further back (`swivel ≈ (2.55, 2.55, -3.95)`) so the shade NEVER collides with or hugs the Printer's top-left bezel and NEVER blows out a harsh bright specular glare spot across the left bezel — casting a rich, even warm amber pool onto the Printer front while keeping the CRT right side dark & moody!
2. **Clean Act 1 Screen Copy & Single Primary Action (`kiosk-scene.js`):**
   - **Remove `"CONICONDE"`** — render **`JENDRICK`** boldly and noticeably larger (`~98–108px` Newsreader bold!).
   - **Remove `"Skip to Desk Hub"`** button completely from the 3D Kiosk screen (and its hit-target in `main.js`).
   - Rename `"TAP TO PRINT"` → **`PRINT DAILY ENUHRI`** as ONE wide, clean, unmistakable primary amber button centered/anchored comfortably on the screen!
3. **Fix Left Side of Print Button Clicking the CRT Behind It (`world-scene.js`):**
   - **Root cause in `4dbbb0d`:** `rects['crt-pc']` was projected after `rects['kiosk-print']` in `#world-hit-layer` with higher DOM z-order, overlapping the Printer screen!
   - **Fix:** In Act 1 (`activeStation === 'kiosk'`), **DO NOT project `rects['crt-pc']`** in `#world-hit-layer` (and ensure Three.js depth-sorted raycasting checks `kioskRig` FIRST and stops on hit!), so clicking ANY pixel of `PRINT DAILY ENUHRI` (including its far-left edge!) ALWAYS triggers printing and NEVER opens the Explore CRT toast!

---

## 3. ACT 2 TRAY-LIP ZERO-CLIP, 72% SCRATCH FOIL (NO QUICK REVEAL) & TRUE PASSIVE 1.5s HOVER-ZOOM (`kiosk-scene.js`, `world-scene.js`)

1. **Eliminate Newspaper Phasing Through `trayLip` (`kiosk-scene.js:546` + `world-scene.js`):**
   - **Root cause confirmed in screenshot & `kiosk-scene.js:546`:** `trayLip` (`y = 0.138, z = 0.506..0.581, rotation.x = 0.14`) protruded horizontally directly through the curving Newspaper sheet!
   - **Fix:** Lower & tuck `trayLip` cleanly underneath the feed throat (`y = 0.088`, shallower `depth = 0.085`, steeper downward lip `rotation.x = 0.34`, strictly `below` the emerging J-bend curve) AND enforce `paperY(s) >= trayLipTopY(z) + 0.014` across all vertices so the paper exits smoothly with **ZERO intersection or horizontal clipping seam!**
2. **Remove `"Quick reveal"` & Raise Foil Completion Threshold to `72%` (`world-scene.js`):**
   - Delete the `"Quick reveal"` button, `%` badge, and quick-reveal UV/hit-target completely from all 3 scratch foil quads (keeping clean metallic halftone foil with crisp engraved text `"SCRATCH TO REVEAL HOW IT WAS BUILT"`).
   - Raise the auto-dissolve threshold from `48%` → **`72%`** (with a smooth `220ms` fade-out of remaining foil flecks once `>= 72%` is scratched!).
3. **True Passive `1.5s` Hover-to-Zoom (NO Holding Click & NEVER Scrolls Back to Top!):**
   - **Root cause in `4dbbb0d`:** Hover timer stalled when `rAF` was sleeping at `0 FPS`, AND leaving hover reset camera/scroll back toward `0`!
   - **Fix:** Inside `onPointerMove`, detect when the cursor enters one of the 3 Newspaper project screenshot plates (`Kuro`, `UDM-RADAR`, `StudyQuest`) while `activeStation === 'newspaper'`, `printMode === 'done'`, and NOT scratching/scrolling:
     - Start a real **`window.setTimeout(..., 1500)`** immediately on pointer enter (works with **zero mouse button held down**, even from `0 FPS` idle sleep!). Clear the timeout immediately if the cursor leaves that plate, starts dragging/scratching, or scrolls.
     - At `1500ms`, call `startLoop()` and smoothly ease `hoverZoomMix: 0 → 1` (`420ms` cubic) zooming onto that exact screenshot plate.
     - On pointer leave (or wheel scroll), smoothly ease `hoverZoomMix: 1 → 0` back onto the **LIVE current `evalTimelineCamera(worldScrollSmooth)` pose** — **NEVER modifying `worldScrollTarget` or `worldScrollSmooth` (0px scroll jump!)**.

---

## 4. ACT 3 BOOK: EQUAL PAGE HEIGHTS, FLOATING PASSPORT SEALS, CANONICAL "HOW I CONTRIBUTE" TOOLKIT & 3D DOG-EARS (`book-3d.js`, `desk-data.js`)

1. **Equal First & Last Page Heights (`book-3d.js`):**
   - **Root cause confirmed in screenshots:** `minStack = 0.020` vs `maxStack = 0.190` caused perspective foreshortening to project the thick stack ~6% taller than the thin stack at the spine on Spread 1 and Spread 3!
   - **Fix:** Keep left/right stack thickness realistically balanced (**`minStack = 0.078, maxStack = 0.102`, total delta `<= 0.024`**) so Spread 1, Spread 2, and Spread 3 align flush top-and-bottom at the center spine (`<= 2px` screen delta — ZERO stair-step overhang!).
2. **Hover-Floating 3D Passport Seals + Clean Right Diary Page (No Blue Line / Row Highlight!):**
   - **Passport Seal Hover Float:** Maintain a lightweight dedicated 3D hover-seal mesh (`PlaneGeometry` showing the hovered individual stamp graphic with transparent alpha + subtle soft shadow decal underneath). When hovering any of the 5 seals on the Passport card, smoothly float that hovered seal **`+0.032 Z` above the Passport surface** (`scale: 1.0 → 1.06`, soft shadow beneath it, `140ms` ease-out) while dimming its flat ink imprint underneath slightly — giving a magical tactile lift-off-the-paper feel!
   - **Right Diary Page Cleanup:** Completely remove the **blue vertical left bar** and **pale blue row background highlight** when clicking a Passport seal or Diary row! Let the **`380ms` 3D dropping/squishing rubber stamp** speak cleanly on its own!
3. **Remove Colored Vertical Lines + Bolder/Larger Ink + Canonical `"How I Contribute"` Field Toolkit Content (`book-3d.js`, `desk-data.js`):**
   - **Delete ALL colored vertical accent bars** left of every entry on Spreads 2 & 3!
   - **Boost Typography Boldness & Contrast:** Make headings heavy archival ink (`#111419`), body text darker & bolder (`500` weight `#1D222A`, +14% larger font size), and tighten subtle `emissiveIntensity` calibration (`~0.36` on crisp `#FAF6EC` pages) so warm 3D studio light never washes out readability!
   - **Exact Canonical `"How I Contribute"` Content (Verbatim From `professional/script.js`):**
     Populate Spread 2 (`Pages 03–04`) and Spread 3 (`Pages 05–06`) cleanly with all **6 canonical capabilities** from the Professional Portfolio's *"How I contribute"* section (e.g., **Page 03:** `01 · UI & interface direction` + `02 · Front-end implementation`; **Page 04:** `03 · QA & browser testing`; **Page 05:** `04 · Systems integration` + `05 · Planning & project leadership`; **Page 06:** `06 · Cloud & platform exploration` — OR 2 crisp cards on Page 03, 1 + 1 balanced across 04/05/06 with generous editorial breathing room, showing each capability's exact **`SCOPE`**, **`HOW I CONTRIBUTE`**, and **`EVIDENCE`**!):
     1. **UI & interface direction** — *Scope:* Define structure, labels, navigation, and review criteria. *How I contribute:* Translate project requirements into clear screen hierarchy, labels, and navigation flows, then review and refine the built interface so user states and actions remain easy to scan across desktop and mobile viewports. *Evidence:* Kuro (SLAY HACKS 2026) · UDM-RADAR · StudyQuest · Portfolio Hub
     2. **Front-end implementation** — *Scope:* Build and refine responsive HTML, CSS, JavaScript, Next.js/React, and Three.js interfaces. *How I contribute:* Implement semantic HTML, theme-aware CSS, vanilla ES modules, Next.js/React/TypeScript studio UIs, and lazy-loaded Three.js WebGL scenes with reduced-motion SVG/2D fallbacks across portfolio, hackathon, and team builds. *Evidence:* Kuro · Portfolio Hub (Professional & Explore CRT) · StudyQuest · Mini PCS
     3. **QA & browser testing** — *Scope:* Verify workflows, edge cases, API responses, prompt-injection boundaries, and defect reports. *How I contribute:* Execute exploratory, headless Chromium, and automated regression testing across desktop and mobile viewports, design positive, negative, boundary, and security test cases, validate API failover and error handling, and document reproducible reports with evidence. *Evidence:* Kuro (30/30 suites · 14/14 Chromium QA · 8/8 injection tests) · Junior QA Practical Assessment · UDM-RADAR · StudyQuest
     4. **Systems integration** — *Scope:* Connect interfaces to application logic, databases, offline storage, and external AI/TTS APIs. *How I contribute:* Connect front-end workflows to multi-tier AI failover pipelines, Deepgram Aura-2 TTS stitching, IndexedDB offline libraries, relational data, and Airtable backends while enforcing strict Zod/Pydantic schema validation and safe error states. *Evidence:* Kuro (Gemini → Groq failover · Deepgram Aura-2 · Zod · WebCodecs) · Mini PCS (Airtable) · UDM-RADAR (PHP / MySQL / Python) · StudyQuest (Django)
     5. **Planning & project leadership** — *Scope:* Set project scope, coordinate team tasks, and review deliverables. *How I contribute:* Define feature scope, break work into verified work packages, align teammates on interface and data contracts, use structured AI prompts with human review, and verify completed work against release checklists. *Evidence:* Kuro (Co-Creator & Lead · SLAY HACKS 2026) · UDM-RADAR (Project Leader) · StudyQuest (Lead Developer)
     6. **Cloud & platform exploration** — *Scope:* Configure live Vercel hosting, routing rules, version control, and connected services. *How I contribute:* Deploy and maintain live web apps on Vercel with repository-root rewrites and 308 redirects, manage branches, worktrees, and pull requests in GitHub, and draw on earlier Windows Azure VM/IIS hosting and Firebase experiments. *Evidence:* Vercel (www.jendrick.dev · meetkuro.vercel.app) · GitHub · Azure VM & IIS (earlier hosting history) · Enuhri Art Gallery (Firebase)
4. **Remove Rectangular Page-Turn UI Boxes → Real Curved 3D Folded Dog-Ear Corners (`book-3d.js`):**
   - **Delete ALL flat rectangular `"← Passport & Diary"`, `"Toolkits 01–02 →"`, `"Toolkits 03–04 →"` pill boxes** from the page canvases!
   - Build **real 3D curved/folded paper dog-ear corner meshes** (`BufferGeometry` triangular/curved paper peel at the bottom-right outer corner for Next Spread on Spreads 1–2, and bottom-left outer corner for Prev Spread on Spreads 2–3!) with a soft dark curled-corner shadow triangle underneath!
   - On pointer hover, smoothly curl the 3D dog-ear slightly higher (`+0.045 Z` peel lift!) with `cursor: pointer`; clicking smoothly turns the 3D leaf to the adjacent spread!

---

## 5. ACT 4: FIRST-LOOP TWITCHING WAD ABOVE INK PAD, SEALED PROP WALLS, CENTERED CLIPBOARD & BIGGER INSPECT PAPERS (`act4-3d.js`, `room-3d.js`, `world-scene.js`)

1. **First-Loop Twitching Wad Above Ink Pad (`act4-3d.js`):**
   - Even on the **very first loop** (right from scene initialization!), place 1 of the 4 crumpled wads (`waffles` or `laya`) naturally resting in the clean open walnut wood **above the ink pad & wooden stamper** (visible in Act 3 right outside the Notebook!) performing its playful staggered **periodic twitch/quiver** (`~3°` subtle burst every `~2.2s`). When entering Act 4, it smoothly rolls into the Act 4 cluster (and rolls back above the ink pad whenever returning to Act 3!).
2. **Vertical/Steeply Tilted Pen + Sealed Red-Circle Prop Borders (Zero Escape Gaps!):**
   - **Blue Circle (left of wads):** Rotate/position the **matte-black & brass fountain pen vertically / steeply tilted** (`~78–85°`) cleanly along the left corridor above the ruler so wads can't slip out upper-left!
   - **Top-Center Red Circle:** Shift & angle the **messy 3-envelope stacked mail** slightly toward the top-center red circle so its crisp striped corner seals the top gap between the pen and the top of the clipboard (remaining clickable straight to Act 5!).
   - **Bottom-Left Red Circle (between Notebook ink pad/stamper & Clipboard bottom-left):** Place tactile physical desk props (e.g., a compact **wooden drafting pencil + rectangular white vinyl architect eraser / brass clip tin**) sealing the lower gap between the ink pad/stamper and the bottom-left edge of the Clipboard!
   - Update Act 4's physical OBB prop colliders to include these sealed borders so a crumpled wad can **NEVER be flicked off-screen or lost outside the playable arena** — every bounce looks 100% physically caused by real desk objects!
3. **Center Clipboard Vertically in Act 4 + Bigger Center-Screen 3D Inspect Papers:**
   - Shift the big empty wooden Clipboard slightly upward (`+X` by ~`0.35–0.45` world units) and frame the Act 4 camera cleanly so the Clipboard sits **visually centered vertically** in the viewport (no bottom-edge clipping!).
   - Increase **Center-Screen 3D Inspect Mode** scale for BOTH clicked clipboard papers and 2nd-clicked unfolded crumpled papers from `~64%` → **`~76–82%` of viewport height** (crisp, bold, effortlessly readable with `±6°` silky cursor-following tilt!).

---

## 6. ACT 5: PURE CONTINUOUS SCROLL DOWN RÉSUMÉ → SMOOTH FOLD-BACK → SEAMLESS LOOP TO ACT 1 (NO GRAB-PAN, NO THRESHOLD JUMP!) (`world-scene.js`, `act5-3d.js`, `main.js`)

1. **Remove Grab-and-Pan on the Résumé:**
   - Disable `act5Drag` free-grab camera panning completely! Keep Act 5 crisp, predictable, and clean.
2. **Pure Continuous Scroll Timeline Through Mail, Résumé & Smooth Quarter-Fold Closing (`world-scene.js`, `act5-3d.js`):**
   - Replace ALL discrete "scroll until a certain threshold then jump" behaviors between Act 4, Act 5, and Act 1 with **smooth continuous scroll-driven camera & fold choreography**:
     - Scrolling smoothly glides from Act 4 into **Act 5 Centered Tilted Stacked Mail** (`S = 0.88 → 0.96`).
     - When the **Big 3D Résumé IS unfolded**, scrolling down glides the 3D camera smoothly down the tall crisp 3D Résumé (`top → bottom`, **exactly like scrolling down the Newspaper!**).
     - Continuing to scroll past the bottom of the Résumé **DIRECTLY drives / triggers the visible smooth 3D reverse quarter-fold (`unfolded → refoldY → refoldX → slide back into envelope`, NEVER snapping/vanishing!)**, and as it folds neatly into the envelope, **seamlessly transitions into the smooth `1.45s` Return-to-Printer glide & Newspaper retraction back into Act 1**!
     - When the Résumé is **NOT unfolded**, continuing to scroll past Act 5 smoothly glides directly into the **`1.45s` Return-to-Printer glide & Newspaper retraction** (no clunky charge-bar pause jump!).

---

## 7. DESK HUB RELIABILITY, NO UNPRINTED-NEWSPAPER BLINK, REMOVE HUB SCENE-NAME LABELS & RESEARCH-GRADE SPHERICAL ORBIT + SYMMETRIC TOUCHPAD PINCH ZOOM (`world-scene.js`, `main.js`)

1. **Fix Stuck `"Resume Station"` Pull-Ribbon Bug (`main.js`, `world-scene.js`):**
   - Guarantee that **EVERY** path exiting Desk Hub (clicking ANY 3D prop, clicking `Resume Station`, pulling the top ribbon, pressing `Esc`, or clicking `01–05`) immediately synchronizes `state.activeStation` via `callbacks.onStationChange(dest)` so the top ribbon ALWAYS flips cleanly back to **`Pull for Desk Hub`** and works 100% reliably on every click!
2. **Remove Desk Hub Rectangular Scene-Name Labels (`hubTapeGroup`):**
   - Completely delete the rectangular `01 PRINT KIOSK`, `02 DAILY ENUHRI`, `03 FIELD BOOK`, `04 CLIPBOARD`, `05 AIRMAIL`, `CRT WORKSTATION` masking-tape label meshes in Desk Hub! Let the real physical 3D props invite clicks directly with clean pointer cursor feedback.
3. **Fix Unprinted Newspaper Blink & Too-Fast `Printer → Hub` Flight (`world-scene.js`):**
   - When opening Desk Hub from an unprinted Act 1 (`printMode === 'idle'`), **NEVER extrude or blink the Newspaper onto the desk** — keep `extrudeAmt = 0.05` (just the peeking paper lip in the Printer!) until the user actually prints or selects Station 02!
   - Enforce a matching, lush **`850ms` cubic ease-in-out camera flight** in **BOTH directions** (`Printer → Hub`, `Hub → Printer`, and `Every Station ↔ Hub`)!
4. **Research-Grade 3D Desk Hub Camera: Smooth Spherical Orbit + Symmetric Laptop Touchpad Pinch & Wheel Zoom (`world-scene.js`, `main.js`):**
   - **Why Pass 4B Hub controls felt wonky, overly sensitive, and broke laptop pinch-out:**
     - Using `camera.up = (0, 0, -1)` near `pitch = 0` hit an overhead gimbal singularity; `0.0042 rad/px` was `3×` too fast; and Windows/Chrome trackpad pinch sends `wheel` events with `e.ctrlKey === true` & tiny `deltaY` (`±2`) which browser zoom intercepted or linear scaling barely moved.
   - **Mandatory Clean Tabletop Spherical Rig (`world-scene.js`):**
     - Parameterize the Hub camera using **Three.js `THREE.Spherical(radius, phi, theta)`** around `hubTarget` (centered near `(0, 0.15, 0.45)`) with **`camera.up = (0, 1, 0)`** (eliminates overhead gimbal flip completely!).
     - Clamp **`phi ∈ [0.10 rad (crisp near-overhead), 0.78 rad (~45° studio 3/4 view)]`** and **`theta ∈ [-0.65, +0.65] rad`**.
     - **Natural Studio Drag Sensitivity:** Scale pointer-drag cleanly by viewport size (`sensitivity = 1.35 / Math.min(width, height)` — roughly **`~0.0014 rad/px`** at `900px` height, `3×` calmer and butter-smooth!), with **critically damped inertia** (`1 - Math.exp(-11 * dt)`).
     - **100% Symmetric Laptop Touchpad Pinch & Wheel Zoom (Logarithmic):**
       - Inside `activeStation === 'hub'`, call **`e.preventDefault()` on ALL `wheel` events INCLUDING `e.ctrlKey === true` (trackpad pinch!)** so the browser never hijacks pinch-out!
       - Normalize wheel/pinch delta: `const norm = (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) * (e.ctrlKey ? 8.5 : 1.0);`
       - Apply **symmetric exponential zoom**: `hubZoomTarget = clamp(hubZoomTarget * Math.exp(norm * 0.0016), 0.42, 1.35)` — **pinching OUT and pinching IN (and scrolling out vs in) are 100% equally smooth and symmetric!**
     - Start Hub zoomed closer (`baseRadius` ~`15%` tighter framing the rectangular desk richly), and allow gentle optional right-drag / Shift-drag pan within `X ∈ [-5.5, +5.5], Z ∈ [-2.8, +2.8]` when zoomed in!

---

## 8. MANDATORY PASS 4C VERIFICATION GATE (HEADLESS CHROMIUM)

Run `node --check` on every `.js` file in `experiments/paper-desk/`, run `devpath/tests/validate_graph.mjs` (`283/283`) + `devpath/tests/test_graph_engine.mjs` (`24/24`), and execute a headless Chromium QA suite verifying:
1. **Act 1 Lamp, Clean Screen (`JENDRICK` + `PRINT DAILY ENUHRI`) & Zero CRT Click Hijack:**
   - Assert `"Skip to Desk Hub"` button is removed (`!rects['kiosk-skip-hub']`), `crt-pc` hit-rect is NOT projected over Act 1 (`!rects['crt-pc']`), clicking the **far-left edge** of `PRINT DAILY ENUHRI` starts printing (`printMode === 'printing'`) and does NOT open the CRT toast!
2. **Act 2 Zero Tray-Lip Phasing, 72% Foil (No Quick Reveal) & Passive 1.5s Hover-Zoom:**
   - Assert `trayLip` sits cleanly below paper exit curve (`trayClearance >= 0.012`), `0` quick-reveal hit-targets, auto-reveal threshold `=== 72%` (`50%` stays covered, `>= 72%` dissolves!).
   - Move cursor onto `UDM-RADAR` screenshot plate at `S = 0.15` **WITHOUT pressing mouse button**, wait `1.6s` → assert `hoverZoomActive === true` and `camY` drops cleanly; move cursor off → assert `hoverZoomActive === false` AND **`Math.abs(worldScrollSmooth - 0.15) < 0.005`** (ZERO jump back to top of newspaper!).
3. **Act 3 Equal Page Heights, Hover-Floating Passport Seals, Canonical `"How I Contribute"` Toolkit & 3D Dog-Ears:**
   - Assert `maxStack - minStack <= 0.03` (Spread 1 & Spread 3 left/right height delta `<= 3px`!), hovering `udm-bsit` lifts the 3D hover-seal mesh (`hoverSealZ > passportTopZ + 0.02`), clicking stamps Diary with **ZERO blue highlight bar**, Spreads 2 & 3 contain all 6 canonical `"How I contribute"` titles (`UI & interface direction` .. `Cloud & platform exploration`) with **ZERO vertical colored bars**, **ZERO rectangular page-turn UI boxes**, and **3D dog-ear corner meshes** present & clickable!
4. **Act 4 First-Loop Twitching Wad, Sealed Prop Borders, Centered Clipboard & Bigger Inspect Mode:**
   - On very first visit to Act 3 (before visiting Act 4!), assert **1 crumpled wad sits above the ink pad & twitches (`inFirstLoopPeekZone === true`)**!
   - Assert fountain pen sits steeply tilted/vertical in left blue zone, props seal BOTH red-circle gaps, flicking wads toward any edge bounces cleanly inside viewport bounds, Clipboard sits centered vertically, and Inspect Mode papers scale to **`>= 74%` viewport height**!
5. **Act 5 Pure Scroll Down Résumé → Visible Reverse Quarter-Fold → Seamless Act 1 Loop:**
   - Assert free-grab pan is removed (`act5Drag === null`), scrolling down unfolded Résumé smoothly glides down the page, and continuing past bottom visibly plays **`refoldY → refoldX → refoldSlide`** before/while gliding back to Act 1 Printer (`extrudeAmt: 1.0 → 0.05`)!
6. **Reliable Pull-Ribbon, No Unprinted-Newspaper Blink, Zero Hub Tape Labels & Spherical Orbit + Symmetric Pinch-Zoom Hub:**
   - Enter Desk Hub from **unprinted Act 1** → assert `extrudeAmt <= 0.06` (Newspaper does NOT blink into view!) AND flight duration `>= 750ms` BOTH ways!
   - Assert `hubTapeLabelsCount === 0` (all rectangular Desk Hub scene labels removed!).
   - Click a 3D prop from Hub → assert top pull-ribbon label immediately updates back to **`"Pull for Desk Hub"`** and clicking it re-opens Desk Hub cleanly!
   - Inside Hub: dispatch `wheel` with `ctrlKey: true, deltaY: -4` (pinch-in) AND `ctrlKey: true, deltaY: +4` (pinch-out) → assert **symmetric zoom in AND zoom out** (`hubZoom` decreases then returns cleanly!), and drag 100px → assert smooth calm Spherical `phi`/`theta` change (`< 0.20 rad` per 100px, `camera.up.y > 0.99` — zero gimbal wobble!).
7. **Zero-Pop, Responsive & Zero-Regression Matrix:**
   - `shadowMap.enabled === false`, `0` visible DOM slabs, `0` forbidden CSS filters, `0` `getImageData` calls, `0` console/page/HTTP `>= 400` errors, `0px` horizontal overflow across `1920×954`, `1440×900`, `1280×800`, `390×844`, `320×667`, `prefers-reduced-motion: reduce`, `/?entry=0`, and `/explore/`.
8. **Visual Screenshot Inspection Required (Inspect EVERY ONE of all 12 PNGs):**
   - `01-act1-lamp-repositioned-jendrick-print-edition-1440.png` (Clean lamp placement, big `JENDRICK`, single `PRINT DAILY ENUHRI` button, zero bezel glare, dark CRT side!)
   - `02-act2-zero-clip-tray-and-72pct-foil-1440.png` (Zero tray phasing, no Quick Reveal button, crisp press links!)
   - `03-act2-passive-hover-zoom-udm-radar-1440.png` (Passive 1.5s hover-zoom on mid-page UDM-RADAR plate!)
   - `04-act3-equal-height-passport-floating-seal-twitch-wad-1440.png` (Equal Spread 1 left/right heights, hover-floating Passport seal, clean Diary without blue bar, 3D curved dog-ear bottom-right, 1st-loop wad above ink pad!)
   - `05-act3-how-i-contribute-toolkit-no-bars-3d-dogears-1440.png` (Bold high-contrast canonical `"How I contribute"` Toolkit pages, zero vertical colored bars, 3D curved dog-ear corners!)
   - `06-act3-spread3-equal-heights-1440.png` (Spread 3 verifying equal left/right page heights!)
   - `07-act4-sealed-prop-borders-vertical-pen-centered-clipboard-1440.png` (Vertical/tilted pen left, top stacked mail + bottom prop sealing red gaps, centered Clipboard!)
   - `08-act4-bigger-inspect-paper-center-1440.png` (`>=76%` height center-screen 3D inspect paper!)
   - `09-act5-resume-mid-scroll-and-mid-refold-1440.png` (Mid-refold capture proving Résumé visibly folds back on scroll-out!)
   - `10-hub-unprinted-clean-no-tape-labels-1440.png` (Desk Hub entered from unprinted Act 1 — NO blinked newspaper, NO rectangular scene labels!)
   - `11-hub-spherical-orbit-and-pinch-zoom-1440.png` (Calm Spherical 3/4 orbit & zoomed-out Hub view!)
   - `12-mobile-390-and-320.png`

---

## 9. Commit, Push & Handoff Format
- Delete all temporary scratch QA scripts/PNGs outside the worktree before committing.
- Commit cleanly on `concept/paper-desk-prototype` (`feat(paper-desk): pass 4c final pre-pass-5 polish - lamp, zero-clip tray, passive hover zoom, equal book heights w/ 3d dog-ears & how-i-contribute, sealed arena, pure scroll resume loop, and spherical hub camera`).
- Push to `origin/concept/paper-desk-prototype` (updates PR #28; do NOT merge or deploy production).
- Report: commit SHA, live Vercel Preview URL (`/experiments/paper-desk/`), exact numeric QA proof across all 7 gates, visual inspection notes for all 12 captures, and confirmation that canonical `main`, `/`, `/explore/`, and `HACKATHON PROJECT` remain untouched.

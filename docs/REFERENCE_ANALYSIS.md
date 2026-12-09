# RAILVERSE 3D — Reference Analysis & Architecture Blueprint

> **Primary Visual & Interaction Authority:** `references/reference-reel.mp4` (`25.73s`, `30 fps`, `720×1280` vertical capture of a widescreen desktop viewport)  
> **3D & Production Methodology Reference:** `references/3d-ai-mastery-guide.pdf` (Omnya Lab — *3D AI Mastery*, 9 pages)

---

## 1. Executive Summary & Core Design Ethos

The reference reel demonstrates a **spatial-first, zero-chrome 3D booking experience** (*Dream of the Desert* concept by Omnya Lab). Rather than presenting a conventional web booking form, search widget, or static floorplan diagram, the entire website **is** a continuous real-time-feeling 3D journey through a single full-viewport canvas (`100vw × 100vh`) overlaid with minimal, translucent floating glass HUD elements.

Core principles that **must be preserved** in **RAILVERSE 3D**:
1. **Canvas-First Entry:** Zero marketing hero, navbar, or multi-step form walls. The user opens directly onto the train in its dramatic golden-hour environment.
2. **One Choice Per Step (`3d-ai-mastery-guide.pdf`, Step 02):** Every stage asks for exactly one intuitive spatial decision: **Choose Class** → **Choose Seat / Armchair / Cabin** → **Inspect View / Confirm Ticket**.
3. **Seamless Spatial Continuity:** Every transition is a physically motivated camera movement (exterior establishing → overhead crane-up → horizontal pan & zoom to carriage → vertical roof-entry dive to seated eye level → 240° interior exploration → pull-back to next coach or exterior departure).
4. **Diegetic & Tactile Floating Ticket UI:** The booking summary and primary conversion trigger appear as a physical-style translucent boarding pass floating directly over the live window view from the user's selected seat.
5. **Dual-Mode Playback:** Supports both **interactive user exploration** and an **autonomous tour / showcase mode** (`3d-ai-mastery-guide.pdf`, Step 05 & Lesson 06) that smoothly demonstrates all classes.

---

## 2. Timestamped Screen-by-Screen & Frame Breakdown

Analysis of `references/reference-reel.mp4` (`00:00.00` – `00:25.73`, sampled at `5 fps` / `0.2s` intervals across 128 frames):

| Time | Phase / Screen | Camera & Visual State | UI / HUD Overlay |
| :--- | :--- | :--- | :--- |
| `00:00.0 – 00:00.4` | **1. Initial Website Screen** | Full-bleed low 3/4 exterior shot of the silver-white & champagne-gold train on single ballasted track. Streamlined locomotive nose at left; sunlit desert dunes, boulders, and sandstone mesas against a low golden sun. | **None.** Clean 100% 3D viewport (`0` chrome). |
| `00:00.4 – 00:01.2` | **2. Overhead Crane-Up & Roof Reveal** | Camera cranes smoothly upward (`~15°` → `90°` nadir top-down) and pans right to frame 3 coaches horizontally. Coach roofs fade/cut away mid-flight, exposing interiors. | HUD remains hidden until overhead alignment settles. |
| `00:01.2 – 00:02.2` | **3. Class-Selection Interface** | Locked `90°` overhead view showing 3 adjacent cutaway carriages: **Economy** (left), **Premium** (center), **Royal Suite** (right). | **Bottom floating glass dock** (`Choose your class` + 3 class pills + dynamic CTA button). **Floating frosted carriage card** pops in above hovered carriage (`CARRIAGE 11`, `12`, `13`). |
| `00:02.2 – 00:03.0` | **4. Coach Zoom & Class Intro** | Camera pans left and zooms tightly onto **Carriage 13 (Economy)** so it fills `~90%` of viewport width. Luminous white/cyan mist bloom washes over the coach. | Centered display typography over coach: `CARRIAGE 13` / **`Economy`** / `Choose your seat`. Fades out cleanly once zoom settles. |
| `00:03.0 – 00:04.2` | **5. Overhead Seat Selection (Economy)** | Crisp top-down cutaway of `2+2` beige seats (`100 seats`) lit by warm interior spots and oblique desert sunlight. Cursor scrubs across seats `6B` → `15B` → `10A` → `12A`. | Hovered seat highlights; **floating rounded tooltip** (`SEAT · WINDOW`, `12A`, `Economy · SAR 7,125`) tracks seat; **bottom pill CTA** updates live (`Choose seat 12A →`). |
| `00:04.2 – 00:05.0` | **6. Camera Dive Into Carriage** | Clicking `Choose seat 12A →` triggers a fast vertical dive toward row 12, pitching `~45°` through the open cutaway roof past pleated curtains and headrests, landing at seated eye level. | UI fades out during the `~0.8s` camera flight. |
| `00:05.0 – 00:05.8` | **7. Floating Booking Ticket (Economy)** | Seated eye-level view facing the panoramic window (`12A`), framed by cream upholstery, white antimacassars, wood trim, scalloped valance, and desert sunset. | **Frosted boarding-pass card** floats center-screen with window thumbnail, journey metadata, `12A` barcode stub, livery stripes, and 4 integrated pill buttons. |
| `00:05.8 – 00:08.6` | **8. Interior Exploration (Economy)** | Clicking `View from my seat` fades out the ticket. User drags horizontally across `240°`, panning from the sunset window down the long `2+2` coach aisle with ceiling dome lights. | Bottom center micro-label `DRAG TO LOOK AROUND · 240°` above 3-pill HUD: `← Back to my ticket`, `Book seat 12A · SAR 7,125`, `Want more? Premium →`. |
| `00:08.6 – 00:09.6` | **9. Coach-to-Coach Transition (Eco → Prem)** | Clicking `Want more? Premium →` reverses the dive: camera pulls upward through the Economy cutaway roof, rotates back to `90°` nadir, and pans right to center **Carriage 12**. | `CARRIAGE 12` / **`Premium`** / `Choose your armchair` fades in over luminous mist bloom. |
| `00:09.6 – 00:11.6` | **10. Overhead Seat Selection (Premium)** | Top-down cutaway of `1+1` emerald velvet armchairs (`38 armchairs`) flanking a diamond-patterned runner. Cursor hovers `8C` → `11A`. | Emerald glass tooltip (`ARMCHAIR · WINDOW`, `11A`, `Premium · SAR 24,375`) + mint-gold bottom CTA `Choose armchair 11A →`. |
| `00:11.6 – 00:16.0` | **11. Premium Dive, Ticket & 240° Tour** | Camera dives into row 10 (`10A`), displays **Premium** ticket (emerald stub + gold CTA), then fades into `240°` interior drag showcasing emerald tufted velvet chairs, brass sconces, and gloss timber vault ceiling. | `DRAG TO LOOK AROUND · 240°` + `← Back to my ticket`, `Book armchair 10A · SAR 24,375`, `Want more? Royal Suite →`. |
| `00:16.0 – 00:17.2` | **12. Coach-to-Coach Transition (Prem → Royal)** | Clicking `Want more? Royal Suite →` pulls up to overhead nadir and pans right to **Carriage 11 (Royal Suite)**. | `CARRIAGE 11` / **`Royal Suite`** / `Choose your cabin` centered over mist bloom. |
| `00:17.2 – 00:19.2` | **13. Overhead Cabin Selection (Royal Suite)** | Top-down cutaway of `3` full-width private suites (`A`, `B`, `C`) with side corridor, double beds, sofas, and en-suite baths. Cursor hovers `A` → `C` → `B`. | Dark bronze glass tooltip (`CABIN · DOUBLE BED`, `B`, `Royal Suite · SAR 86,250`) + gold bottom CTA `Choose cabin B →`. |
| `00:19.2 – 00:24.0` | **14. Royal Suite Dive, Ticket & 240° Tour** | Camera dives into Cabin B facing the desert sunset window, displays dark-luxe **Royal Suite** boarding pass (`2 · all meals`, `BUTLER: Private`), then pans `240°` across emerald headboard, burnt-orange cushion, geometric diamond wood marquetry, and wall sconces. | `DRAG TO LOOK AROUND · 240°` + `← Back to my ticket`, `Book the Royal Suite · SAR 86,250` (upsell pill omitted on top tier). |
| `00:24.0 – 00:25.7` | **15. Exterior Departure Pull-Out** | Camera glides outward through the panoramic cabin window to a medium side view showing the `"Dream of the Desert"` flank branding, then pulls back to a heroic wide profile against the sunlit sandstone mesa. | Clean 3D exit shot (no UI clutter), closing the visual loop. |

---

## 3. Interaction Sequence & State Machine

```mermaid
stateDiagram-v2
    [*] --> EstablishingExterior: Page Load (Auto-intro)
    EstablishingExterior --> ClassOverview: 1.2s Crane-Up + Roof Cutaway
    ClassOverview --> CarriageSeatPicker: Select Class / Click Carriage
    CarriageSeatPicker --> ClassOverview: Esc / Back to Overview
    CarriageSeatPicker --> SeatEntryDive: Click "Choose seat/armchair/cabin X ->"
    SeatEntryDive --> FloatingTicket: 1.0s Dive + Roof Restore
    FloatingTicket --> InteriorExplore: Click "View from my seat/cabin"
    InteriorExplore --> FloatingTicket: Click "<- Back to my ticket"
    FloatingTicket --> CarriageSeatPicker: Click "Choose another seat/cabin" (Pull-up)
    FloatingTicket --> CarriageTransition: Click "Want more? [Next Class] ->"
    InteriorExplore --> CarriageTransition: Click "Want more? [Next Class] ->"
    CarriageTransition --> CarriageSeatPicker: Overhead Pan to Next Coach
    FloatingTicket --> TicketConfirmed: Click "Book [Selection] · Price"
    InteriorExplore --> TicketConfirmed: Click "Book [Selection] · Price"
    TicketConfirmed --> ExteriorDeparture: Confirm / View Departure
    ExteriorDeparture --> ClassOverview: Book Another / Replay
```

### Key Interaction Rules Observed
1. **Hover-to-Preview, Click-to-Commit:**
   - In **Class Overview**, hovering over a carriage or its bottom pill immediately updates the active pill highlight, swaps the bottom CTA color/label (`Choose [Class] →`), and displays the corresponding `CARRIAGE XX` floating info card above that carriage.
   - In **Overhead Seat Picker**, moving the cursor across seats/cabins continuously updates the glowing mesh highlight, moves the anchored tooltip above that seat, and updates the bottom CTA (`Choose seat 12A →`). Clicking either the seat mesh directly or the bottom CTA commits the selection and starts the dive.
2. **Continuous Tier Upgrade Loop:**
   - Users are never trapped in a lower tier. Both the **Floating Ticket** and **Interior Explore HUD** provide an explicit upsell pill (`Want more? Premium →` / `Want more? Royal Suite →`) that triggers a smooth overhead coach-to-coach flight.
3. **240° Constrained Interior Orbit:**
   - Dragging inside the carriage rotates the camera from `yaw = -120°` to `+120°` around the seated/cabin viewpoint (centered on looking out the window and panning toward the aisle/opposite wall), preventing disorienting full-360° back-of-seat clipping while still revealing the full breadth of the coach.

---

## 4. Camera Transition Specifications

| Transition | Start Pose | End Pose | Duration & Easing | Special Effects |
| :--- | :--- | :--- | :--- | :--- |
| **Intro Crane-Up** | Low 3/4 exterior (`pos: [-28, 3.2, 22]`, looking at locomotive/coaches) | High `90°` nadir (`pos: [0, 38, 0.01]`, looking at train center) | `~1.2s`, `cubic-bezier(0.22, 1, 0.36, 1)` | Cutaway roof cross-dissolve (`y`-clip or opacity fade `0.4s → 1.0s`). |
| **Overview → Single Coach** | Multi-coach nadir (`y ≈ 38m`, FOV `38°`) | Single-coach centered nadir (`y ≈ 17m`, `x = coachCenterX`) | `~0.9s`, smooth ease-in-out | Soft horizontal mist/glow sweeps across target carriage while centered class title fades in/out. |
| **Overhead → Seat Interior** | `90°` nadir above chosen carriage | Seated eye-level inside selected seat/cabin (`y ≈ 1.45m`) facing panoramic window | `~1.0s`, multi-keyframe spline (vertical drop → `45°` cutaway tilt → level eye-line) | Roof shell restores seamlessly (`opacity 0 → 1`) once camera passes `y < 2.6m` so ceiling fixtures are visible inside. |
| **Interior → Next Coach** | Seated eye-level inside current coach | `90°` nadir above current coach → horizontal slide to next coach | `~1.3s` (`0.6s` pull-up + `0.7s` lateral pan) | Roof peels open as camera ascends past `y > 2.6m`; next class intro bloom triggers on arrival. |
| **Interior → Exterior Exit** | Seated/cabin view looking toward window | Wide exterior profile (`pos: [coachX + 6, 3.0, 26]`) | `~1.8s`, smooth exponential ease-out | Camera passes smoothly through window glass (`alpha/clip` threshold disabled during pass-through). |

> **Methodology Alignment (`3d-ai-mastery-guide.pdf`, Step 04):** Every transition uses **one clean, continuous camera move** without harsh jump cuts or warping, ensuring spatial orientation is never lost between exterior, floorplan, and interior.

---

## 5. UI Layout & Visual Design System

### A. Visual Aesthetic & Glassmorphism
- **Zero opaque sidebars or heavy web navbars.** All UI floats cleanly over the 3D canvas with generous breathing room (`20px–28px` screen margins).
- **Theme-Adaptive Accents per Class:**
  - **Tier 1 (Economy / Chair Car):** Frosted warm cream/ivory glass (`rgba(248, 246, 240, 0.85)`), crisp dark slate ink (`#181A1F`), ice-blue (`#B8DFF8`) & teal (`#159978`) action pills.
  - **Tier 2 (Premium / Executive):** Frosted emerald-sage tint (`rgba(28, 86, 70, 0.72)`), crisp white text, emerald-to-champagne gradient accents, champagne-gold (`#E8D58E`) primary CTA.
  - **Tier 3 (Royal Suite / 1A Coupe):** Dark espresso/obsidian smoked glass (`rgba(22, 18, 16, 0.78)`), champagne-gold foil (`#E6D38A`) borders & badges, warm amber highlights.
- **Typography:** Clean geometric sans-serif (e.g., `Inter` / `Plus Jakarta Sans` + subtle tabular numerals for fares, seat codes, and boarding times; uppercase wide-tracked `10px–11px` micro-labels for `CARRIAGE`, `JOURNEY`, `DEPARTS`, `BOARDING`, `SEAT`).

### B. Component-by-Component Layout

1. **Class Selection Dock (Bottom Center — Overview Mode)**
   - Single capsule bar (`height: ~56px`, `border-radius: 999px`, `backdrop-filter: blur(16px)`, `1px solid rgba(255,255,255,0.28)`).
   - Left: Bold title (`Choose your class`) + muted subtitle (`[Route] · [Duration]`).
   - Middle: 3 radio-style pills with colored status dots (`• Tier 1 Price`, `• Tier 2 Price`, `• Tier 3 Price`).
   - Right: Dynamic primary pill CTA (`Choose [Selected Class] →`).

2. **Carriage Floating Info Card (Above Hovered/Selected Coach)**
   - Anchored in 2D screen space projected from the 3D carriage's top-center world anchor (`y` offset above roof rail).
   - Contains: Micro-label (`CARRIAGE XX`), large class name, price line (`₹X,XXX per guest`), and 2 concise bullet specs (`• Seat count & layout`, `• Key privilege`).

3. **Overhead Seat / Cabin Tooltip & Action Pill**
   - **Tooltip:** Floating rounded card (`min-width: 150px`, `border-radius: 14px`, subtle drop shadow) hovering directly above the cursor's active seat/cabin:
     - Top micro-label: `SEAT · WINDOW` / `SEAT · AISLE` / `ARMCHAIR · WINDOW` / `CABIN · DOUBLE BED`
     - Large bold identifier: `12A`, `10A`, `B`
     - Sub-line: `[Class] · [Fare]`
   - **Bottom Pill CTA:** Centered single pill (`bottom: 24px`) with outer halo ring: `Choose seat 12A →` / `Choose armchair 11A →` / `Choose cabin B →`.

4. **Floating Boarding-Pass Ticket Card (Seated View)**
   - Centered modal-free floating pass (`width: min(680px, 78vw)`, `aspect-ratio: ~1.85:1`, `border-radius: 18px`) with **top & bottom semi-circular perforation notches** aligning with a vertical dashed tear line (`70% / 30%` split):
     - **Left Column (`22%`):** Rounded-square framed live/snapshot thumbnail of the seat's window view.
     - **Center Column (`48%`):** Brand emblem & name, Class title + position tag pill, `2×3` metadata grid (`JOURNEY`, `DEPARTS`, `BOARDING`, `FROM`/`GUESTS`, `CARRIAGE`, `SEAT`/`ARMCHAIR`/`BUTLER`), and `RAILVERSE 3D` mark.
     - **Right Stub (`30%`):** Micro-label (`SEAT` / `ARMCHAIR` / `CABIN`), hero seat/cabin code (`12A`), vertical barcode graphic, and formatted price (`per guest` / `for two`).
     - **Lower Stripe Band:** Multi-line horizontal train livery stripes (gold, ivory, slate/indigo) spanning the full card width.
     - **Integrated Action Footer (4 pills across bottom):**
       1. `Book [item] · [Price]` (primary conversion CTA)
       2. `View from my [seat/armchair/cabin]` (eye/orbit icon — hides card for `240°` look-around)
       3. `Choose another [seat/armchair/cabin]` (grid icon — returns to overhead carriage map)
       4. `Want more? [Next Tier] →` (upsell pill; omitted on top tier)

5. **Interior Exploration HUD (Bottom Center — Look-Around Mode)**
   - Centered micro-hint above buttons: `DRAG TO LOOK AROUND · 240°` (`10px`, uppercase, `letter-spacing: 0.14em`, `opacity: 0.85`).
   - Horizontal row of 2–3 pills: `← Back to my ticket` | `Book [item] · [Price]` | `Want more? [Next Tier] →`.

---

## 6. Animation & Motion Requirements

1. **60 fps Real-Time Camera Rig:** Damped spring/cubic interpolation between named camera presets; zero abrupt snapping.
2. **Roof Cutaway Choreography:**
   - In overhead mode, carriage roofs are either smoothly clipped via a vertical shader/clipping plane or cross-faded out (`opacity` + subtle upward lift of `0.3m`) while keeping upper wall trims crisp.
   - When diving into a seat, the roof restores at `y ≈ 2.6m` so interior reflections and ceiling lights remain physically enclosed.
3. **Class Intro Mist Bloom:** When zooming into a newly selected coach, a radial soft-glow overlay and centered title animate in (`opacity 0 → 1`, subtle scale `1.04 → 1.0`, `0.5s`) and dissolve cleanly (`0.6s`) to expose the interactive seats.
4. **Interactive Seat Highlighting:** Raycast hover smoothly pulses emissive tint / subtle rim highlight on the hovered seat or cabin mesh (`transition ~120ms`).
5. **Subtle Environmental Life:**
   - Subtle heat-haze / golden dust motes drifting near window sunbeams inside the cabin.
   - Gentle carriage suspension micro-sway or smooth forward rolling motion during the final exterior departure shot (`f_120`–`f_128`), with rotating bogie wheels and passing sleepers.
6. **Optional Auto-Tour Mode:** A toggleable `"Auto Tour"` button (subtle corner control) that automatically plays through the reference reel's exact sequence (`Overview → Economy → Premium → Royal Suite → Exterior`) for hands-free showcase.

---

## 7. 3D Modelling & Rendering Requirements (from `3d-ai-mastery-guide.pdf`)

Following Omnya Lab's **Step 01 ("The 3D in Code")** methodology adapted for an interactive real-time Three.js / React Three Fiber web experience:

1. **Strict Real-Metre Measurements (`1 unit = 1 metre`):**
   - **Indian Broad Gauge Track:** `1.676 m` rail gauge (`5 ft 6 in`), `~3.4 m` crushed stone ballast bed width, PSC concrete sleepers every `0.60 m`.
   - **Coach Envelope (LHB Luxury Standard):** Length `23.54 m` (or `24.0 m` with vestibules), width `3.24 m`, floor height `1.32 m` above rail head, total roof height `4.03 m`, interior ceiling height `~2.45 m`.
   - **Seat / Cabin Pitches:**
     - Tier 1 (`2+2`): Row pitch `~0.88 m`, seat width `0.50 m`, central aisle `0.54 m`.
     - Tier 2 (`1+1`): Row pitch `~1.08 m`, armchair width `0.68 m`, wide central runner `~1.20 m`.
     - Tier 3 (`Suites`): `3` cabins × `~6.8 m` length each, `0.78 m` side corridor, `1.50 m × 2.00 m` double bed + en-suite wet room + lounge settee.
2. **Semantic Named Scene Hierarchy:**
   - Every interactable element carries structured `userData` / mesh naming (`coach_C3_economy`, `seat_12A`, `armchair_10A`, `cabin_B`, `roof_C3`) enabling instant O(1) lookup for camera focus targets, tooltip screen-space projection, and individual mesh highlighting.
3. **InstancedMesh Optimization (`Prompt 1` rule):**
   - All repeating geometry uses `THREE.InstancedMesh` (with per-instance color/matrix attributes for hover highlights):
     - Sleepers, rail fasteners, exterior window frames, bogie wheelsets.
     - Economy seat frames, cushions, and white antimacassars (`78–100` instances).
     - Premium armchairs (`36–38` instances), ceiling dome lights, scalloped valances, and curtain panels.
4. **Photoreal WebGL Materials & Lighting (`Prompt 1 & 2` fidelity in real time):**
   - **Lighting:** Low-angle golden-hour `DirectionalLight` (warm `#FFB36B`, casting soft PCF shadows across dunes, seats, and cabins), cool sky-blue hemisphere fill (`#8CB4E8` / `#C47B52`), plus warm `PointLight` / emissive ceiling domes (`#FFE2B0`) inside each coach.
   - **Materials:** `MeshPhysicalMaterial` with `clearcoat` for glossy rosewood/teak paneling and metallic exterior paint; `sheen` & subtle fabric normal/bump maps for emerald velvet and khadi-beige upholstery; procedural canvas textures for diamond runner carpets, Rajasthani wood marquetry, and exterior livery typography.
   - **Post-Processing / Tone Mapping:** `ACESFilmicToneMapping`, subtle bloom on sunlight & ceiling globes, and desert horizon atmospheric fog.

---

## 8. Indian Railway Adaptations

To honor the visual authority of the reference reel while grounding every detail authentically in an **Indian Railway** context:

| Dimension | Reference Reel (*Dream of the Desert*) | RAILVERSE 3D (*Swarna Marwar / Thar Heritage Express*) |
| :--- | :--- | :--- |
| **Route & Brand** | *Dream of the Desert* · `Shadows of Aja · 2 nights` · `Riyadh North` | **THAR HERITAGE EXPRESS** *(IRCTC Luxury Concept)* · `Dunes of Jaisalmer · 2 nights` · `Jodhpur Jn (JU) → Jaisalmer (JSM)` |
| **Environment** | Red Saudi sand dunes, desert scrub, sandstone mesas, low sunset | **Thar Desert (Marwar), Rajasthan:** Golden-ochre wind-rippled dunes, desert *khejri* scrub, distant **Jaisalmer/Mehrangarh-style sandstone fort/butte** silhouette under a warm saffron-to-indigo sunset sky |
| **Track & Train** | Standard gauge desert train, white/gold livery, streamlined nose | **1,676 mm Indian Broad Gauge** concrete-sleeper ballasted track; **Aerodynamic WAP-7 / Vande-Heritage lead locomotive** pulling **3 LHB-proportioned luxury coaches** in ivory-cream, brushed steel & royal saffron-gold pinstripe livery |
| **Coach 1 (Left — Economy)** | `Carriage 13 · Economy` (`2+2`, 100 seats, `SAR 7,125`) | **Coach C3 · AC Chair Car (CC)** — `76 seats, 2 + 2` · `Window or aisle` · Warm khadi-beige reclining seats, white antimacassars, teak armrests, scalloped cream valances, brass window trim · **`₹1,850` per guest** |
| **Coach 2 (Center — Premium)** | `Carriage 12 · Premium` (`1+1`, 38 armchairs, `SAR 24,375`) | **Coach E1 · Executive Anubhuti (EC)** — `34 armchairs, 1 + 1` · `Every armchair by a window` · Deep peacock-emerald tufted velvet armchairs, Jaipur diamond-motif runner carpet, rosewood wainscoting, brass sconces · **`₹6,450` per guest** |
| **Coach 3 (Right — Royal Suite)** | `Carriage 11 · Royal Suite` (`3 cabins`, `SAR 86,250 for two`) | **Coach H1 · Maharaja Suite (1A)** — `3 private cabins (A, B, C)` · `Double bed, private suite` · Burma-teak & Rajasthani *jharokha* diamond inlay walls, emerald velvet headboard, marigold-saffron bolster/accent pillow, private khidmatgar/butler · **`₹48,500` for two** (`2 · all meals`) |
| **Ticket & Confirmation** | Boarding pass stub (`12A`, `10A`, `B`), barcode, `Book ...` CTA | **IRCTC-inspired Luxury Boarding Pass:** `PNR` confirmation stamp (`CNF`), QR + barcode, departure platform (`PF 01`), passenger count, downloadable/printable pass modal-free overlay, and optional **Departure Camera Pullback** |

---

## 9. Proposed Development Architecture

### Tech Stack
- **Framework:** `React 19` + `TypeScript` + `Vite` (fast HMR, clean modular bundling)
- **3D Engine:** `Three.js` + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` (native React state integration, `InstancedMesh` ergonomics, ACESFilmic & selective bloom)
- **State Management:** `Zustand` (single source of truth for `viewMode`, `selectedClass`, `hoveredSeatId`, `selectedSeatId`, `bookingConfirmed`, `autoTourActive`, and camera target keyframes)
- **Styling & UI:** `Tailwind CSS` + custom CSS glassmorphism utilities (`backdrop-filter`, perforated ticket SVG/CSS masks) + `lucide-react` icons

### Modular Directory Structure
```text
railverse-3d/
├── docs/
│   └── REFERENCE_ANALYSIS.md        # This specification & checklist
├── references/                      # Original reference reel & PDF guide
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx                      # Fullscreen R3F Canvas + HUD Layer + Auto-Tour Controller
│   ├── store/
│   │   └── useBookingStore.ts       # State machine, active class/seat, PNR confirmation, tour state
│   ├── data/
│   │   └── trainConfig.ts           # Real-metre Indian LHB dimensions, coach specs, seat maps, fares (₹)
│   ├── three/
│   │   ├── SceneRoot.tsx            # Sky, golden-hour lighting, fog, post-processing, camera rig
│   │   ├── CameraController.tsx     # Keyframe spline flights + constrained 240° interior drag-orbit
│   │   ├── DesertEnvironment.tsx    # Thar dunes shader/terrain, broad-gauge track, sleepers, sandstone fort/butte
│   │   ├── TrainAssembly.tsx        # Locomotive + 3 cutaway coaches + roof fade choreography
│   │   ├── coaches/
│   │   │   ├── EconomyCoach.tsx     # Coach C3: 2+2 instanced khadi seats, valances, ceiling domes
│   │   │   ├── ExecutiveCoach.tsx   # Coach E1: 1+1 emerald armchairs, Jaipur runner, rosewood walls
│   │   │   └── MaharajaSuiteCoach.tsx # Coach H1: 3 private suites, double beds, jharokha inlay walls
│   │   └── textures/
│   │       └── proceduralTextures.ts # Canvas PBR maps (diamond carpet, teak marquetry, train livery)
│   └── components/
│       ├── ClassSelectionDock.tsx   # Bottom glass dock + projected carriage hover cards
│       ├── ClassIntroOverlay.tsx    # Luminous mist bloom + centered carriage title transition
│       ├── SeatPickerOverlay.tsx    # Projected seat/cabin tooltip + live bottom pill CTA
│       ├── FloatingTicketCard.tsx   # Perforated boarding pass + confirmed PNR view
│       └── InteriorExploreHud.tsx   # "DRAG TO LOOK AROUND · 240°" + 3-pill navigation bar
└── package.json
```

---

## 10. Implementation Checklist

### Phase 1 — Project Scaffold & Design Tokens
- [ ] Initialize Vite + React + TypeScript + Tailwind CSS + Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `zustand`, `lucide-react`).
- [ ] Create `src/data/trainConfig.ts` with exact real-metre Indian Broad Gauge (`1.676 m`) & LHB coach (`23.54 m × 3.24 m`) measurements, seat coordinate generators for `C3` (`2+2`), `E1` (`1+1`), and `H1` (`Cabins A, B, C`), and INR pricing.
- [ ] Create `src/store/useBookingStore.ts` implementing the full interaction state machine (`establishing` → `overview` → `classIntro` → `seatPicker` → `diving` → `ticket` → `interior` → `confirmed` → `departure`).

### Phase 2 — Environment, Broad-Gauge Track & Exterior Train
- [ ] Build `DesertEnvironment.tsx`: wind-rippled Thar Desert terrain mesh, scattered scrub/rocks (`InstancedMesh`), distant red-sandstone Jaisalmer/Marwar mesa silhouette, warm sunset sky dome, and golden-hour `DirectionalLight` with crisp shadows.
- [ ] Build Indian Broad Gauge track (`1.676 m` steel rails, crushed ballast bed, instanced PSC sleepers).
- [ ] Build aerodynamic Indian heritage locomotive (`WAP-7 / Vande-Heritage` nose) + 3 LHB coach shells with ivory/brushed-steel & saffron-gold livery and animated cutaway roof system.

### Phase 3 — Three Distinct Cutaway & Full-Enclosure Coach Interiors
- [ ] Build procedural PBR canvas textures (`proceduralTextures.ts`): Jaipur diamond runner carpet, Burma-teak & diamond *jharokha* marquetry panels, seat fabric weaves, and exterior crest decals.
- [ ] Build `EconomyCoach.tsx` (`C3`): instanced `2+2` khadi-beige seats with white antimacassars, wood armrests, scalloped window valances, curtains, ceiling disc lights, and per-seat hover/selected raycasting.
- [ ] Build `ExecutiveCoach.tsx` (`E1`): instanced `1+1` peacock-emerald tufted velvet armchairs, diamond aisle carpet, rosewood wainscoting, brass wall lamps, and glossy barrel-vault ceiling.
- [ ] Build `MaharajaSuiteCoach.tsx` (`H1`): 3 private cabins (`A`, `B`, `C`) with double beds, emerald headboards, saffron cushions, lounge sofas, side corridor, inlaid feature walls, and bedside sconces.

### Phase 4 — Cinematic Camera Choreography & 240° Interior Rig
- [ ] Implement `CameraController.tsx` with smooth spline flights for:
  - Initial 3/4 exterior → overhead crane-up (`1.2s`).
  - Overhead overview ↔ zoomed single-coach framing (`0.9s`).
  - Overhead → roof-entry dive to exact selected seat/cabin eye-level (`1.0s`) with roof restoration threshold at `y = 2.6m`.
  - Coach-to-coach pull-up & lateral pan (`1.3s`).
  - Constrained `240°` horizontal drag-orbit + subtle vertical pitch inside every coach.
  - Final departure pull-out through cabin window to wide exterior profile (`1.8s`).

### Phase 5 — Spatial HUD, Floating Ticket & Confirmation Experience
- [ ] Build `ClassSelectionDock.tsx` with 3D-to-2D projected `CARRIAGE` info cards and dynamic class CTA.
- [ ] Build `ClassIntroOverlay.tsx` luminous mist reveal banner.
- [ ] Build `SeatPickerOverlay.tsx` with live cursor-tracked seat/cabin tooltip and bottom confirmation pill.
- [ ] Build `FloatingTicketCard.tsx` with notched boarding-pass geometry, live window thumbnail, Indian Railway metadata (`Jodhpur Jn → Jaisalmer`, `PNR`, `PF`), horizontal livery stripes, and in-place `Confirmed E-Ticket` state (`CNF` badge + QR/barcode + `Watch Departure` trigger).
- [ ] Build `InteriorExploreHud.tsx` (`DRAG TO LOOK AROUND · 240°` + `← Back to my ticket` / `Book ...` / `Want more? ... →`).

### Phase 6 — Polish, Auto-Tour & Verification
- [ ] Add subtle **Auto-Tour** playback toggle matching the reference reel's seamless walkthrough (`C3 → E1 → H1 → Exterior`).
- [ ] Tune ACESFilmic tone mapping, bloom, mobile/desktop responsiveness, and `InstancedMesh` draw calls (`60 fps` target).
- [ ] Verify end-to-end user flows in browser (every class, seat hover/click, dive transition, `240°` drag, upsell transition, ticket confirmation, and departure animation).

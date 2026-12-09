# RAILVERSE 3D — Visual Fidelity Audit vs. `references/reference-reel.mp4`

**Primary Visual Authority:** `references/reference-reel.mp4` (`25.73s` spatial 3D train booking showcase)  
**Target:** Live **RAILVERSE 3D** web application (`/experience/12490` & `/experience/14810`)

---

## 1. Point-by-Point Visual Comparison

| # | Evaluation Criterion | `references/reference-reel.mp4` | Initial RAILVERSE 3D State | Corrected RAILVERSE 3D State |
|---|---|---|---|---|
| **1** | **Initial camera position** | Low 3/4 trackside shot (`~4–5m` height) showing locomotive + 3 coaches against desert horizon with zero UI clutter (`00:00`). | Aerial bird's-eye angle (`y = 13.5m, z = 32m`) transitioning after only `350ms` (`01_landing.png` already mid-crane). | Tuned `LANDING_CAMERA` to `[centerX - 30, 4.8, 23]` (`fov 38`) and extended intro hold to `650ms` so the low-angle 3/4 train hero shot establishes clearly before craning up. |
| **2** | **Overall train composition** | 3-coach desert train with streamlined lead locomotive, warm interior light glow, dunes & sandstone mesas (`00:01`). | Broad-gauge `1,676 mm` LHB 3-coach rake (`C3`, `E1`, `H1`) + WAP/Vande-Heritage nose; outer ends slightly tight at `y = 44m`. | Pulled `TRAIN_OVERVIEW_CAMERA` to `y = 48m` (`68m` for 6-coach rake) so all coaches frame cleanly inside the viewport. |
| **3** | **Train-to-coach camera transition** | Smooth overhead crane/pan (`~0.9s`) + centered class intro typography & mist bloom (`00:02`). | GSAP timeline (`gsap.ticker.lagSmoothing(0)`) + `ClassIntroOverlay` mist bloom. | Preserved smooth `power2.inOut` transitions and verified zero jump cuts or overlapping timelines. |
| **4** | **Overhead cutaway experience** | Crisp top-down carriage filling `~90–95%` width; seats unobstructed by ceiling rails (`00:03`). | `CUTAWAY_CAMERA` at `y = 18.8m`; luggage rack bars remained visible over window seats and obstructed `BERTH_CAMERA`. | Tightened `CUTAWAY_CAMERA` to `y = 17.2m` and hid `luggage_racks` whenever `isCutaway === true`, leaving every seat/berth completely clear from above. |
| **5** | **Seat selection animation** | Hovering/clicking highlights seat cleanly and floats rounded tooltip (`SEAT · WINDOW`, code, fare) above seat (`00:03`). | Emerald highlight + `SeatTooltipOverlay` card; luggage rack bar cut across `1C` in `BERTH_CAMERA`. | Unobstructed `BERTH_CAMERA` framing the emerald-highlighted unit with 4-action Floating Selection Card. |
| **6** | **Camera entry into the coach** | Fast roof-entry dive (`~0.8–1.0s`) landing at seated eye level (`00:04`–`00:05`). | Doorway-through-aisle entry (`exteriorApproach -> vestibuleThreshold -> aisleEntry -> INTERIOR_CAMERA`) required by interior exploration spec. | Preserved doorway-to-aisle entry while aligning `aisleEntry` along the unobstructed corridor (`z = 0.82` / `0.0`) so zero partition walls clip during entry. |
| **7** | **Interior exploration** | Seated window-aisle diagonal view (`y ≈ 1.05m` above floor) showing plush seats, curtains, ceiling domes, and desert window (`00:06`, `00:12`, `00:21`). | `CC`/`EC` `INTERIOR_CAMERA` sat at `eyeY = floorY + 1.38`, `z = 0` looking perpendicularly out the window (only headrest tips visible above HUD). | Repositioned `CC`/`EC` `INTERIOR_CAMERA` to seated diagonal framing (`camX = bx - 1.55`, `eyeY = floorY + 1.08`, `eyeZ = ±0.28`, `fov 52`) and added interior draped window curtains (`#D8CBB8` / `#145345`), matching the Reel's interior depth & window framing. |
| **8** | **Floating UI positioning** | Minimal bottom floating dock (`Choose your class`), projected carriage card above coach, centered floating pass, bottom look-around pills. | Consistent glassmorphic bottom dock, projected carriage callout, floating selection card, and responsive mobile/desktop `InteriorExploreHud` (`Drag or swipe to look · Moving view`). | Preserved all functional booking controls, copy/PDF/verify actions, and responsive mobile layout without obstructing the window or berth center. |
| **9** | **Animation timing and smoothness** | Continuous `60 fps` GSAP/spline motion without jarring pauses or lag spikes. | `gsap.ticker.lagSmoothing(0)` eliminated headless software WebGL slowdown. | Verified smooth multi-stage transitions and real-time `useFrame` moving landscape parallax in `INTERIOR_CAMERA` / `CABIN_CAMERA`. |
| **10** | **Booking interface transitions** | Seamless transition from 3D seat/interior directly into boarding pass & checkout. | `Continue booking` transitions smoothly (`220ms`) into `/booking/passengers` -> `/booking/review` -> `/booking/payment` -> `/ticket/RV-DEMO-*`. | Confirmed train `#14810` / `#12490`, coach, class, and berth preference persist end-to-end across all booking pages. |

---

## 2. Remaining Authentic Indian Railway Differences (Intentional)

1. **Indian Broad Gauge & Class Diversity:** Unlike the Reel's 3 luxury-only Middle Eastern coaches, RAILVERSE 3D supports both the 3-coach Heritage configuration (`12490`) and the full 6-class Indian Railways LHB configuration (`14810`: `SL`, `3A`, `2A`, `1A`, `CC`, `EC`) with authentic Indian sleeper safety bars, spinning `SL` ceiling fans, ladders, reading lights, and 25 kV AC OHE catenary masts.
2. **Doorway Vestibule Entry vs. Roof Dive:** Retained physical doorway-to-aisle camera entry when pressing **Explore inside** to fulfill the Indian coach entry experience without removing existing functionality.
3. **Top Navigation & Sandbox Disclaimers:** Kept the top navigation bar (`Search`, `My Trips`, `Admin`, environment preset pills, `Auto Tour`) and explicit simulated demo notices (`DEMO TICKET — NOT VALID FOR TRAVEL`) to preserve full platform usability and regulatory clarity.

---

## 3. Post-Correction Verification

- **`npm --workspace=@railverse/web run typecheck`**: Exited `0`.
- **`npm --workspace=@railverse/web run test`**: `6` files, `11/11` tests passed (`vitest run`).
- **Live Browser Capture (`/experience/12490`)**: Verified `01_landing.png` (low 3/4 establishing angle), `02_overview.png` (3-coach overhead cutaway), `03_cutaway_cc.png` (tight single-coach cutaway), `04_berth_card.png` (unobstructed `BERTH_CAMERA` without luggage-rack overlap), and `05_interior_cc.png` (seated diagonal Chair Car interior showing seats, curtains, mullions, and moving Thar desert outside).

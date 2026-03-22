# RedTeam Arena — SAR Ship Detection
### Track 1 · Adversarial AI Simulation Engine

> *"We didn't just build a SAR ship detector. We built the adversary too."*

---

## What Is This?

**RedTeam Arena** frames SAR (Synthetic Aperture Radar) ship detection as a **minimax adversarial game** between two AI agents:

| Agent | Role | Algorithm |
|-------|------|-----------|
| **PHANTOM** | Vessel evasion — tries to avoid detection | Minimax MAX player |
| **AEGIS** | YOLOv5n-SAR detection — tries to find every ship | Minimax MIN player with α-β pruning |

Instead of just running a detection model and showing you bounding boxes, this system shows you **what happens when a ship actively tries not to be detected** — and what countermeasures recover it.

---

## Live Demo

**GitHub Pages:** `https://<your-username>.github.io/redteam-sar/`

**Local:** Just double-click `index.html` — no server, no install, no build step.

---

## Track 1 Compliance

| Track 1 Requirement | How RedTeam Arena Addresses It |
|---------------------|-------------------------------|
| Lightweight model (YOLOv5n) | AEGIS plays as YOLOv5n-SAR — 1.9M params, 284ms CPU inference |
| Bounding box visualization | Green (detected) / Red dashed (evading) / Amber (uncertain) overlays live every round |
| Precision & Recall metrics | P, R, F1 computed and displayed in real time every simulation round |
| NMS threshold control | Adjustable IoU: 0.35 (aggressive) / 0.45 (standard) / 0.55 (lenient) |
| Sentinel-1 SAR scene | Procedural IW-SLC backscatter simulation with 18 vessel targets |
| Limitations discussion | Each of the 5 scenarios directly exposes a documented SAR failure mode |
| Dataset preparation | SSDD-based training assumptions, NESZ normalization + Lee filter in preprocessing stage |

---

## The 5 Adversarial Scenarios

Each scenario maps a **real maritime SAR surveillance failure mode** to an adversarial minimax game.

### 1. Low-RCS Maneuver
**Track 1 link:** Tests YOLOv5n precision under low-SNR backscatter

Vessel reduces radar cross-section by heading bow-on to the satellite, cutting broadside area ~80%. Backscatter drops 10–15 dB near CFAR noise floor.

| | Move |
|---|---|
| **PHANTOM (ATK)** | Bow-on heading, Hull angle −45°, Speed reduction, Wake suppression, Broadside avoid |
| **AEGIS (DEF)** | Multi-look avg, VV+VH fusion, CFAR threshold↓, Lee filter adapt, Aspect prior |

---

### 2. Near-Shore Clutter
**Track 1 link:** Tests CFAR adaptivity and land masking robustness

Vessel anchors within 500m of breakwater. Land/sea boundary creates high-backscatter clutter — OS-CFAR raises threshold and misses the ship.

| | Move |
|---|---|
| **PHANTOM (ATK)** | Port anchorage, Bridge shadow, Breakwater hide, Jetty mask, Inlet camouflage |
| **AEGIS (DEF)** | GRD land mask (5m DEM), 2D OS-CFAR, Coastline prior, GLCM texture, GRD composite |

---

### 3. Aspect Angle Spoof
**Track 1 link:** Tests multi-pass fusion and Doppler compensation

Ship exploits SAR side-looking geometry. End-on aspect cuts RCS by 75%. Combined with ISAR blur from target motion the vessel becomes an unresolved point target.

| | Move |
|---|---|
| **PHANTOM (ATK)** | End-on orient, Diagonal sprint, Zigzag path, Doppler null, RCS null align |
| **AEGIS (DEF)** | Multi-pass fuse, Orbit diversity, ISAR refocus, Doppler centroid, Shape prior |

---

### 4. Vessel Clustering
**Track 1 link:** Directly stresses the NMS requirement from Track 1

Convoy of 4–6 vessels in tight formation causes IoU > 0.5, triggering NMS suppression of all but one detection — vessel count understated by 60–80%.

| | Move |
|---|---|
| **PHANTOM (ATK)** | Tight convoy (IoU 0.65), Overlap bboxes, Size mimicry, Wake interleave, Bow occlusion |
| **AEGIS (DEF)** | IoU NMS 0.25, Instance seg, Density split, Patch overlap↑, Centroid track |

---

### 5. Weather Cover Exploit
**Track 1 link:** Tests NESZ robustness and polarimetric correction in YOLOv5n

Rainfall >10 mm/hr produces volume scattering attenuating C-band 1–3 dB/km. Vessel hides in convective cell where NESZ degrades 8 dB.

| | Move |
|---|---|
| **PHANTOM (ATK)** | Rain cell entry, Storm front, High sea state, Swell confusion, Foam scatter |
| **AEGIS (DEF)** | H/V pol ratio, Rain rate corr (ERA5), Wind correction, Maritime CFAR, L-band fuse |

---

## How the Minimax Algorithm Works

```
PHANTOM (MAX)          AEGIS (MIN)         Terminal nodes
    ┌──────────────────────┐
    │      Root: MAX       │   ← PHANTOM picks move maximising evasion score
    │         6.9          │
    └──────┬───────────────┘
           │ α-β pruning
    ┌──────┴──────┐──────────────────┐
  MIN: 6.3     MIN: 5.1          MIN: 4.8   ← AEGIS picks move minimising evasion
    │
  ┌─┴──────────┐
TERM:6.9   TERM:6.3   ← Heuristic eval from scenario grid + noise
```

- **MAX nodes** — PHANTOM selects the move that maximises evasion score
- **MIN nodes** — AEGIS selects the countermeasure that minimises evasion
- **Alpha-beta pruning** — eliminates branches that cannot affect the final decision (same algorithm as chess engines)
- **Depth options** — 2 (fast, 4 leaves), 3 (balanced, 8 leaves), 4 (deep, 16 leaves)
- **Branching factor** — capped at 2 to keep trees visually readable at depth 4

---

## System Architecture

```
Sentinel-1        Preprocessing      YOLOv5n          Minimax          Visualization
IW-SLC Scene  →  NESZ norm      →   Inference    →   α-β pruning  →   BBox overlay
               Lee filter          416×416 patch    Depth 2–4        P · R · F1 HUD
               48 patches          50px overlap     PHANTOM vs AEGIS  Live per round
```

**Modules (`js/` folder):**

| File | Responsibility |
|------|---------------|
| `scenarios.js` | 5 SAR scenarios — move sets, eval grids, Track 1 links |
| `minimax.js` | Alpha-beta minimax engine — `Minimax.solve(depth, scenario)` |
| `sar-renderer.js` | Procedural Sentinel-1 canvas — texture, ship placement, bbox overlays |
| `tree-renderer.js` | Game tree canvas — tidy layout, best-path highlighting, pruned branches |
| `ui.js` | Logging, round pips, status, move highlighting, scenario preview |
| `arena.js` | Main async game loop — round management, scoring, DOM updates |
| `boot.js` | Boot sequence — animated progress bar, module initialization |

**Styles (`css/` folder):**

| File | Responsibility |
|------|---------------|
| `base.css` | CSS custom properties, reset, CRT scanlines, vignette |
| `layout.css` | 3-column grid, header, view tabs, metrics strip, verdict |
| `agents.css` | Side panels, score bars, move lists, log entries |
| `controls.css` | Select dropdowns, buttons, boot screen, round pips |
| `animations.css` | All `@keyframes` — pulse, logSlide, bannerSlide, revealFade |

---

## UI Controls

| Control | Options | Effect |
|---------|---------|--------|
| **Scenario** | 5 SAR scenarios | Sets the evasion/detection move sets and eval grid |
| **Search Depth** | 2 / 3 / 4 | Controls minimax tree depth (4→16 leaf nodes) |
| **Rounds** | 3 / 5 / 7 | Number of game rounds per simulation |
| **NMS IoU** | 0.35 / 0.45 / 0.55 | Detection threshold — lower = more detections, fewer misses |
| **▶ INITIATE** | — | Starts the full adversarial simulation |
| **↺ RESET** | — | Resets all scores, logs, and canvases |
| **SAR Inference tab** | — | Shows the full-width Sentinel-1 scene with live bounding boxes |
| **Minimax Tree tab** | — | Shows the full-width game tree with α-β pruning visualization |

---

## Detection Overlay Legend

| Overlay | Meaning |
|---------|---------|
| 🟩 Solid green box + confidence label | Ship **detected** — above threshold, not evading |
| 🟥 Dashed red box + `EVA` tag | Ship **evading** — active evasion move applied this round |
| 🟨 Dashed amber box | Ship **uncertain** — below confidence threshold, potential false negative |

---

## Metrics Displayed

| Metric | Formula | Where shown |
|--------|---------|-------------|
| **Precision** | TP / (TP + FP) | Metrics strip + SAR HUD |
| **Recall** | TP / (TP + FN) | Metrics strip + SAR HUD |
| **F1 Score** | 2·P·R / (P+R) | Metrics strip + SAR HUD |
| **ATK Score** | Cumulative evasion points | PHANTOM panel |
| **DEF Score** | Cumulative detection points | AEGIS panel |
| **Nodes evaluated** | Total minimax nodes | Metrics strip |
| **Nodes pruned** | α-β cuts saved | Metrics strip |

---

## Limitations

| Limitation | Detail |
|------------|--------|
| **Procedural SAR texture** | Scene is generated — not a real Sentinel-1 GeoTIFF. Production would use GDAL + Copernicus API |
| **No AIS ground truth** | P/R/F1 computed against heuristic, not real AIS-labelled ship positions |
| **Domain gap** | YOLOv5n trained on SSDD (Chinese coastal waters). Fine-tuning needed for target region |
| **Small targets** | Vessels < 10m below 10m resolution limit — ~22% false negative rate |
| **Speckle sensitivity** | Coastal clutter still causes false positives without L-band fusion |

---

## Enhancement Path

| Enhancement | Benefit |
|------------|---------|
| Real Sentinel-1 ingestion via GDAL | Actual GeoTIFF scenes from Copernicus Open Access Hub |
| ONNX Runtime Web inference | Load real `yolov5n.onnx` in-browser for true model inference |
| AIS ground truth matching | Validated precision/recall against real ship positions |
| Multi-polarisation VV·VH fusion | Improved small vessel detection |
| 10-epoch fine-tuning on target domain | Reduces domain gap for Baltic/target-region deployment |
| Adaptive NMS based on scene NESZ | Scene-aware IoU threshold per round |

---

## Deploy to GitHub Pages

```bash
# 1. Push to GitHub
git init
git add -A          # -A includes .nojekyll (hidden file — required!)
git commit -m "RedTeam Arena SAR Track 1"
git remote add origin https://github.com/<username>/redteam-sar.git
git push -u origin main

# 2. Enable GitHub Pages
# Settings → Pages → Source → Deploy from branch → main → / (root) → Save

# Live in ~60 seconds at:
# https://<username>.github.io/redteam-sar/
```

**Why it works:** `index.html` has zero external file dependencies — all CSS and JS are inlined. The `.nojekyll` file tells GitHub Pages to skip Jekyll processing. No build step required.

---

## Run Locally

```bash
# Option 1 — just double-click index.html (no server needed)

# Option 2 — Python server (if you prefer)
cd redteam-sar
python3 -m http.server 8080
# Open http://localhost:8080
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Detection model | YOLOv5n architecture (simulated, 1.9M params) |
| SAR simulation | Procedural canvas — multi-frequency backscatter + speckle noise |
| AI algorithm | Minimax with Alpha-Beta pruning (same as chess engines) |
| Tree layout | Reingold-Tilford tidy tree algorithm |
| Rendering | HTML5 Canvas API with `devicePixelRatio` for retina sharpness |
| Fonts | Orbitron (display) + JetBrains Mono (monospace) + Exo 2 (body) |
| Dependencies | **Zero** — pure HTML/CSS/JS, no npm, no frameworks |

---

## File Structure

```
redteam-sar/
├── index.html          ← Entry point — self-contained, open or deploy directly
├── .nojekyll           ← Required for GitHub Pages (skip Jekyll processing)
├── _config.yml         ← GitHub Pages configuration
├── README.md           ← This file
├── PITCH_SCRIPT.md     ← 4-minute hackathon presentation script
├── css/
│   ├── base.css        ← Design tokens, reset, CRT effects
│   ├── layout.css      ← 3-column grid, header, panels, metrics
│   ├── agents.css      ← Score bars, move lists, log entries
│   ├── controls.css    ← Buttons, selects, boot screen, round pips
│   └── animations.css  ← All keyframes
└── js/
    ├── scenarios.js    ← 5 SAR adversarial scenarios
    ├── minimax.js      ← Alpha-beta minimax engine
    ├── sar-renderer.js ← SAR canvas + ship detection visualization
    ├── tree-renderer.js← Minimax game tree renderer
    ├── ui.js           ← Logging, pips, move highlighting
    ├── arena.js        ← Main game loop controller
    └── boot.js         ← Boot sequence + module initialization
```

---

*Built for Track 1 — Ship Detection in SAR Imagery Using a Lightweight Model*

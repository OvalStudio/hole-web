<p align="center">
  <img src="docs/banner.png" alt="HOLE.WEB Banner" width="100%" />
</p>

<h1 align="center">HOLE.WEB</h1>

<p align="center">
  <strong>Turn any live webpage into a Black Hole physics playground — or devour a sunlit 3D city against 6 AI rivals.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-0ea5e9?style=for-the-badge" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Offline-100%25-22c55e?style=for-the-badge" alt="100% Offline" />
  <img src="https://img.shields.io/badge/Privacy-Zero%20Tracking-f97316?style=for-the-badge" alt="Zero Tracking" />
  <img src="https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge" alt="MIT License" />
  <a href="https://buymeacoffee.com/oval"><img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-ffdd00?style=for-the-badge&logo=buymeacoffee&logoColor=0f172a" alt="Buy Me a Coffee" /></a>
</p>

---

## Two Modes in One Chrome Extension

### 1. Swallow Any Live Webpage
Click the **HOLE.WEB** icon on news sites, Wikipedia, blogs, or shopping pages to unleash an interactive black hole directly on top of the active tab:
- **Real DOM Devouring** — Rip buttons, cards, headlines, links, and images right off the live webpage and spiral them into your growing event horizon.
- **Gravity Surge & Supernova Blast** — Hold Left Click to fire tractor-beam suction, or press `Space` / Right Click to unleash a Supernova shockwave.
- **6 Size Evolutions** — Evolve from *Micro Void* all the way to *Web Annihilator*.
- **Lossless 1-Click Restore (`Esc`)** — Cleanly restores every hidden element without refreshing the page.

<p align="center">
  <img src="docs/webpage-mode.png" alt="HOLE.WEB Live Webpage Mode" width="88%" />
</p>

### 2. Full-Screen 3D City Arena
Launch the built-in **3D City Arena** right inside a full browser tab:
- **Sunlit 3D Toy-Diorama Metropolis** — Extruded glass skyscrapers with illuminated window grids & helipads, parks with animated ponds & sakura trees, cafés, taxis, flashing police cars, buses, pedestrians, and drifting cloud shadows.
- **6 Competitive AI Black Holes** — Climb the live top-5 leaderboard, track prey & hazards on the live radar minimap, and swallow smaller rival holes whole.
- **Golden Magnet Frenzy Crates** — Grab pulsing crates for 7 seconds of 2× suction frenzy.
- **2 Modes & 6 Void Skins** — Play **2-Minute Match** or **Endless Sandbox** with zero external dependencies.

<p align="center">
  <img src="docs/city-arena.png" alt="HOLE.WEB 3D City Arena" width="88%" />
</p>

---

## Controls

| Mode | Action | Control |
|------|--------|---------|
| **Live Webpage** | Move Black Hole | Mouse Cursor |
| **Live Webpage** | Gravity Surge (Tractor Pull) | Hold Left Click |
| **Live Webpage** | Supernova Blast | `Space` / Right Click / `NOVA BLAST` |
| **Live Webpage** | Restore Webpage Cleanly | `Esc` / `RESTORE PAGE` |
| **3D City Arena** | Steer Void | Mouse Cursor or `WASD` / Arrow Keys |
| **3D City Arena** | Gravity Boost | Hold Left Click or `Space` |
| **3D City Arena** | Return to Title Screen | `Esc` |

---

## Install Locally (Chrome Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/OvalStudio/hole-web.git
   ```
2. Open Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the cloned `hole-web` folder.
5. Pin **HOLE.WEB** to your toolbar and click it on any webpage!

---

## Architecture

```text
hole-web/
├── manifest.json       # Chrome Extension Manifest V3 configuration
├── popup.html/css/js   # Toolbar launcher popup (Live Webpage + City Arena)
├── webpage_hole.js     # Self-contained live webpage black hole overlay & DOM restorer
├── arena.html/css/js   # Full-screen 3D perspective city arena, AI rivals & Web Audio synth
├── logo.svg            # Bespoke vector arcade wordmark
└── icons/              # 16px, 32px, 48px, and 128px extension icons
```

---

## Privacy & Permissions

**HOLE.WEB** runs **100% locally and offline** with zero analytics, zero ads, and zero data collection.

- `activeTab` & `scripting` — Used exclusively when you click **Swallow This Webpage** to inject the visual game overlay on the active tab. No webpage content is ever read, stored, or transmitted.
- `storage` — Saves your local high scores and total items swallowed on your device via `chrome.storage.local`.

Read the official OvalStudio Privacy Policy: **[ovalstudio.github.io/privacy-policy](https://ovalstudio.github.io/privacy-policy)**

---

<p align="center">
  Enjoying <strong>HOLE.WEB</strong>? <a href="https://buymeacoffee.com/oval"><strong>☕ Buy OvalStudio a Coffee</strong></a>
</p>

<p align="center">
  Built with craft by <a href="https://github.com/OvalStudio"><strong>OvalStudio</strong></a> · Licensed under the <a href="LICENSE">MIT License</a>
</p>

<div align="center">

# FreeSky

**Open-source, Windows-first live AI desktop assistant with Skydive-style visual control, Guide Mode, adaptive frame-delta capture, and hardened safety guards.**

![License: MIT](https://img.shields.io/badge/License-MIT-gold.svg)
![Parity Gate](https://img.shields.io/badge/Skydive%20Parity-10%2F10-emerald)
![Tests](https://img.shields.io/badge/Tests-2%2C067%20passing-brightgreen)
![Platform](https://img.shields.io/badge/Platform-Windows%20first%20%7C%20Electron-blue)

Built by **[Akhil Jojo](https://github.com/akhiljojo00-blip)** · Bring your own key (**Gemini 4 Live**, OpenRouter, OpenAI) or run locally (**Ollama** + `whisper-server`)

</div>

---

## Why FreeSky Exists

Most desktop AI assistants force a trade-off:
1. **Closed cloud desktop assistants** like **ChatGPT Skydive** — fast and polished, but expensive (~$100–$500/mo tiers), cloud-only, and closed-source.
2. **Earlier DIY automation apps** like **Freefall** — capable starting points, but lacking live streaming voice + screen control, rich click-through teaching overlays, and smooth mid-task steering.

**FreeSky** bridges the gap: a **free, MIT-licensed, full-desktop Windows assistant** combining real-time voice + screen streaming (**Gemini 4 Live**), click-through overlay teaching (**Guide Mode**), local/BYOK flexibility, and strict Windows safety guards that protect your passwords, tabs, and wallet.

> **Upstream attribution:** FreeSky is a standalone, isolated fork of **[Opensky](https://github.com/saadkamal/opensky)** (`Copyright (c) 2026 Saad Kamal and Opensky contributors`, **MIT License**). Upstream auto-update polling is disabled (`build.publish: []`, `app/updates.js` isolated).
> *Note: `vendor/controls/win-x64/opensky-controls.exe` currently retains upstream file metadata until rebuilt for FreeSky.*

---
## Quick Start

1. **Clone, install, and launch:**
   ```bash
   git clone [https://github.com/akhiljojo00-blip/FreeSky.git](https://github.com/akhiljojo00-blip/FreeSky.git)
   cd FreeSky
   npm ci
   npm start

## Key Features (10/10 Skydive Parity Gate)

- **Rich Click-Through Annotation Overlay** — Circles/ellipses, arrowheads, callout cards, labels, and pointers with voice/text color presets (`gold`, `cyan`, `emerald`, `crimson`, `white`) and zero-overhead default IPC.
- **Guide Mode ("Teach Me")** — Annotate-only mode that hard-blocks real mouse, keyboard, scroll, and app-launch actions so FreeSky shows you *where* to click without taking over.
- **Adaptive Live Frame-Delta Capture** — 64-bin tile delta gating (`sampleSignature` + `AdaptiveCadence`) skips minor clock ticks and blinking cursors, boosts on meaningful change, and backs off smoothly when idle. Tuned to stay light on laptop GPUs (e.g., **RTX 2050 4 GB VRAM**).
- **Unified Voice + Text Mid-Task Steering** — Type `"stop"`, `"wait"`, or `"no, the other tab"` mid-task without tearing down your active voice session.
- **Speed & Cursor Presets** — `default` / `fastest` cadence profiles (`350–3000 ms` vs. `180–1800 ms`) and `slow` / `normal` / `fast` / `instant` cursor speeds.
- **Instant Takeover & Clean Re-Arm** — Double-`Esc`, `Ctrl+Space`, and optional mouse-move takeover (`TakeoverController`) with clean idle re-arming so stops never stay stuck.
- **Hardened Windows Safety Guards**
  - **Password-field screenshot blocking:** Checks focused UI element before every capture (`driver.focusedElement?.()`, read-only, no focus stealing).
  - **Click/key-only approval for `pay` / `delete`:** Blocks spoken `"Allow"` / `"Allow <number>"` on destructive actions while voice can still cancel/deny.
  - **Existing-Chrome reuse:** Switches to matching tabs or opens new tabs in your running Chrome instance (no Edge fallback, no `--new-window`).
  - **Single-tab-close isolation:** Prevents tab-close requests from escalating into `Alt+F4`, `Ctrl+Shift+W`, `Ctrl+Q`, or `close_app`.

---

## Detailed Comparison Report

### 1. FreeSky vs. ChatGPT Skydive vs. Freefall vs. OPEN_VISION

| Feature / Axis | **FreeSky** *(This Repo)* | **ChatGPT Skydive** | **Freefall** *(Earlier Build)* | **OPEN_VISION** *(Sister Project)* |
|---|---|---|---|---|
| **Core Purpose** | Live desktop control + visual teaching overlay | Silent/fast live desktop control | Earlier Windows GUI automation app | Conversational voice assistant + gestures |
| **Stack & Platform** | Electron (Windows-first) | macOS & Windows (closed app) | Python / PyQt6 (Windows) | Python 3.13 / PyQt6 (Windows) |
| **License & Source** | **MIT** (Open Source) | Proprietary (Closed) | Personal / Custom | CC BY-NC 4.0 |
| **Cost** | **$0** (BYOK / free tier / Ollama) | ~$100–$500/mo tiers | $0 (BYOK) | **$0** (BYOK / Ollama) |
| **Live Voice + Screen Streaming** | Yes (**Gemini 4 Live**) | Yes (`GPT-6.1 Terra`) | Turn-based / limited live feel | Yes (Gemini Live) |
| **Overlay / Guide Mode** | Circles, arrows, callouts, colors + input-blocking Guide Mode | Circles, drawings, colors + Guide Mode | Minimal / no full teaching overlay | Target highlight overlay |
| **Mid-Task Voice + Text Steering** | Yes (`steer` IPC preserves voice) | Yes | Limited | Yes |
| **Speed Modes & Cursor Control** | `default`/`fastest` + 4 cursor presets | `Default`/`Fastest` + mouse speed | Basic | Instant Tier 1 local routing |
| **Offline / Local Models** | Yes (**Ollama** + local Whisper) | No (cloud-only) | Limited | Yes (Ollama hook) |
| **Password-Field Screenshot Block** | **Yes** (hard pre-capture block) | General safeguards | Basic | Yes |
| **Click/Key-Only Pay/Delete Approval** | **Yes** (blocks spoken `"Allow"`) | Review pause | Basic | Confirmation guard |
| **Existing-Chrome Reuse & Tab Isolation** | **Yes** | General browser control | Basic | Yes |

### 2. Why FreeSky Is a Huge Upgrade

- **Compared to ChatGPT Skydive:** FreeSky gives you nearly the same live desktop control and overlay teaching UX at **$0 software cost** (instead of ~$100–$500/mo), adds **full MIT customizability** and **local/Ollama support**, and enforces **stricter Windows-specific safety guards** (pre-capture password blocking, click/key-only approval for `pay`/`delete`, existing-Chrome reuse, and single-tab-close isolation). Skydive still has a slight edge in raw end-to-end latency on complex multi-step visual tasks because of OpenAI's closed continuous video/audio inference.
- **Compared to Freefall:** FreeSky is a generational jump in responsiveness, UI polish, and real-time UX—replacing a rougher turn-based GUI workflow with **Gemini 4 Live** streaming, adaptive frame-delta capture, smooth click-through annotations, Guide Mode, and mid-task steering.
- **Compared to OPEN_VISION:** Different roles by design. **OPEN_VISION** is the better everyday *conversational voice assistant* (talks back naturally + AirControl gestures + 121 instant local commands), while **FreeSky** is the better *visual desktop pilot and teacher*.

### 3. Scorecard (Out of 10)

> *Estimates based on feature coverage, architecture, cost, and safety posture as of December 2026.*

| Category | **FreeSky** | **ChatGPT Skydive** | **Freefall** | **OPEN_VISION** |
|---|---|---|---|---|
| **Full Desktop Reach** | **9.5 / 10** | **9.5 / 10** | 7.5 / 10 | **9.0 / 10** |
| **Live Voice + Overlay / Guide UX** | **9.0 / 10** | **9.5 / 10** | 5.0 / 10 | 7.0 / 10 |
| **Raw Reaction Speed** | 8.5 / 10 | **9.5 / 10** | 6.0 / 10 | 7.5 / 10 |
| **Windows Safety & Tab/Focus Precision** | **9.5 / 10** | 7.5 / 10 | 6.5 / 10 | **9.0 / 10** |
| **Conversational Voice Assistant Feel** | 7.5 / 10 | 6.5 / 10 | 6.0 / 10 | **9.0 / 10** |
| **Value, Privacy & Customizability** | **9.5 / 10** | 5.0 / 10 | 8.0 / 10 | **9.5 / 10** |
| **Overall** | **8.9 / 10** | **8.4 / 10** | **6.5 / 10** | **8.3 / 10** |

---

## Architecture & Verification Report

### Engineering Milestones
| Commit | Milestone | Verified Outcome |
|---|---|---|
| `ada0406` | Phase 1 — Rebrand, MIT Attribution & Parity Matrix | Updater isolated (`build.publish: []`); 2,052 passing tests |
| `db81d5d` | Batch A — Overlay Shapes/Colors, Guide Mode & Speed Presets | Items 1, 2, 5 → `HAVE`; 2,059 passing tests |
| `95a76ed` | Batch B — Windows Safety, Takeover & Tab/Chrome Guards | Items 6, 7a–7d → `HAVE`; 2,064 passing tests |
| `b5f51be` | Batch C — Adaptive Frame-Delta, Voice+Text Steering & Parity Gate | **10/10 `HAVE`**; 2,067 passing tests |
| `396d1d8` | CI Fix — Prettier Formatting & FreeSky Bundle Paths | `FreeSky.app` / `FreeSky.exe` paths fixed; `npm run check` passing |

### Local Test & Parity Check
```bash
npm ci
npm run check:parity   # Checks MIT LICENSE, build.publish: [], updater isolation, matrix (10/10), and tests
npm run check          # Prettier check + full node --test suite
npm start              # Launch FreeSky

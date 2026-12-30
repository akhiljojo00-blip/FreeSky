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

Most AI computer-use tools fall into one of two buckets:
1. **Closed cloud desktop assistants** like **ChatGPT Skydive** — fast and polished, but expensive ($100–$500/mo tiers), cloud-only, and closed-source.
2. **Browser-only automation tools** like **Skyvern**, **Browser Use**, and **Stagehand** — great inside Chromium tabs, but their world stops at the edge of the browser window.

**FreeSky** bridges the gap: a **free, MIT-licensed, full-desktop Windows assistant** that combines real-time voice + screen streaming (**Gemini 4 Live**), click-through overlay teaching (**Guide Mode**), local/BYOK flexibility, and strict Windows safety guards that protect your passwords, tabs, and wallet.

> **Upstream attribution:** FreeSky is a standalone, isolated fork of **[Opensky](https://github.com/saadkamal/opensky)** (`Copyright (c) 2026 Saad Kamal and Opensky contributors`, **MIT License**). Upstream auto-update polling is disabled (`build.publish: []`, `app/updates.js` isolated).
> *Note: `vendor/controls/win-x64/opensky-controls.exe` currently retains upstream file metadata until rebuilt for FreeSky.*

---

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

> **Important distinction:** **ChatGPT Skydive** (OpenAI's live desktop control product) and **Skyvern** (an open-source/cloud browser automation platform) solve different problems. FreeSky is compared against **both** plus the main open-source alternatives below.

### 1. FreeSky vs. ChatGPT Skydive vs. Skyvern vs. Alternatives

| Feature / Axis | **FreeSky** *(This Repo)* | **ChatGPT Skydive** | **Skyvern** | **Browser Use** | **Stagehand** *(Browserbase)* | **Nanobrowser** | **OPEN_VISION** *(Sister Project)* |
|---|---|---|---|---|---|---|---|
| **Surface It Controls** | Full Windows desktop + browser | Full desktop (macOS & Windows) | Browser tab only (CDP) | Browser tab only (CDP) | Browser tab only (SDK) | Browser tab only (Chrome ext.) | Full Windows desktop + voice + gestures |
| **Core Purpose** | Live control + visual teaching overlay | Silent/fast live desktop control | No-code web workflow automation | Python library for web agents | TypeScript SDK for web agents | Local self-hosted Chrome agent | Everyday conversational voice assistant |
| **License & Source** | **MIT** (Open Source) | Proprietary (Closed) | AGPL-3.0 + Paid Cloud | MIT (Open Source) | Open Source SDK | Open Source Extension | CC BY-NC 4.0 |
| **Cost** | **$0** (BYOK / free tier / Ollama) | ~$100–$500/mo tiers | Free self-host; cloud paid | Free library (+ LLM costs) | Free SDK (+ LLM/cloud costs) | Free (+ LLM costs) | **$0** (BYOK / Ollama) |
| **Live Voice + Screen Streaming** | Yes (**Gemini 4 Live**) | Yes (`GPT-6.1 Terra`) | No | No | No | No | Yes (Gemini Live) |
| **Overlay / Guide Mode** | Circles, arrows, callouts, colors + input-blocking Guide Mode | Circles, drawings, colors + Guide Mode | No | No | No | No | Target highlight overlay |
| **Mid-Task Voice + Text Steering** | Yes (`steer` IPC preserves voice) | Yes | No (batch/step flows) | Limited (code-driven) | Limited (code-driven) | No | Yes |
| **Offline / Local LLM** | Yes (**Ollama** + local Whisper) | No (cloud-only) | BYO LLM (no desktop layer) | BYO LLM | BYO LLM | BYO LLM | Yes (Ollama hook) |
| **Password-Field Screenshot Block** | **Yes** (hard pre-capture block) | Limited / general safeguards | N/A (workflow creds) | N/A | N/A | N/A | Yes |
| **Click/Key-Only Pay/Delete Approval** | **Yes** (blocks spoken `"Allow"`) | Review pause (no voice-spoof lock) | N/A | Manual in code | Manual in code | N/A | Confirmation guard |
| **Existing-Chrome Reuse & Tab Isolation** | **Yes** | General browser control | Isolated CDP session | Isolated CDP / remote | Isolated cloud browser | Runs in active Chrome | Yes |

### 2. Where FreeSky Wins vs. Where Others Win

#### **FreeSky vs. ChatGPT Skydive**
- **Where FreeSky is better:** Price ($0 software vs. high monthly subscription), full MIT customizability, local/Ollama privacy option, and **stricter Windows-specific safety guards** (pre-capture password blocking, click/key-only approval for `pay`/`delete`, existing-Chrome reuse, and single-tab-close isolation).
- **Where Skydive still leads:** Tighter raw end-to-end latency on complex multi-step visual tasks thanks to custom proprietary continuous video/audio inference.

#### **FreeSky vs. Skyvern & Browser Agents (`Browser Use`, `Stagehand`, `Nanobrowser`)**
- **Where FreeSky is better:** Browser agents stop at the Chromium tab boundary—they typically can't open Windows apps, move between Excel and a file picker, draw click-through teaching guides across your OS, or respond to live voice mid-task. FreeSky controls the **entire desktop**, includes **Guide Mode**, and uses a permissive **MIT license** (versus Skyvern's AGPL-3.0).
- **Where Skyvern / Browser Use / Stagehand lead:** Headless/cloud batch scraping, repeatable server-side CI web workflows, and running dozens of parallel browser sessions without a physical desktop screen.

### 3. Scorecard (Out of 10)

> *Estimates based on feature coverage, architecture, cost, and safety posture as of December 2026.*

| Category | **FreeSky** | **ChatGPT Skydive** | **Skyvern** | **OPEN_VISION** |
|---|---|---|---|---|
| **Full Desktop Reach** | **9.5 / 10** | **9.5 / 10** | 3.0 / 10 *(browser only)* | **9.0 / 10** |
| **Live Voice + Overlay / Guide UX** | **9.0 / 10** | **9.5 / 10** | 2.0 / 10 | 7.0 / 10 |
| **Raw Reaction Speed** | 8.5 / 10 | **9.5 / 10** | 7.0 / 10 | 7.5 / 10 |
| **Windows Safety & Tab/Focus Precision** | **9.5 / 10** | 7.5 / 10 | 6.5 / 10 | **9.0 / 10** |
| **Headless Web Scraping / Batch Flows** | 4.5 / 10 | 5.5 / 10 | **9.5 / 10** | 4.0 / 10 |
| **Value, Privacy & Customizability** | **9.5 / 10** | 5.0 / 10 | 8.0 / 10 | **9.5 / 10** |
| **Overall (Interactive Desktop Use)** | **8.9 / 10** | **8.4 / 10** | **5.5 / 10** | **8.3 / 10** |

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

# FreeSky — ChatGPT Skydive Parity Matrix

> Baseline audit of **FreeSky** (forked from `saadkamal/opensky` v0.9.21, MIT License) against ChatGPT Skydive capabilities and Windows-first precision/safety goals.
> Target hardware baseline: Windows laptop with **RTX 2050 (4 GB VRAM)**.
> Read-only reference for Windows precision/safety patterns: `Mark-LVII-main`.

Status legend:
- **HAVE** — Implemented and tested in the current codebase.
- **PARTIAL** — Core foundation exists, but key Skydive behavior or Windows-first polish is missing.
- **MISSING** — Not present yet; needs new implementation.

---

## Summary Table

| # | Capability | Status | Evidence in Codebase | Gap / What Needs Building |
|---|---|---|---|---|
| 1 | Transparent click-through annotation overlay (circles, arrows, bounding highlights, floating callouts, voice-driven color customization) | **HAVE** | `app/overlay.js`, `app/label.js`, `app/label.css`, `app/skydive.js` — supports `box`, `line`, `label`, `number`, `pointer`, **circle/ellipse**, **arrow** (with arrowhead), **callout card** (title + instruction), and **voice/text color presets** (`gold`, `cyan`, `emerald`, `crimson`, `white`) while remaining click-through and non-activating. | Completed in Batch A. |
| 2 | Guide Mode ("teach me" / "show me where" without moving the mouse) | **HAVE** | `app/skydive.js`, `app/main.js`, `app/commands.js`, `app/bar.js`, `app/settings.js` — toggle via Settings or `"guide mode on/off"`, auto-enables on `"teach me..."` / `"show me where..."`, **hard-blocks real mouse, keyboard, scroll, and launch actions** in `execute()`, and surfaces `"Guide Mode · Annotate only"` in the bar. | Completed in Batch A. |
| 3 | Adaptive live frame-delta screen capture (CPU/VRAM safe for RTX 2050 4 GB) | **PARTIAL** | `app/gemini.js` (`ScreenStream`, `frameInterval = 1000`, skips identical frames via `this.previous === frame && this.version === this.displayVersion()`). `app/screen-sample.js` scales captures to max `1440px` and JPEG `0.78` (`0.92` for zoom detail). | No **perceptual / tile-level frame-delta gating** or **adaptive FPS/backoff** tuned for low VRAM (4 GB) and battery; skips only exact byte-identical frames in Gemini Live, not general capture loops or minor cursor jitter. |
| 4 | Streaming act-while-listening & mid-task steering in one unified voice+text session | **PARTIAL** | `app/gemini.js` (Gemini Live WebSocket with audio + screen + tool calls) and `app/realtime.js` (OpenAI Realtime WebSocket with `server_vad`, `silence_duration_ms: 270`, text output + tool calls). Typing in `app/bar.js` currently stops listening. | No **unified streaming voice+text session** where a user can **steer mid-task** by voice or text without cancelling/restarting the whole turn, and local Whisper mode is turn-based rather than streaming act-while-listening. |
| 5 | `Default` / `Fastest` speed toggle & cursor speed presets (`slow` / `normal` / `fast` / `instant`) | **HAVE** | `app/skydive.js`, `app/options.js`, `app/main.js`, `app/settings.js`, `app/commands.js` — persisted `speedMode` (`default` \| `fastest`) and `cursorSpeed` (`slow` \| `normal` \| `fast` \| `instant`) mapped to real pointer-loan/overlay-pointer durations, exposed in Settings and voice/text commands. | Completed in Batch A. |
| 6 | Instant takeover (double-`Esc`, `Ctrl+Space` toggle, mouse-move takeover with clean re-arm) | **HAVE** | `app/main.js` (`watchEscape`), `app/hotkey.js` (`Control+Space`), `app/input-guard.js`, `app/windows-safety.js` (`TakeoverController`) — double-`Esc`, drag-pause, `Ctrl+Space`, plus opt-in **mouse-move takeover** (`mouseTakeover` setting) with clean idle re-arm on every new task. | Completed in Batch B. |
| 7a | Windows guard: Existing-Chrome reuse | **HAVE** | `app/windows-apps.js` (`openUrlInExistingChrome`, `findChromeExecutable`) & `app/windows-safety.js` (`buildChromeReuseArgs`) — validates `http://`/`https://` URLs, switches to matching tab when running, reuses running Chrome without `--new-window`, and never falls back to Edge. | Completed in Batch B. |
| 7b | Windows guard: Single-tab-close isolation | **HAVE** | `app/windows-safety.js` (`parseSingleTabCloseIntent`, `isTabCloseEscalation`, `assertSingleTabCloseSafe`) & `app/main.js` — blocks escalation to `close_app`, `close_window`, `Alt+F4`, `Ctrl+Shift+W`, `Ctrl+Q` and checks active tab title match before `Ctrl+W`. | Completed in Batch B. |
| 7c | Windows guard: Password-field screenshot blocking | **HAVE** | `app/windows-safety.js` (`isPasswordFocus`, `assertNotPasswordField`), `app/controls/windows-helper.cs`, & `app/main.js` (`capture`, `takeMedia`) — blocks screenshots before sending to any model when an OS-flagged password field is focused. | Completed in Batch B. |
| 7d | Windows guard: Click/key-only approval for pay/delete | **HAVE** | `app/windows-safety.js` (`isClickKeyOnlyKind`), `app/controls/question.js`, & `app/controls/answer.js` — `pay` and `delete` prompts hard-block spoken `"Allow"`/`"Allow <number>"` approvals so confirmation requires a physical click or keypress (voice can still cancel). | Completed in Batch B. |

---

## Capability Breakdown

### Already Strong in Opensky Base
- **Local-first safety architecture:** `app/controls/guard.js` validates action batches before the first input, checks foreground window identity (`app/input-guard.js`), verifies scroll/type outcomes, and never lets a model override local cost classification.
- **Cross-process Windows UIA helper:** `app/controls/windows.js` + `app/controls/windows-helper.cs` run UI Automation in a separate `opensky-controls.exe` helper so a hung app cannot freeze FreeSky.
- **Windows screen capture consent check:** `app/windows-capture.js` checks Windows registry capture permissions directly via `koffi`.
- **Voice transcription & local models:** Local Whisper (`app/whisper.js`, `scripts/whisper.js`) and `llama.cpp` (`scripts/llama.js`) infrastructure are already wired, with `keepInMemory` (`app/windows-memory.js`) preventing speech paging stalls.
- **Solid test baseline:** `npm test` passes **2,071 / 2,083** tests (`0` fail, `12` skipped) in ~18.5 seconds on Windows.

---

## Proposed Porting Order (Post-Phase 1)

- **Batch A — Overlay, Guide Mode & Speed Controls**
  - Add circle/ellipse, directional arrow, callout styling, and safe color presets to `app/overlay.js`, `app/label.js`, `app/label.css`.
  - Add **Guide Mode** (highlight/annotate-only, zero mouse/keyboard actions).
  - Add `Default` / `Fastest` speed toggle and cursor speed presets (`slow` / `normal` / `fast` / `instant`).
- **Batch B — Windows Precision & Safety Guards (ported from `Mark-LVII-main` reference)**
  - Pre-capture **password-field screenshot blocking**.
  - **Click/key-only approval** lock for `pay` and `delete` actions.
  - **Mouse-move takeover** option with clean re-arm.
  - **Existing-Chrome reuse** & **single-tab-close isolation**.
- **Batch C — Adaptive Live Capture & Unified Streaming Session**
  - Tile/delta-based **adaptive frame-delta capture** tuned for RTX 2050 (4 GB VRAM) / CPU budgets.
  - Unified streaming voice+text **mid-task steering** without tearing down the active task loop.

---

## Attribution

FreeSky is an open-source Windows-first fork of [Opensky](https://github.com/saadkamal/opensky) (MIT License, `Copyright (c) 2026 Saad Kamal and Opensky contributors`), maintained by **Akhil Jojo** (`https://github.com/akhiljojo00-blip`).

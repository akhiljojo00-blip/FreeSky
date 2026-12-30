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
| 1 | Transparent click-through annotation overlay (circles, arrows, bounding highlights, floating callouts, voice-driven color customization) | **PARTIAL** | `app/overlay.html`, `app/overlay.js`, `app/label.js`, `app/label.css` — draws `box`, `line`, `label` (peak SVG pointer + bubble), `number` badges, and animated `pointer` / `tap`. Colors come strictly from `--color-accent` / `--color-primary` in `app/tokens.css`. | Missing **circle/ellipse** highlight, **directional arrow** with arrowhead, **rich floating callouts**, and **voice-driven color customization** (with safe contrast/theme presets). |
| 2 | Guide Mode ("teach me" / "show me where" without moving the mouse) | **MISSING** | `app/coach.js` / `app/coach.html` only drive the 3-step onboarding practice cards, not live app coaching. `app/overlay.js` can draw highlights/labels on command, and `app/pointing.js` locates targets. | No dedicated **Guide Mode** toggle or intent router that suppresses all real mouse/keyboard actions while visually walking the user step-by-step on their live screen. |
| 3 | Adaptive live frame-delta screen capture (CPU/VRAM safe for RTX 2050 4 GB) | **PARTIAL** | `app/gemini.js` (`ScreenStream`, `frameInterval = 1000`, skips identical frames via `this.previous === frame && this.version === this.displayVersion()`). `app/screen-sample.js` scales captures to max `1440px` and JPEG `0.78` (`0.92` for zoom detail). | No **perceptual / tile-level frame-delta gating** or **adaptive FPS/backoff** tuned for low VRAM (4 GB) and battery; skips only exact byte-identical frames in Gemini Live, not general capture loops or minor cursor jitter. |
| 4 | Streaming act-while-listening & mid-task steering in one unified voice+text session | **PARTIAL** | `app/gemini.js` (Gemini Live WebSocket with audio + screen + tool calls) and `app/realtime.js` (OpenAI Realtime WebSocket with `server_vad`, `silence_duration_ms: 270`, text output + tool calls). Typing in `app/bar.js` currently stops listening. | No **unified streaming voice+text session** where a user can **steer mid-task** by voice or text without cancelling/restarting the whole turn, and local Whisper mode is turn-based rather than streaming act-while-listening. |
| 5 | `Default` / `Fastest` speed toggle & cursor speed presets (`slow` / `normal` / `fast` / `instant`) | **MISSING** | `app/overlay.js` + `app/label.css` only have a binary `step.slow` class (`--motion-quick` vs `--motion-arrive`). `app/pointer.js` uses fixed `rest = 15` ms and `delay(30)` ms. No `Default`/`Fastest` speed toggle or preset selector exists in settings. | Add a **`Default` / `Fastest`** speed toggle (affecting screenshot settle/action delays and reasoning effort hints) and **cursor speed presets** (`slow` / `normal` / `fast` / `instant`) applied to the overlay pointer and pointer loans. |
| 6 | Instant takeover (double-`Esc`, `Ctrl+Space` toggle, mouse-move takeover with clean re-arm) | **PARTIAL** | `app/main.js` (`watchEscape` lines 1940–1957: single `Esc` stops, double-`Esc` within 1000 ms hides). `app/hotkey.js` (`Control+Space` global toggle). `app/input-guard.js` (`pointerMode`: `sensitive` / `standard` / `controller`, `movedDuringAction`, `watchMovement`). `app/pointer.js` pauses on drag (`pressing()`). | Moving the mouse during **non-drag** work is deliberately **ignored** on Windows when FreeSky uses its own overlay pointer (see README: *"moving your mouse doesn't stop it"*). Add optional **mouse-move takeover mode with clean re-arm** after a brief idle/user click. |
| 7a | Windows guard: Existing-Chrome reuse | **MISSING** | `app/windows-apps.js` spawns `chrome.exe` from fixed install paths with no CDP/window-reuse logic. `app/browser/index.js` creates an isolated ephemeral Electron `BrowserWindow` with its own `session.fromPartition("browser-...")`. | Port existing-Chrome detection/window reuse pattern from `Mark-LVII-main` (read-only reference) with explicit user consent and isolation checks. |
| 7b | Windows guard: Single-tab-close isolation | **MISSING** | `app/shortcuts.js` does not define a guarded single-tab close command, and there is no Windows tab-ownership check preventing `Ctrl+W` from closing the user's unrelated tabs or entire Chrome window. | Add **single-tab-close isolation** so automated close actions only affect a tab FreeSky opened/verified, never wiping the user's existing tabs. |
| 7c | Windows guard: Password-field screenshot blocking | **PARTIAL** | `app/controls/windows-helper.cs` checks `AutomationElement.IsPasswordProperty` (line 121). `app/controls/map.js` filters password-like control names (line 23). `app/browser/control.js` filters password inputs (line 38). | Does **not** actively block or redact **screenshots** before sending frames to cloud/local models when a password field is focused on Windows. Add pre-capture password-focus blocking/redaction. |
| 7d | Windows guard: Click/key-only approval for pay/delete | **PARTIAL** | `app/controls/cost.js` classifies `pay`, `delete`, `run`, `send`, `move`, `agree` locally across many languages (model can only add warnings, never remove them). `app/controls/question.js` builds exact review cards. `app/controls/answer.js` requires a randomized spoken **number** (`"Allow 47"`) for strict actions (`pay`/`delete`). | Voice approval with number is still allowed for `pay`/`delete` (`app/controls/answer.js`). For strict Windows safety parity, add a **click/key-only approval** policy for `pay`/`delete` (disabling voice confirmation for irreversible financial/destructive actions). |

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

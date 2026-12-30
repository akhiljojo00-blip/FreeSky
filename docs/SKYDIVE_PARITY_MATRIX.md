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
| 3 | Adaptive live frame-delta screen capture (CPU/VRAM safe for RTX 2050 4 GB) | **HAVE** | `app/screen-sample.js` (`sampleSignature`, `frameDeltaRatio`, `hasMeaningfulChange`, `AdaptiveCadence`) & `app/gemini.js` (`ScreenStream`) — 64-bin O(64) delta gating ignores minor noise (clock ticks/cursor blink), boosts cadence immediately on input/change, backs off smoothly when idle (`maxMs = 3000` default / `1800` fastest), and preserves Batch B password-field blocking. | Completed in Batch C (verify live VRAM/CPU on RTX 2050 during manual smoke). |
| 4 | Streaming act-while-listening & mid-task steering in one unified voice+text session | **HAVE** | `app/skydive.js` (`classifySteeringInput`), `app/main.js` (`steer` IPC handler), `app/gemini.js` (`ScreenStream.boost`), & `app/realtime.js` — supports mid-task typed steering (`stop`, `wait`, redirects like `"no, the other tab"`) while preserving the active listening session and boosting fresh capture. | Completed in Batch C (verify live provider voice+text barge-in during manual smoke). |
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
- **Batch C — Adaptive Live Capture & Unified Streaming Session (Complete)**
  - Tile/delta-based **adaptive frame-delta capture** tuned for RTX 2050 (4 GB VRAM) / CPU budgets.
  - Unified streaming voice+text **mid-task steering** without tearing down the active task loop.
  - Automated parity & isolation gate: `npm run check:parity` ([scripts/check_parity.js](../scripts/check_parity.js)).
  - **Windows helper note:** `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe` is present in this environment. The prebuilt `vendor/controls/win-x64/opensky-controls.exe` retains upstream Opensky metadata until FreeSky cuts a signed release build (keeps `test/windows-controls.test.js` green without mutating the binary).
  - **Live check note:** End-to-end live Gemini Live / OpenAI Realtime voice+text steering and physical RTX 2050 VRAM measurements require user API keys and explicit consent (`NEEDS LIVE CHECK`).

---

## Attribution

FreeSky is an open-source Windows-first fork of [Opensky](https://github.com/saadkamal/opensky) (MIT License, `Copyright (c) 2026 Saad Kamal and Opensky contributors`), maintained by **Akhil Jojo** (`https://github.com/akhiljojo00-blip`).

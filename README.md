# FreeSky

**FreeSky** is a standalone, open-source, Windows-first AI desktop assistant by **[Akhil Jojo](https://github.com/akhiljojo00-blip)** — built as a feature-parity fork of [Opensky](https://github.com/saadkamal/opensky) (MIT) with Skydive-style live control, visual guidance, and hardened Windows safety guards.

> **Upstream attribution:** Built on top of **Opensky** (`Copyright (c) 2026 Saad Kamal and Opensky contributors`, MIT License). Upstream auto-update polling is disabled (`build.publish: []`) so FreeSky remains strictly isolated.

## Key Features (10/10 Parity Gate)
- **Click-through Annotation Overlay:** Circles/ellipses, arrowheads, callout cards, and voice/text color presets (`gold`, `cyan`, `emerald`, `crimson`, `white`).
- **Guide Mode ("Teach Me"):** Annotate-only mode that hard-blocks real mouse, keyboard, scroll, and app-launch actions.
- **Adaptive Frame-Delta Capture:** 64-bin tile delta gating with smooth FPS backoff tuned for laptop GPUs (e.g., RTX 2050 4 GB VRAM).
- **Unified Voice + Text Steering:** Steer or interrupt mid-task (`stop`, `wait`, redirect) inside the same live session without tearing down voice.
- **Speed & Cursor Presets:** `default` / `fastest` cadence toggle and `slow` / `normal` / `fast` / `instant` cursor presets.
- **Instant Takeover & Safety Guards:** Double-`Esc`, `Ctrl+Space`, and optional mouse-move takeover with clean idle re-arm; password-field screenshot blocking; click/key-only approval for `pay`/`delete`; existing-Chrome reuse; single-tab-close isolation.
- **Bring Your Own AI:** Works with **Gemini 4 Live**, OpenRouter, OpenAI, local Ollama, or local `whisper-server`.

## Verify
```bash
npm ci
npm run check:parity   # Verifies MIT license, updater isolation, parity matrix, and full test suite
npm start

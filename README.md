# FreeSky

**FreeSky** is a standalone, open-source, Windows-first desktop AI agent inspired by ChatGPT Skydive. Tell it what to do by voice or text to see your screen, annotate, guide, click, scroll, and type across Windows apps.

> **Attribution:** FreeSky is maintained by **Akhil Jojo** ([github.com/akhiljojo00-blip](https://github.com/akhiljojo00-blip)) and is built on top of **[Opensky](https://github.com/saadkamal/opensky)** (MIT License, `Copyright (c) 2026 Saad Kamal and Opensky contributors`). See [LICENSE](LICENSE) for the full MIT license notice.

## Status

- **Phase 1 (Complete):** FreeSky rebrand, upstream auto-updater isolation, clean baseline test suite, and [ChatGPT Skydive Parity Matrix](docs/SKYDIVE_PARITY_MATRIX.md).
- **Upstream Auto-Updater:** Intentionally **disabled** in `app/updates.js` and `package.json` (`build.publish: []`) so FreeSky never checks or overwrites itself with upstream `saadkamal/opensky` binaries.

## Development (Windows)

```powershell
# Install dependencies (using locked versions)
npm ci --ignore-scripts

# Run the test suite
npm test

# Check formatting + tests
npm run check

# Launch FreeSky locally
npm start
```

## Documentation

- [Skydive Parity Matrix](docs/SKYDIVE_PARITY_MATRIX.md) — Current `HAVE` / `PARTIAL` / `MISSING` audit and Batch A/B/C porting plan.
- [Product Guide](PRODUCT.md) — Feature rules and safety guarantees inherited from Opensky.
- [Security & Privacy](SECURITY.md) — Isolation, consent, and data boundaries.
- [Design System](DESIGN.md) — UI tokens, components, and flows.
- [License](LICENSE) — MIT License (`Copyright (c) 2026 Saad Kamal and Opensky contributors`).

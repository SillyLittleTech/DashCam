# DashCam

A lightweight **cross-platform Tauri** dashboard that streamlines development workflows by managing long-running tasks from a single control panel.

## Overview

DashCam provides an interface to start, stop, and restart common development processes and workflows:

- Development server (`npm run dev`)
- Playwright code generation (`npx playwright codegen`)
- Custom workflow commands (“outlets”)
- Web previews (webview outlet)

The app displays real-time log output for each process, supports log clearing, and lets you configure the project directory so all commands run in the correct location.

## Requirements

- Node.js (recommended: v20+)
- Rust toolchain (stable)
- Platform deps required by Tauri on your OS

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Run in dev mode:

```bash
npm run tauri:dev
```

3. Build a release binary:

```bash
npm run tauri:build
```

4. Configure the **Project root** field inside the app (so commands run from that folder).

## Notes

- **Transparency** is controlled via the app’s background alpha. Some OS-level opacity APIs vary across platforms.
- **Always on top** and **pin-to-top-edge** are applied via window APIs (best-effort depending on OS/window manager).

## Project Structure

- `src/` – React UI
- `src-tauri/` – Tauri (Rust) backend and config
- `legacy/` – archived SwiftUI implementation (will be removed once the Tauri port fully replaces it)

## Customization

Outlets are stored locally and can be customized (commands, URLs, etc.). More advanced outlet authoring can be built on top of the outlet definitions.

## License

This project is licensed under the BSD 3-Clause License. See the [LICENSE](LICENSE) file for details.

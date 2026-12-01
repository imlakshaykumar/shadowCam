# AGENTS.md

## Project

Shadow Cam is a local webcam app built with React, Vite, TypeScript, and plain CSS. Read the [architecture](docs/architecture.md) before moving responsibilities between modules and the [roadmap](docs/roadmap.md) before expanding scope.

## Working in this repository

- Inspect the current code, module boundaries, and Git status before editing. Trace the relevant path from user input through cleanup and verify version-specific APIs against installed types or official docs.
- Keep changes focused and preserve user edits. Use existing code and browser APIs where practical. Ask before making an unrelated architectural change, publishing, deploying, or taking a destructive action.
- Keep the React entry point in `src/main.tsx` and cross-module wiring in `src/app`. Put feature logic, styles, and assets in the module that owns them. Connect modules through `App.tsx` using props and callbacks.
- Keep webcam frames and hand landmarks on the device. Request camera access from **Start camera** and leave microphone capture disabled. Keep model assets locally served and verify runtime network behavior before upgrading MediaPipe.
- Preserve the shared effect trigger for the button, Space, and hand seal. Keep native keyboard behavior for focused controls and release browser resources when their owning session ends.
- Use clear TypeScript types and straightforward control flow. Add regression coverage for important behavior, especially timing, permission failures, and resource cleanup.

## Before handing off

Run `npm run build` and `npm test`. Use the [testing guide](docs/testing.md) for browser and hardware checks that apply to the change. Review the final diff and report what changed, what was verified, and which checks still require a physical webcam or audio device.

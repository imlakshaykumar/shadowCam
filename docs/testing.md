# Testing

Run these checks on Node.js 22.12 or newer.

```sh
npm ci
npm run build
npm test
```

The build includes strict TypeScript checks. The test suite applies landmark fixtures to the pose rules and checks first-frame activation, repeated matches, rearming, and dropped frames.

Run `npm run dev` for local browser testing or `npm run preview` to serve the production build.

## Manual checks

1. Open the page with the camera off. Click **Start camera** and deny permission. Check that the message tells you how to enable access. Allow access in the browser's site settings and start again.
2. Check that the preview is 16:9 and that **Stop camera** turns off the webcam indicator. Start it again and check that the live feed returns.
3. Click **Trigger effect**. Check that you hear a short puff, the smoke covers the cut, the log holds for about two seconds, and the live feed returns. Shrink the browser window to judge whether the log reads at call-tile size.
4. Click the preview to move focus off the controls, then press **Space**. Hold it past the end of the effect, and try several quick presses during another run. Each run should play once. Tab to **Stop camera** and press **Space** to check that the focused button still responds normally.
5. Start the camera, trigger the effect, and stop the camera while the log is showing. Check that the webcam indicator turns off and that restarting shows a clean live feed. Close the page with the camera running and check that the indicator turns off again.
6. Enable **Hand seal**. At normal call distance, try ten deliberate seals, then talk and gesture naturally for two minutes. Count misses and accidental triggers. Hold one seal past the end of the effect and check that it fires once. On a fresh page, use the seal as the first trigger and listen for the puff.
7. Click **Record custom sign** and hold a steady pose through the countdown and capture. Release it, then show it briefly from the front and from the side, keeping each signing hand in view. Reload and repeat to check persistence. Try **Record again** with your hands out of view to check that a failed capture preserves the saved pose. Click **Forget sign** and verify the default sign is active again.
8. Ask someone else to make the saved 3D sign using the same camera. Check that the first match triggers the effect. Ask them to change one finger position and check that the changed sign is rejected.

## Checks run

- `npm run build` passed TypeScript checking and the Vite production build.
- Headless Chromium with a simulated webcam verified click-to-request access, permission denial, start, stop, restart, 16:9 playback, and continuous playback under the effect.
- The button and **Space** each completed one sequence. Smoke covered the cut, the log held for about two seconds, and held or repeated presses did not stack effects. Focused buttons kept their native behavior.
- Stopping mid-effect, a late camera grant after stop, the `pagehide` handler, and React unmount all released camera tracks. Unmount also cleared the active timer.
- The Web Audio source played to completion, and the visuals still ran with audio initialization forced to fail. The log was inspected in a 326 × 184 preview.
- Four automated pose and timing tests passed. Chromium loaded the real tracker against a simulated camera on both Vite servers. The production preview loaded all tracking assets from localhost.
- Earlier browser tests with injected landmarks verified that release rearms the trigger and that disabling tracking or stopping the camera closes the tracker. A simulated model load failure left the manual trigger usable.
- After the module refactor, the build, all four tests, and the simulated-camera browser checks passed again. The desktop preview and call-tile log screenshots matched their pre-refactor renders.
- The live-capture build and all seven tests passed. Chromium with injected landmarks verified recording, release before triggering, rejecting a different pose, canceled and failed capture, persistence across reload, and forgetting the saved sign.
- The 3D matching build and all ten tests passed. Chromium recognized a simulated 90-degree side view, rejected a different pose, and upgraded an earlier image-based recording through **Record again**. Timing tests verified a 500 ms hold with one brief miss and a reset after sustained or repeated misses.
- The build and all twelve tests passed after updating the matcher for different hand proportions. Chromium used an existing 3D recording to match a simulated hand with different finger lengths and palm width from a mirrored side angle. It rejected an altered finger shape.
- The instant-trigger build and all ten tests passed. In Chromium, one matching frame triggered the default sign once and the saved 3D sign once from a simulated side view.

Recognition accuracy with real hands, accidental triggers during conversation, and audible sound on your output device still need a manual check.

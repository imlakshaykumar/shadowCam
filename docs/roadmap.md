# Roadmap

## Milestone 1 — Local preview

Implemented the 16:9 preview, click-to-start camera, button and Space triggers, original sound, CSS smoke, and the two-second log scene. See the [testing guide](testing.md) for browser checks and the hardware checklist.

## Milestone 2 — Hand seal

Implemented opt-in hand tracking, a default pose rule, and custom sign recording. The first match triggers the effect and releasing the pose rearms it. The remaining trial is to count missed and accidental triggers at normal call distance while talking and gesturing.

## Milestone 3 — Call demo

Capture the composed preview with OBS and route it into Google Meet through a virtual camera. Join from a second device to verify the timing and legibility from the other participant's view. Test call audio separately.

Use the demo to choose between a browser extension and a packaged virtual camera for public use. Add a canvas compositor when the effect needs to produce an outgoing video stream. Use original visuals and sound for public releases.

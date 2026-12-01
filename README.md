# Shadow Cam

Shadow Cam is a local webcam prank. A smoke puff covers the cut to a wooden log, then the live preview returns about two seconds later. The camera stream and the synthesized sound stay in the browser.

## Run locally

Use Node.js 20.19+ on the 20.x line, or 22.12 and newer.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite and click **Start camera**. The browser will ask for camera access if needed.

## Use the hand seal

Enable **Hand seal** and wait for **Show the seal**. Raise both hands at chest height with your palms toward the camera. Point your index and middle fingers up, fold your ring and little fingers, and leave a gap between your hands. The first match triggers the same effect as the button or **Space**. Drop the pose until **Show the seal** reappears to trigger it again.

To teach a custom sign, click **Record custom sign**, use the three-second countdown to get into position, and hold the pose for one second. It can use one or two hands. Release the sign after it saves, then show it again to trigger the effect as soon as it matches. Keep your signing hands visible when turning sideways. If you recorded a sign before 3D matching was added, click **Record again** to update it. Shadow Cam saves landmark examples in the current browser. Use **Forget sign** to restore the default.

Other people in view of the webcam can use the same saved 3D sign. The matcher compares finger bends and directions and allows differences in palm width, finger length, and handedness.

## Build and test

```sh
npm run build
npm run preview
npm test
```

The automated tests require Node.js 22.12 or newer.

## Project docs

- [Architecture](docs/architecture.md) explains module boundaries, camera and effect cleanup, and model assets.
- [Testing](docs/testing.md) covers automated checks, the browser results, and the physical webcam trial.
- [Roadmap](docs/roadmap.md) tracks the local milestones and the call demo.
- [Repository instructions](AGENTS.md) cover how to make and verify changes.

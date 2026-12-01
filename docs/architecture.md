# Architecture

Shadow Cam is a single-page React app. Vite serves the app, the hand-landmark model, and WebAssembly. The browser handles webcam capture, inference, visual effects, and sound.

```text
src/
├── main.tsx                   React entry point
├── app/
│   ├── App.tsx                Module composition and Space shortcut
│   └── styles.css             Page layout, theme, and common control styles
└── modules/
    ├── camera/                Stream lifecycle, preview, and camera controls
    ├── hand-seal/             Opt-in tracking, pose rule, timing, and model asset
    └── substitution/          Effect sequence, visual layers, controls, and sound
tests/                         Automated pose and timing checks
```

## Module boundaries

| Module | Owns | Main files |
| --- | --- | --- |
| Camera | Webcam permission, tracks, video playback, camera errors, and release | [`useCamera.ts`](../src/modules/camera/useCamera.ts), [`CameraPreview.tsx`](../src/modules/camera/CameraPreview.tsx) |
| Hand seal | The opt-in control, landmark sampling, the finger rule, and trigger rearming | [`HandSealTracking.tsx`](../src/modules/hand-seal/HandSealTracking.tsx), [`handSeal.ts`](../src/modules/hand-seal/handSeal.ts) |
| Substitution | Effect timing, the smoke and log layers, manual controls, and puff sound | [`useSubstitution.ts`](../src/modules/substitution/useSubstitution.ts), [`SubstitutionLayers.tsx`](../src/modules/substitution/SubstitutionLayers.tsx), [`playPoof.ts`](../src/modules/substitution/playPoof.ts) |

[`App.tsx`](../src/app/App.tsx) connects the modules with props and callbacks. It supplies the same video element to the preview and tracker, and places the substitution layers over the video through the preview's children. Feature modules import their own styles and use the app's common panel, button, and status styles.

## Camera and effect lifecycle

1. **Start camera** prepares the local audio context in the click handler and requests a video stream. The camera reports **Live** after the video starts playing. A request that resolves after stop or unmount has its tracks stopped immediately.
2. The button, Space, and a recognized hand seal call the same app trigger. A synchronous guard rejects extra triggers during an active effect.
3. The smoke animation reaches full cover before the log is inserted. The log stays in the preview for two seconds while the underlying video keeps playing.
4. **Stop camera**, a track ending, or `pagehide` closes the camera session and resets the effect. React cleanup also releases camera tracks, the effect timer, and audio on unmount. The hand tracker closes when tracking is disabled or the live camera ends, including when its in-flight initialization finishes after cleanup.

## Hand tracking

Tracking starts when **Hand seal** is enabled and the camera is live. The tracker samples fresh frames at most 12 times a second. The default pose rule checks two raised fingers and two folded fingers on each hand. Both default and custom signs trigger on the first matching sample. Rearming requires 250 ms of observed release. Gaps in observations reset pending release timing.

[`customHandSign.ts`](../src/modules/hand-seal/customHandSign.ts) measures 3D landmarks relative to each palm's axes and size. This lets a change in viewing angle preserve the finger shape used for matching. A two-hand sign requires two visible hands and compares their shapes independently because MediaPipe reports each hand with its own center. [MediaPipe landmark output](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web#task-output)

For a 3D sign, the matcher derives unit directions from the segments between finger joints. Comparing those directions reduces sensitivity to differences in finger length and palm width. It checks each finger and the whole hand, and accepts either handedness. Existing 3D recordings already contain the joint coordinates needed for these comparisons.

Live capture collects one second of examples after a countdown. It saves consistent landmark examples in browser storage and uses them in place of the default pose rule. The first activation after recording requires a release. Older image-based recordings use their original matcher until they are recorded again.

The model is Google's unmodified Hand Landmarker float16 version 1. The runtime is pinned to MediaPipe Tasks Vision 0.10.35 to keep tracking free of usage reporting. Both are loaded from the app's origin. [Model source](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) · [Runtime license](../public/licenses/mediapipe-apache-2.0.txt)

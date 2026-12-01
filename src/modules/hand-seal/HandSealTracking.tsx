import { useEffect, useRef, useState, type RefObject } from 'react'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import modelAssetPath from './assets/hand-landmarker.task?url'
import {
  buildCustomHandSign,
  describeImageHandPose,
  describeWorldHandPose,
  loadCustomHandSign,
  matchesCustomHandSign,
  saveCustomHandSign,
  type HandPose,
} from './customHandSign'
import { createSealGate, matchesHandSeal } from './handSeal'

const SAMPLE_INTERVAL_MS = 1_000 / 12
const COUNTDOWN_MS = 3_000
const RECORDING_MS = 1_000

const feedback = {
  loading: 'Loading hand tracking…',
  ready: 'Show the seal.',
  release: 'Release the seal to try again.',
  error: 'Hand tracking unavailable. Toggle Hand seal to retry.',
}

// MediaPipe's script loader uses shared globals while initializing WebAssembly.
let pendingLoad: Promise<void> = Promise.resolve()

function loadLandmarker(signal: AbortSignal) {
  const load = pendingLoad.then(async () => {
    if (signal.aborted) return
    const { HandLandmarker } = await import('@mediapipe/tasks-vision')
    if (signal.aborted) return

    return HandLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
      baseOptions: { modelAssetPath, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 2,
    })
  })

  pendingLoad = load.then(() => {}, () => {})
  return load
}

interface HandSealTrackingProps {
  videoRef: RefObject<HTMLVideoElement | null>
  onSeal: () => void
}

interface Recording {
  startsAt: number
  endsAt: number
  samples: HandPose[]
}

export default function HandSealTracking({ videoRef, onSeal }: HandSealTrackingProps) {
  const [status, setStatus] = useState(feedback.loading)
  const [customSign, setCustomSign] = useState(loadCustomHandSign)
  const [isRecording, setIsRecording] = useState(false)
  const [notice, setNotice] = useState('')
  const signRef = useRef(customSign)
  const recordingRef = useRef<Recording | null>(null)
  const gateRef = useRef(createSealGate())

  function toggleRecording() {
    if (recordingRef.current) {
      recordingRef.current = null
      setIsRecording(false)
      setStatus(feedback.release)
      setNotice('Capture canceled.')
      return
    }

    const startsAt = performance.now() + COUNTDOWN_MS
    recordingRef.current = { startsAt, endsAt: startsAt + RECORDING_MS, samples: [] }
    gateRef.current = createSealGate({ requireRelease: true })
    setIsRecording(true)
    setStatus('Get ready… 3')
    setNotice('')
  }

  function forgetSign() {
    signRef.current = null
    setCustomSign(null)
    gateRef.current = createSealGate({ requireRelease: true })
    const saved = saveCustomHandSign(null)
    setNotice(saved ? 'Default sign restored.' : 'Using the default sign for this session. Browser storage is unavailable.')
  }

  useEffect(() => {
    const session = new AbortController()
    let landmarker: HandLandmarker | undefined
    let frame = 0
    let lastSample = -Infinity
    let lastVideoTime = -1

    function dispose() {
      cancelAnimationFrame(frame)
      recordingRef.current = null
      landmarker?.close()
      landmarker = undefined
    }

    function finishRecording(recording: Recording) {
      recordingRef.current = null
      setIsRecording(false)
      setStatus(feedback.release)

      const sign = buildCustomHandSign(recording.samples)
      if (!sign) {
        setNotice('Couldn’t capture a steady sign. Keep your hands visible and try again.')
        return
      }

      signRef.current = sign
      setCustomSign(sign)
      gateRef.current = createSealGate({ requireRelease: true })
      const saved = saveCustomHandSign(sign)
      setNotice(saved ? 'Custom sign saved in this browser.' : 'Custom sign learned for this session. Browser storage is unavailable.')
    }

    function sample(now: number) {
      const recording = recordingRef.current
      if (recording) {
        if (now >= recording.endsAt) finishRecording(recording)
        else setStatus(now >= recording.startsAt
          ? 'Recording… hold your sign.'
          : `Get ready… ${Math.ceil((recording.startsAt - now) / 1_000)}`)
      }

      const video = videoRef.current
      if (landmarker && video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.currentTime !== lastVideoTime && now - lastSample >= SAMPLE_INTERVAL_MS) {
        lastSample = now
        lastVideoTime = video.currentTime

        try {
          const result = landmarker.detectForVideo(video, now)
          if (recording) {
            if (now >= recording.startsAt && now < recording.endsAt) {
              const pose = describeWorldHandPose(result.worldLandmarks)
              if (pose) recording.samples.push(pose)
            }
          } else {
            const activeSign = signRef.current
            let matches: boolean
            if (activeSign) {
              const pose = activeSign.space === 'world'
                ? describeWorldHandPose(result.worldLandmarks)
                : describeImageHandPose(result.landmarks, video.videoWidth / video.videoHeight)
              matches = matchesCustomHandSign(pose, activeSign)
            } else {
              matches = matchesHandSeal(result)
            }
            const next = gateRef.current(matches, now)
            if (next === 'trigger') onSeal()
            setStatus(feedback[next === 'trigger' ? 'release' : next])
          }
        } catch {
          dispose()
          setIsRecording(false)
          setNotice('')
          setStatus(feedback.error)
          return
        }
      }

      frame = requestAnimationFrame(sample)
    }

    void loadLandmarker(session.signal).then((model) => {
      if (session.signal.aborted) {
        model?.close()
      } else if (model) {
        landmarker = model
        setStatus(feedback.ready)
        frame = requestAnimationFrame(sample)
      }
    }).catch(() => {
      if (!session.signal.aborted) setStatus(feedback.error)
    })

    return () => {
      session.abort()
      dispose()
    }
  }, [onSeal, videoRef])

  const trackerReady = status !== feedback.loading && status !== feedback.error

  return (
    <>
      <p className="seal-instructions">
        {isRecording
          ? 'Show your custom sign. Keep your wrists and fingertips visible.'
          : customSign
            ? customSign.space === 'world'
              ? 'Your custom sign is active. Keep your signing hands visible when turning sideways.'
              : 'Your saved sign is active. Record again to enable side-angle recognition.'
            : 'Face both palms toward the camera. Hold your index and middle fingers up on each hand, with a gap between your hands.'}
      </p>
      <p className="seal-status" role="status">{status}</p>
      <div className="seal-actions">
        <button type="button" className="button button-secondary" onClick={toggleRecording} disabled={!trackerReady}>
          {isRecording ? 'Cancel recording' : customSign ? 'Record again' : 'Record custom sign'}
        </button>
        {customSign && !isRecording && (
          <button type="button" className="button button-secondary" onClick={forgetSign}>Forget sign</button>
        )}
      </div>
      {notice && <p className="seal-instructions" role="status">{notice}</p>}
    </>
  )
}

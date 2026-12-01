import { useState, type RefObject } from 'react'
import HandSealTracking from './HandSealTracking'
import './hand-seal.css'

interface HandSealControlProps {
  cameraLive: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  onSeal: () => void
}

export default function HandSealControl({ cameraLive, videoRef, onSeal }: HandSealControlProps) {
  const [enabled, setEnabled] = useState(false)

  return (
    <div className="seal-control">
      <label className="seal-toggle">
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        Hand seal
      </label>
      {enabled && (
        cameraLive
          ? <HandSealTracking videoRef={videoRef} onSeal={onSeal} />
          : <p className="seal-status">Start the camera to track hands.</p>
      )}
    </div>
  )
}

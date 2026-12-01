import type { ReactNode, RefObject } from 'react'
import type { CameraStatus } from './useCamera'
import './camera.css'

interface CameraPreviewProps {
  videoRef: RefObject<HTMLVideoElement | null>
  cameraStatus: CameraStatus
  children: ReactNode
}

export default function CameraPreview({
  videoRef,
  cameraStatus,
  children,
}: CameraPreviewProps) {
  return (
    <section className="panel preview-card" aria-labelledby="preview-title">
      <div className="preview-header">
        <h2 id="preview-title">Camera preview</h2>
        <span className="aspect-label">16:9</span>
      </div>
      <div className="preview" data-camera={cameraStatus}>
        <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera feed" />

        {cameraStatus !== 'live' && (
          <div className="preview-empty">
            <span className="camera-emblem" aria-hidden="true">
              <span className="camera-icon" />
            </span>
            <p>{cameraStatus === 'starting' ? 'Starting camera…' : 'Camera is off'}</p>
            <span>
              {cameraStatus === 'starting'
                ? 'Allow camera access if your browser asks.'
                : 'Start your camera to see the live preview.'}
            </span>
          </div>
        )}

        {children}
      </div>
    </section>
  )
}

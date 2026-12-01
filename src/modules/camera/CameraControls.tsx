import type { CameraStatus } from './useCamera'
import './camera.css'

interface CameraControlsProps {
  status: CameraStatus
  error: string
  onStart: () => void
  onStop: () => void
}

export default function CameraControls({ status, error, onStart, onStop }: CameraControlsProps) {
  return (
    <section className="panel control-card" aria-labelledby="camera-title">
      <div className="control-heading">
        <h2 id="camera-title">Camera</h2>
        <span className="status-badge camera-status" data-status={status} role="status">
          <span />
          {status === 'live' ? 'Live' : status === 'starting' ? 'Starting…' : 'Off'}
        </span>
      </div>
      <div className="camera-actions">
        <button className="button button-primary" onClick={onStart} disabled={status !== 'off'}>
          Start camera
        </button>
        <button className="button button-secondary" onClick={onStop} disabled={status === 'off'}>
          Stop camera
        </button>
      </div>
      {error && <p className="camera-error" role="alert">{error}</p>}
    </section>
  )
}

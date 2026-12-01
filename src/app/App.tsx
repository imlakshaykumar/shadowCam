import { useCallback, useEffect } from 'react'
import CameraControls from '../modules/camera/CameraControls'
import CameraPreview from '../modules/camera/CameraPreview'
import { useCamera } from '../modules/camera/useCamera'
import HandSealControl from '../modules/hand-seal/HandSealControl'
import SubstitutionControls from '../modules/substitution/SubstitutionControls'
import SubstitutionLayers from '../modules/substitution/SubstitutionLayers'
import { useSubstitution } from '../modules/substitution/useSubstitution'

export default function App() {
  const { phase, prepareAudio, reset, trigger, showLog } = useSubstitution()
  const { videoRef, status, error, start, stop, hasStream } = useCamera({
    onSessionStart: prepareAudio,
    onSessionStop: reset,
  })
  const cameraLive = status === 'live'

  const triggerEffect = useCallback(() => {
    if (cameraLive && hasStream()) trigger()
  }, [cameraLive, hasStream, trigger])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.code !== 'Space' || event.defaultPrevented || !cameraLive ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      ) return

      const target = event.target
      if (target instanceof HTMLElement && (
        target.isContentEditable || target.closest('button, input, textarea, select, a[href], summary')
      )) return

      event.preventDefault()
      if (!event.repeat) triggerEffect()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cameraLive, triggerEffect])

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <div className="wordmark">
            <span className="brand-icon" aria-hidden="true"><span /></span>
            <span>Shadow Cam</span>
          </div>
          <span className="status-badge privacy-label"><span /> On-device only</span>
        </div>
      </header>

      <main className="shell studio">
        <div className="intro">
          <h1>Camera studio</h1>
          <p>A little smoke and a wooden log take your place on camera.</p>
        </div>

        <div className="studio-layout">
          <CameraPreview videoRef={videoRef} cameraStatus={status}>
            <SubstitutionLayers phase={phase} onSmokeCovered={showLog} />
          </CameraPreview>

          <aside className="controls" aria-label="Camera and effect controls">
            <CameraControls status={status} error={error} onStart={start} onStop={stop} />
            <SubstitutionControls enabled={cameraLive} running={phase !== 'idle'} onTrigger={triggerEffect}>
              <HandSealControl cameraLive={cameraLive} videoRef={videoRef} onSeal={triggerEffect} />
            </SubstitutionControls>
          </aside>
        </div>
      </main>
    </>
  )
}

import type { EffectPhase } from './useSubstitution'
import './substitution.css'

interface SubstitutionLayersProps {
  phase: EffectPhase
  onSmokeCovered: () => void
}

export default function SubstitutionLayers({ phase, onSmokeCovered }: SubstitutionLayersProps) {
  return (
    <>
      {phase === 'log' && (
        <div className="log-scene" role="img" aria-label="A wooden substitution log">
          <div className="log-shadow" />
          <div className="log">
            <div className="log-bark" />
            <div className="log-end" />
          </div>
        </div>
      )}

      {phase !== 'idle' && (
        <div
          className="smoke"
          data-phase={phase}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && phase === 'smoke') {
              onSmokeCovered()
            }
          }}
        />
      )}
    </>
  )
}

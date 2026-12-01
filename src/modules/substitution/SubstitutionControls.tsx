import type { ReactNode } from 'react'
import './substitution.css'

interface SubstitutionControlsProps {
  enabled: boolean
  running: boolean
  onTrigger: () => void
  children: ReactNode
}

export default function SubstitutionControls({ enabled, running, onTrigger, children }: SubstitutionControlsProps) {
  return (
    <section className="panel control-card effect-card" aria-labelledby="effect-title">
      <h2 id="effect-title">Substitution effect</h2>
      <p className="effect-description">The log holds for two seconds, then the live feed returns.</p>
      <button
        className="button button-primary button-effect"
        disabled={!enabled}
        aria-disabled={enabled && running ? true : undefined}
        aria-keyshortcuts="Space"
        onClick={onTrigger}
      >
        <span>{running ? 'Effect running…' : 'Trigger effect'}</span>
        <kbd aria-hidden="true">Space</kbd>
      </button>
      {children}
    </section>
  )
}

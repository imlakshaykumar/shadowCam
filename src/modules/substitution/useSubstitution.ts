import { useCallback, useEffect, useRef, useState } from 'react'
import { createPoofPlayer } from './playPoof'

const LOG_HOLD_MS = 2_000

export type EffectPhase = 'idle' | 'smoke' | 'log'

interface RunningEffect {
  logTimer?: number
  stopSound?: () => void
}

export function useSubstitution() {
  const effectRef = useRef<RunningEffect | null>(null)
  const poofPlayerRef = useRef<ReturnType<typeof createPoofPlayer>>(undefined)
  const [phase, setPhase] = useState<EffectPhase>('idle')

  const releaseEffect = useCallback(() => {
    const effect = effectRef.current
    if (!effect) return

    window.clearTimeout(effect.logTimer)
    effect.stopSound?.()
    effectRef.current = null
  }, [])

  const prepareAudio = useCallback(() => {
    poofPlayerRef.current = createPoofPlayer()
  }, [])

  const releaseSession = useCallback(() => {
    releaseEffect()
    poofPlayerRef.current?.close()
    poofPlayerRef.current = undefined
  }, [releaseEffect])

  useEffect(() => releaseSession, [releaseSession])

  const reset = useCallback(() => {
    releaseSession()
    setPhase('idle')
  }, [releaseSession])

  const trigger = useCallback(() => {
    if (effectRef.current) return

    effectRef.current = { stopSound: poofPlayerRef.current?.play() }
    setPhase('smoke')
  }, [])

  function showLog() {
    const effect = effectRef.current
    if (!effect) return

    setPhase('log')
    effect.logTimer = window.setTimeout(() => {
      releaseEffect()
      setPhase('idle')
    }, LOG_HOLD_MS)
  }

  return { phase, prepareAudio, reset, trigger, showLog }
}

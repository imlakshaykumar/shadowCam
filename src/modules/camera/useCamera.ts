import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraStatus = 'off' | 'starting' | 'live'

interface CameraSessionCallbacks {
  onSessionStart: () => void
  onSessionStop: () => void
}

function cameraErrorMessage(error: unknown) {
  switch (error instanceof DOMException ? error.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was blocked. Allow it in your browser’s site settings and try again.'
    case 'NotFoundError':
      return 'No camera found. Connect a webcam and try again.'
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is unavailable. Close other apps using it, then try again.'
    default:
      return 'The camera couldn’t start. Check your browser’s camera settings and try again.'
  }
}

export function useCamera({ onSessionStart, onSessionStop }: CameraSessionCallbacks) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const sessionRef = useRef<AbortController | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('off')
  const [error, setError] = useState('')

  const release = useCallback(() => {
    sessionRef.current?.abort()
    sessionRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const stop = useCallback(() => {
    release()
    onSessionStop()
    setStatus('off')
  }, [onSessionStop, release])

  useEffect(() => {
    window.addEventListener('pagehide', stop)
    return () => {
      window.removeEventListener('pagehide', stop)
      release()
    }
  }, [release, stop])

  async function start() {
    if (sessionRef.current) return

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access needs a supported browser on localhost or HTTPS.')
      return
    }

    const session = new AbortController()
    sessionRef.current = session
    onSessionStart()
    setError('')
    setStatus('starting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      const video = videoRef.current

      // The browser may grant access after Stop camera or unmount.
      if (session.signal.aborted || !video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      streamRef.current = stream
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => {
          stop()
          setError('The camera disconnected. Reconnect it and try again.')
        }, { signal: session.signal, once: true })
      }

      video.srcObject = stream
      await video.play()
      if (!session.signal.aborted) setStatus('live')
    } catch (error) {
      if (session.signal.aborted) return
      stop()
      setError(cameraErrorMessage(error))
    }
  }

  const hasStream = useCallback(() => streamRef.current !== null, [])

  return { videoRef, status, error, start, stop, hasStream }
}

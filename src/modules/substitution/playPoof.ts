export function createPoofPlayer() {
  let context: AudioContext | undefined

  try {
    const audio = new AudioContext()
    context = audio
    // Open audio during Start camera so a later hand seal can play it.
    void audio.resume().catch(() => {})
    const duration = 0.34
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate)
    const samples = buffer.getChannelData(0)

    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = Math.random() * 2 - 1
    }

    return {
      play() {
        if (audio.state !== 'running') return

        try {
          const start = audio.currentTime
          const source = audio.createBufferSource()
          const filter = audio.createBiquadFilter()
          const gain = audio.createGain()
          source.buffer = buffer
          filter.type = 'lowpass'
          filter.frequency.setValueAtTime(1900, start)
          filter.frequency.exponentialRampToValueAtTime(260, start + duration)
          gain.gain.setValueAtTime(0, start)
          gain.gain.linearRampToValueAtTime(0.52, start + 0.025)
          gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
          source.connect(filter).connect(gain).connect(audio.destination)

          const disconnect = () => {
            source.onended = null
            source.disconnect()
            filter.disconnect()
            gain.disconnect()
          }

          source.onended = disconnect
          source.start()
          return () => {
            if (!source.onended) return
            source.stop()
            disconnect()
          }
        } catch {
          // The effect remains available when audio playback fails.
        }
      },
      close() {
        void audio.close().catch(() => {})
      },
    }
  } catch {
    if (context) void context.close().catch(() => {})
  }
}

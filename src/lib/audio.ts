let context: AudioContext | null = null

/** Browser erlauben Ton nur nach einem Klick, deshalb wird er beim Start einer Runde vorbereitet. */
export function prepareAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  void context.resume()
  return context
}

/** Zwei weiche Töne am Ende einer Runde. */
export function playChime(): void {
  if (!context) return
  const start = context.currentTime
  for (const [index, frequency] of [659.25, 880].entries()) {
    const at = start + index * 0.22
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 1)
  }
}

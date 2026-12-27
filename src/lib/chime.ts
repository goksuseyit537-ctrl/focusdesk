let context: AudioContext | null = null

/** Browser erlauben Ton nur nach einem Klick, deshalb wird er beim Start vorbereitet. */
export function prepareChime(): void {
  if (typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  void context.resume()
}

export function playChime(): void {
  if (!context) return
  const start = context.currentTime
  ;[659.25, 880].forEach((frequency, index) => {
    const at = start + index * 0.22
    const oscillator = context!.createOscillator()
    const gain = context!.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9)
    oscillator.connect(gain).connect(context!.destination)
    oscillator.start(at)
    oscillator.stop(at + 1)
  })
}

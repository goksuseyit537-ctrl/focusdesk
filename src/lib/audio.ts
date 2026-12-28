let context: AudioContext | null = null

/** Browser erlauben Ton nur nach einem Klick, deshalb wird er beim Start einer Runde vorbereitet. */
export function prepareAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  void context.resume()
  return context
}

/** Ein kurzer, synthetischer Explosions-Akzent am Ende einer Runde. Die Lautstärke bleibt begrenzt. */
export function playExplosion(): void {
  if (!context) return

  const start = context.currentTime
  const duration = 1.35
  const frameCount = Math.floor(context.sampleRate * duration)
  const buffer = context.createBuffer(1, frameCount, context.sampleRate)
  const samples = buffer.getChannelData(0)

  // Gefiltertes Rauschen erzeugt den kurzen Knall und das ausklingende Rumpeln.
  for (let index = 0; index < frameCount; index += 1) {
    const fade = Math.pow(1 - index / frameCount, 2.4)
    samples[index] = (Math.random() * 2 - 1) * fade
  }

  const noise = context.createBufferSource()
  noise.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(1500, start)
  filter.frequency.exponentialRampToValueAtTime(100, start + duration)

  const noiseGain = context.createGain()
  noiseGain.gain.setValueAtTime(0.0001, start)
  noiseGain.gain.exponentialRampToValueAtTime(0.18, start + 0.025)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  noise.connect(filter).connect(noiseGain).connect(context.destination)
  noise.start(start)
  noise.stop(start + duration)

  // Ein tiefer, schnell abfallender Sinuston gibt dem Effekt seinen Bass.
  const bass = context.createOscillator()
  bass.type = 'sine'
  bass.frequency.setValueAtTime(105, start)
  bass.frequency.exponentialRampToValueAtTime(42, start + 0.55)

  const bassGain = context.createGain()
  bassGain.gain.setValueAtTime(0.0001, start)
  bassGain.gain.exponentialRampToValueAtTime(0.22, start + 0.018)
  bassGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72)
  bass.connect(bassGain).connect(context.destination)
  bass.start(start)
  bass.stop(start + 0.72)
}

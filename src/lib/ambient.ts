import type { Ambient } from '../state/types'
import { prepareAudio } from './audio'

/*
 * Regen, Wellen und Rauschen entstehen hier aus Zufallszahlen und Filtern.
 * Deshalb braucht die Seite keine Tondateien und klingt auch ohne Netz.
 */

export type Sound = Exclude<Ambient, 'off'>

const LOOP_SECONDS = 14
const OVERLAP_SECONDS = 1.5
const FADE_SECONDS = 1.2
const PREVIEW_MS = 7000

/** Blendet das Ende in den Anfang, damit man die Schleife nicht hört. */
export function seamless(samples: Float32Array<ArrayBuffer>, overlap: number): Float32Array<ArrayBuffer> {
  const length = samples.length - overlap
  const loop = samples.slice(0, length)
  for (let index = 0; index < overlap; index += 1) {
    const angle = (index / overlap) * (Math.PI / 2)
    loop[index] = samples[index]! * Math.sin(angle) + samples[length + index]! * Math.cos(angle)
  }
  return loop
}

/** Dunkles Rauschen wie ein ferner Wasserfall. */
export function brownNoise(length: number): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(length)
  let last = 0
  for (let index = 0; index < length; index += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    samples[index] = last * 3.2
  }
  return samples
}

/** Helleres Rauschen, die Grundlage für Regen. Filter nach Paul Kellet. */
export function pinkNoise(length: number): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(length)
  const b = [0, 0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number, number]
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1
    b[0] = 0.99886 * b[0] + white * 0.0555179
    b[1] = 0.99332 * b[1] + white * 0.0750759
    b[2] = 0.969 * b[2] + white * 0.153852
    b[3] = 0.8665 * b[3] + white * 0.3104856
    b[4] = 0.55 * b[4] + white * 0.5329522
    b[5] = -0.7616 * b[5] - white * 0.016898
    samples[index] = (b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + white * 0.5362) * 0.11
    b[6] = white * 0.115926
  }
  return samples
}

/** Einzelne Tropfen: viele leise, wenige deutliche. */
export function addDrops(samples: Float32Array, rate: number, perSecond: number): void {
  const count = Math.round((samples.length / rate) * perSecond)
  for (let drop = 0; drop < count; drop += 1) {
    const start = Math.floor(Math.random() * samples.length)
    const loudness = 0.015 + 0.16 * Math.random() ** 5
    const decay = rate * (0.0012 + 0.005 * Math.random())
    const step = (2 * Math.PI * (1600 + 4200 * Math.random())) / rate
    const end = Math.min(samples.length, start + Math.floor(decay * 6))
    for (let index = start; index < end; index += 1) {
      const age = index - start
      samples[index]! += loudness * Math.exp(-age / decay) * Math.sin(step * age)
    }
  }
}

function noiseLoop(context: BaseAudioContext, render: (length: number) => Float32Array<ArrayBuffer>) {
  const rate = context.sampleRate
  const length = Math.round(LOOP_SECONDS * rate)
  const overlap = Math.round(OVERLAP_SECONDS * rate)
  const buffer = context.createBuffer(2, length, rate)
  for (const channel of [0, 1]) buffer.copyToChannel(seamless(render(length + overlap), overlap), channel)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.start()
  return source
}

function filter(context: BaseAudioContext, type: BiquadFilterType, frequency: number) {
  const node = context.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  return node
}

function volume(context: BaseAudioContext, value: number) {
  const node = context.createGain()
  node.gain.value = value
  return node
}

/** Langsames Auf und Ab, wie Wellen am Ufer. */
function swell(context: BaseAudioContext, seconds: number, depth: number, target: AudioParam) {
  const wave = context.createOscillator()
  wave.frequency.value = 1 / seconds
  wave.connect(volume(context, depth)).connect(target)
  wave.start()
}

/** Baut den Klang auf und hängt ihn an den Ausgang. Lautstärken sind so gewählt, dass alle drei gleich laut wirken. */
export function buildSound(context: BaseAudioContext, sound: Sound, output: AudioNode): void {
  const { sampleRate } = context
  switch (sound) {
    case 'rain': {
      const rain = noiseLoop(context, (length) => {
        const samples = pinkNoise(length)
        addDrops(samples, sampleRate, 260)
        return samples
      })
      rain.connect(filter(context, 'highpass', 420)).connect(filter(context, 'lowpass', 8200)).connect(volume(context, 0.8)).connect(output)
      noiseLoop(context, brownNoise).connect(filter(context, 'lowpass', 260)).connect(volume(context, 0.35)).connect(output)
      return
    }
    case 'waves': {
      const body = filter(context, 'lowpass', 620)
      const bodyLevel = volume(context, 0.62)
      noiseLoop(context, brownNoise).connect(body).connect(bodyLevel).connect(output)
      swell(context, 10.5, 330, body.frequency)
      swell(context, 10.5, 0.34, bodyLevel.gain)

      const foamLevel = volume(context, 0.2)
      noiseLoop(context, pinkNoise).connect(filter(context, 'highpass', 900)).connect(filter(context, 'lowpass', 5200)).connect(foamLevel).connect(output)
      swell(context, 10.5, 0.15, foamLevel.gain)
      swell(context, 17, 0.05, foamLevel.gain)
      return
    }
    case 'noise':
      noiseLoop(context, brownNoise).connect(filter(context, 'lowpass', 900)).connect(volume(context, 0.9)).connect(output)
  }
}

let playing: { sound: Sound; output: GainNode } | null = null
let level = 0.5
let preview: ReturnType<typeof setTimeout> | undefined
let waiting: (() => void) | null = null

/** Das Ohr hört Lautstärke nicht gleichmäßig, die halbe Reglerstellung soll sich halb so laut anfühlen. */
const toGain = (percent: number) => (percent / 100) ** 2

export function setAmbientVolume(percent: number): void {
  level = toGain(percent)
  if (playing) playing.output.gain.setTargetAtTime(level, playing.output.context.currentTime, 0.08)
}

function silence(): void {
  if (waiting) {
    window.removeEventListener('pointerdown', waiting)
    window.removeEventListener('keydown', waiting)
    waiting = null
  }
  if (!playing) return
  const { output } = playing
  playing = null
  output.gain.setTargetAtTime(0, output.context.currentTime, FADE_SECONDS / 4)
  setTimeout(() => output.disconnect(), FADE_SECONDS * 1500)
}

export function playAmbient(sound: Ambient): void {
  clearTimeout(preview)
  if (playing?.sound === sound) return
  silence()
  if (sound === 'off') return

  // Nach dem Neuladen erlaubt der Browser Ton erst wieder nach einer Berührung.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
    waiting = () => playAmbient(sound)
    window.addEventListener('pointerdown', waiting, { once: true })
    window.addEventListener('keydown', waiting, { once: true })
    return
  }

  const context = prepareAudio()
  if (!context) return
  const output = volume(context, 0)
  output.connect(context.destination)
  buildSound(context, sound, output)
  output.gain.setTargetAtTime(level, context.currentTime, FADE_SECONDS / 3)
  playing = { sound, output }
}

/** Kurz hineinhören, während der Timer steht. */
export function previewAmbient(sound: Ambient): void {
  playAmbient(sound)
  if (sound !== 'off') preview = setTimeout(silence, PREVIEW_MS)
}

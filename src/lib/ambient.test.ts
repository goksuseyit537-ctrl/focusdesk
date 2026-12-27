import { describe, expect, it } from 'vitest'
import { addDrops, brownNoise, pinkNoise, seamless } from './ambient'

const RATE = 8000
const peak = (samples: Float32Array) => samples.reduce((top, value) => Math.max(top, Math.abs(value)), 0)
const loudness = (samples: Float32Array) =>
  Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length)

describe('Klänge', () => {
  it('schließt die Schleife ohne Sprung', () => {
    // Eine Welle, die nicht aufgeht: Ohne Überblenden läge zwischen Ende und Anfang ein deutlicher Sprung.
    const wave = Float32Array.from({ length: 1000 }, (_, index) => Math.sin(index / 40))
    const loop = seamless(wave, 200)
    expect(loop).toHaveLength(800)
    expect(Math.abs(loop[0]! - loop.at(-1)!)).toBeLessThan(0.03)
    expect(Math.abs(wave[0]! - wave[799]!)).toBeGreaterThan(0.5)
  })

  it.each([
    ['dunkles Rauschen', brownNoise],
    ['helles Rauschen', pinkNoise],
  ])('%s ist hörbar und übersteuert nicht', (_, render) => {
    const samples = render(RATE * 4)
    expect(peak(samples)).toBeLessThanOrEqual(1)
    expect(loudness(samples)).toBeGreaterThan(0.02)
  })

  it('legt Tropfen über den Regen, ohne zu übersteuern', () => {
    const samples = new Float32Array(RATE * 2)
    addDrops(samples, RATE, 200)
    expect(loudness(samples)).toBeGreaterThan(0.002)
    expect(peak(samples)).toBeLessThan(0.6)
  })
})

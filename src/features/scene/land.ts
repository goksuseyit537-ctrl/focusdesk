/** Punkt einer Bergkette: x nach rechts, y ist die Höhe über dem Wasser. */
type Point = readonly [x: number, height: number]

/** Zufall mit festem Startwert, damit die Landschaft bei jedem Laden dieselbe ist. */
function seeded(seed: number): () => number {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** Halbiert jede Strecke und verschiebt die Mitte ein wenig, bis aus Gipfeln ein natürlicher Grat wird. */
function ridge(peaks: readonly Point[], roughness: number, seed: number): Point[] {
  const random = seeded(seed)
  let line = [...peaks]
  const isCoarse = () => line.some((point, index) => index > 0 && point[0] - line[index - 1]![0] > 9)
  while (isCoarse()) {
    line = line.flatMap((point, index): Point[] => {
      const next = line[index + 1]
      if (!next) return [point]
      const width = next[0] - point[0]
      return [point, [point[0] + width / 2, (point[1] + next[1]) / 2 + (random() - 0.5) * width * roughness]]
    })
  }
  return line
}

const round = (value: number) => Number(value.toFixed(1))

function outline(line: readonly Point[]): string {
  const top = line.map(([x, height]) => `L${round(x)} ${round(-height)}`).join('')
  return `M${line[0]![0]} 1${top}L${line.at(-1)![0]} 1Z`
}

function heightAt(line: readonly Point[], x: number): number {
  const index = Math.max(1, line.findIndex((point) => point[0] >= x))
  const [left, right] = [line[index - 1]!, line[index]!]
  return left[1] + ((right[1] - left[1]) * (x - left[0])) / (right[0] - left[0])
}

/** Halbe Tanne als [Breite, Höhe], von der Spitze bis zum Stamm. Die andere Hälfte ist gespiegelt. */
const FIR: readonly Point[] = [
  [0.17, 0.7],
  [0.08, 0.7],
  [0.32, 0.4],
  [0.16, 0.4],
  [0.48, 0.08],
  [0.07, 0.08],
  [0.07, -0.06],
]

interface Wood {
  size: (x: number) => number
  density: (x: number) => number
}

function firs(line: readonly Point[], seed: number, { size, density }: Wood): string {
  const random = seeded(seed)
  let path = ''
  let x = line[0]![0] + 8
  while (x < line.at(-1)![0] - 8) {
    const height = size(x) * (0.6 + random() * 0.6)
    const width = height * (0.36 + random() * 0.1)
    if (random() < density(x)) {
      const foot = 2 - heightAt(line, x)
      const side = (sign: number) => FIR.map(([w, h]) => `L${round(x + sign * width * w)} ${round(foot - height * h)}`)
      path += `M${round(x)} ${round(foot - height)}${side(1).join('')}${side(-1).reverse().join('')}Z`
    }
    x += width * (0.45 + random() * 0.75)
  }
  return path
}

/** Breite der gezeichneten Landschaft. Schmale Fenster zeigen ihre Mitte. */
export const LAND_WIDTH = 3000
export const LAND_HEIGHT = 340

/** In der Mitte liegt ein Tal, damit die Sonne dort frei auf- und untergehen kann. */
const VALLEY = 220

const far = ridge(
  [[-1500, 150], [-1240, 235], [-1010, 130], [-760, 248], [-600, 170], [-430, 206], [-240, 120], [-60, 96], [130, 128], [300, 84], [470, 104], [640, 150], [800, 232], [960, 168], [1160, 262], [1340, 170], [1500, 210]],
  0.2,
  7,
)
const middle = ridge(
  [[-1500, 90], [-1300, 150], [-1080, 84], [-900, 140], [-680, 96], [-520, 134], [-300, 70], [-120, 58], [40, 82], [220, 50], [420, 64], [600, 92], [760, 134], [930, 96], [1120, 156], [1300, 96], [1500, 140]],
  0.22,
  21,
)
const near = ridge(
  [[-1500, 70], [-1250, 96], [-1000, 52], [-800, 78], [-560, 46], [-360, 52], [-160, 28], [60, 36], [260, 20], [460, 30], [660, 52], [860, 84], [1060, 58], [1260, 96], [1500, 60]],
  0.14,
  33,
)
const shore = ridge(
  [[-1500, 46], [-1200, 38], [-900, 30], [-650, 26], [-420, 15], [-200, 8], [0, 5], [250, 4], [480, 8], [700, 20], [950, 32], [1200, 40], [1500, 46]],
  0.05,
  5,
)

export const LAND = {
  far: outline(far),
  middle: outline(middle),
  near: outline(near),
  nearWood: firs(near, 17, { size: (x) => 8 + (Math.abs(x - VALLEY) / 1000) * 9, density: () => 0.72 }),
  shore: outline(shore),
  shoreWood: firs(shore, 11, {
    size: (x) => 16 + Math.min(1, Math.abs(x - VALLEY) / 1000) ** 1.6 * 46,
    density: (x) => 0.25 + 0.72 * Math.min(1, Math.abs(x - VALLEY) / 620),
  }),
}

export interface Star {
  x: number
  y: number
  size: number
  light: number
}

/** Oben mehr als unten, wo der Himmel heller wird. */
export const STARS: readonly Star[] = (() => {
  const random = seeded(3)
  return Array.from({ length: 120 }, () => {
    const y = random() ** 1.5 * 100
    return {
      x: round(random() * 100),
      y: round(y),
      size: round(0.5 + random() * 0.9),
      light: Math.max(0.08, round((0.25 + random() * 0.65) * (1 - y / 115))),
    }
  })
})()

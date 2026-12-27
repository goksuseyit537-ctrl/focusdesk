import { memo, type CSSProperties, type ReactNode } from 'react'
import { LAND, LAND_HEIGHT, LAND_WIDTH, STARS } from './land'
import styles from './Stage.module.css'

/** Mehr Punkte wären auf dem Bogen nicht mehr zu unterscheiden. */
const MAX_DOTS = 60

interface Props {
  /** Verstrichener Teil der Runde, 0 bis 1. Danach steht die Sonne. */
  progress: number
  minutes: number
  running: boolean
  rest: boolean
  /** Eine neue Runde beginnt mit einem neuen Sonnenaufgang. */
  sunrise: string
  /** Vollbild: Uhr in der Mitte statt neben Begrüßung und Eingabe. */
  full?: boolean
  children: ReactNode
}

/** Der Tag über dem Schreibtisch: Die Sonne zieht in einer Runde einmal über den Himmel. */
export function Stage({ progress, minutes, running, rest, sunrise, full = false, children }: Props) {
  const sun = { '--sun': progress.toFixed(3) } as CSSProperties
  const dots = Math.min(MAX_DOTS, Math.max(1, minutes))
  return (
    <div className={styles.stage} data-full={full} data-running={running} data-rest={rest}>
      <Sky />
      <div className={styles.frame} aria-hidden>
        <div key={sunrise} className={styles.arch} style={sun}>
          <i className={styles.glow} />
          <Dots count={dots} past={Math.ceil(progress * dots)} />
          <i className={styles.disc} />
        </div>
      </div>
      <Land />
      <div className={styles.frame} aria-hidden>
        <div key={sunrise} className={styles.reflection} style={sun}>
          <svg className={styles.glitter} viewBox="-60 0 120 40">
            <path d="M-44 5h88M-30 14h64M-38 23h54M-14 32h30" />
          </svg>
        </div>
      </div>
      <div className={styles.frame}>{children}</div>
    </div>
  )
}

/** Ein Punkt je Minute, bei langen Runden ein Punkt für mehrere. */
const Dots = memo(function Dots({ count, past }: { count: number; past: number }) {
  return Array.from({ length: count + 1 }, (_, index) => (
    <i
      key={index}
      className={styles.dot}
      data-past={index < past}
      style={{ '--at': (index / count).toFixed(4) } as CSSProperties}
    />
  ))
})

/** Schleierwolken in zwei Schichten, die verschieden schnell ziehen: [x, y, halbe Breite, halbe Höhe]. */
const CLOUDS: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [
    [210, 66, 330, 13],
    [120, 92, 210, 9],
    [1290, 40, 360, 14],
    [1420, 70, 230, 8],
    [760, 128, 260, 8],
  ],
  [
    [480, 196, 340, 11],
    [390, 216, 190, 7],
    [1180, 178, 300, 9],
    [1500, 226, 280, 10],
    [70, 238, 220, 8],
  ],
]

/** Die meisten Sterne stehen still, zwei Gruppen funkeln abwechselnd. */
const STAR_GROUPS = [
  STARS.filter((_, index) => index % 9 > 1),
  STARS.filter((_, index) => index % 9 === 0),
  STARS.filter((_, index) => index % 9 === 1),
]

const Sky = memo(function Sky() {
  return (
    <div className={styles.sky} aria-hidden>
      {STAR_GROUPS.map((stars, group) => (
        <svg key={group} className={styles.stars} data-group={group}>
          {stars.map((star) => (
            <circle key={`${star.x} ${star.y}`} cx={`${star.x}%`} cy={`${star.y}%`} r={star.size} opacity={star.light} />
          ))}
        </svg>
      ))}
      {CLOUDS.map((bank, index) => (
        <svg key={index} className={styles.clouds} viewBox="0 0 1600 300" preserveAspectRatio="xMidYMid slice">
          {bank.map(([x, y, width, height]) => (
            <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={width} ry={height} fill="url(#focusdesk-cloud)" />
          ))}
        </svg>
      ))}
    </div>
  )
})

const box = `${-LAND_WIDTH / 2} ${-LAND_HEIGHT} ${LAND_WIDTH} ${LAND_HEIGHT}`

const Land = memo(function Land() {
  return (
    <div className={styles.land} aria-hidden>
      <svg className={styles.hills} viewBox={box} preserveAspectRatio="xMidYMax slice">
        <use href="#focusdesk-land" />
      </svg>
      <div className={styles.water}>
        <svg className={styles.mirror} viewBox={box} preserveAspectRatio="xMidYMax slice">
          <use href="#focusdesk-land" />
        </svg>
      </div>
    </div>
  )
})

/** Einmal auf der Seite. Berge, Spiegelung und Vollbild verwenden dieselben Pfade. */
export const LandDefinition = memo(function LandDefinition() {
  const haze = (name: string, top: number) => (
    <linearGradient id={`focusdesk-${name}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-top} y2="0">
      <stop offset="0" stopColor={`var(--${name})`} />
      <stop offset="1" stopColor={`color-mix(in oklab, var(--${name}) 48%, var(--mist))`} />
    </linearGradient>
  )
  return (
    <svg className={styles.definition} aria-hidden>
      <defs>
        <radialGradient id="focusdesk-cloud">
          <stop offset="0" stopColor="var(--cloud)" />
          <stop offset="0.5" stopColor="var(--cloud)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--cloud)" stopOpacity="0" />
        </radialGradient>
        {haze('range-1', 250)}
        {haze('range-2', 150)}
        {haze('range-3', 90)}
        <g id="focusdesk-land">
          <path d={LAND.far} fill="url(#focusdesk-range-1)" />
          <path d={LAND.middle} fill="url(#focusdesk-range-2)" />
          <path d={LAND.near} fill="url(#focusdesk-range-3)" />
          <path d={LAND.nearWood} fill="var(--range-3)" opacity="0.9" />
          <path d={LAND.shore} fill="var(--range-4)" />
          <path d={LAND.shoreWood} fill="var(--range-4)" />
        </g>
      </defs>
    </svg>
  )
})

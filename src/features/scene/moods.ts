import type { Sky } from '../../state/types'

export type Mood = Exclude<Sky, 'auto'>

export const SKIES: ReadonlyArray<{ value: Sky; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'morning', label: 'Morgen' },
  { value: 'day', label: 'Tag' },
  { value: 'evening', label: 'Abend' },
  { value: 'night', label: 'Nacht' },
]

export function moodAt(hour: number): Mood {
  if (hour >= 5 && hour < 10) return 'morning'
  if (hour >= 10 && hour < 17) return 'day'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

import { describe, expect, it } from 'vitest'
import { LAND, STARS } from './land'
import { moodAt } from './moods'

describe('Landschaft', () => {
  it('folgt der Uhrzeit', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => moodAt(hour))
    expect(hours.slice(0, 5)).toEqual(Array(5).fill('night'))
    expect(hours.slice(5, 10)).toEqual(Array(5).fill('morning'))
    expect(hours.slice(10, 17)).toEqual(Array(7).fill('day'))
    expect(hours.slice(17, 22)).toEqual(Array(5).fill('evening'))
    expect(hours.slice(22)).toEqual(['night', 'night'])
  })

  it('besteht aus gültigen Pfaden', () => {
    for (const path of Object.values(LAND)) {
      expect(path).toMatch(/^M/)
      expect(path).not.toMatch(/NaN|undefined|Infinity/)
    }
    expect(STARS.every((star) => star.light > 0 && star.x <= 100 && star.y <= 100)).toBe(true)
  })
})

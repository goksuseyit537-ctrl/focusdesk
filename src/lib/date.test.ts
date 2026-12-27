import { describe, expect, it } from 'vitest'
import { addDays, formatRelativeDay, greeting, isDateKey, toDateKey } from './date'
import { formatRemaining, remainingMs } from '../features/timer/modes'
import { emptyData } from '../state/defaults'

describe('Datum', () => {
  it('rechnet über Monatsende, Schaltjahr und Zeitumstellung', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-10-25', -1)).toBe('2026-10-24')
  })

  it('nutzt den lokalen Tag, nicht UTC', () => {
    expect(toDateKey(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01')
    expect(toDateKey(new Date(2026, 0, 1, 23, 55))).toBe('2026-01-01')
  })

  it('erkennt unmögliche Tage', () => {
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('2026-02-28')).toBe(true)
  })

  it('nennt nahe Tage beim Namen', () => {
    expect(formatRelativeDay('2026-05-13', '2026-05-12')).toBe('Morgen')
    expect(formatRelativeDay('2026-05-11', '2026-05-12')).toBe('Gestern')
  })

  it.each([
    [4, 'Guten Abend'],
    [5, 'Guten Morgen'],
    [11, 'Guten Tag'],
    [18, 'Guten Abend'],
  ])('grüßt um %i Uhr passend', (hour, text) => {
    expect(greeting(hour)).toBe(text)
  })
})

describe('Restzeit', () => {
  it('rundet auf und zeigt nie mehr als die volle oder weniger als keine Zeit', () => {
    expect(formatRemaining(1_500_000)).toBe('25:00')
    expect(formatRemaining(59_001)).toBe('01:00')
    expect(formatRemaining(0)).toBe('00:00')
    const timer = { ...emptyData().timer, status: 'running' as const, endsAt: 2_000_000 }
    expect(remainingMs(timer, 0)).toBe(1_500_000)
    expect(remainingMs(timer, 9_000_000)).toBe(0)
  })
})

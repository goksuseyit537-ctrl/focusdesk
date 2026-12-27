import { describe, expect, it } from 'vitest'
import { readQuickTask } from './quickTask'

// Ein Dienstag.
const today = '2026-05-12'
const read = (text: string) => {
  const { title, priority, due, rounds } = readQuickTask(text, today)
  return { title, priority, due, rounds }
}
const plain = { priority: null, due: null, rounds: null }

describe('Schnelleingabe', () => {
  it('lässt gewöhnliche Aufgaben in Ruhe', () => {
    for (const title of ['Bericht', 'Morgenlauf planen', 'Guten Morgen Tee kaufen', 'Morgen', 'Wochenplan 12', '!hoch']) {
      expect(read(title)).toEqual({ title, ...plain })
    }
  })

  it.each([
    ['Mail an Jana heute', '2026-05-12'],
    ['Mail an Jana morgen', '2026-05-13'],
    ['Mail an Jana bis übermorgen', '2026-05-14'],
    ['Mail an Jana am Freitag', '2026-05-15'],
    ['Mail an Jana Dienstag', '2026-05-19'],
    ['Mail an Jana bis nächsten Montag', '2026-05-18'],
    ['Mail an Jana in 3 Tagen', '2026-05-15'],
    ['Mail an Jana in einer Woche', '2026-05-19'],
    ['Mail an Jana am 3.6.', '2026-06-03'],
    ['Mail an Jana bis 01.02.', '2027-02-01'],
    ['Mail an Jana 24.12.2027', '2027-12-24'],
    ['Mail an Jana am 7. September', '2026-09-07'],
  ])('erkennt in „%s“ die Fälligkeit', (text, due) => {
    expect(read(text)).toEqual({ ...plain, title: 'Mail an Jana', due })
  })

  it('erkennt Priorität, Datum und Runden in beliebiger Reihenfolge', () => {
    const all = { title: 'Angebot schreiben', priority: 'high', due: '2026-05-15', rounds: 2 }
    expect(read('Angebot schreiben bis Freitag !hoch 2 Runden')).toEqual(all)
    expect(read('!1 Angebot schreiben 2 Runden bis Freitag')).toEqual(all)
  })

  it('übernimmt keine unmöglichen Tage', () => {
    expect(read('Zahlen vom 31.2.')).toEqual({ title: 'Zahlen vom 31.2.', ...plain })
  })

  it('nennt die erkannten Wörter', () => {
    expect(readQuickTask('Angebot bis Freitag !hoch', today).found).toEqual(['!hoch', 'bis Freitag'])
  })
})

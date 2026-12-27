import { addDays, fromDateKey, isDateKey } from '../../lib/date'
import { MAX_PLANNED_ROUNDS } from '../../state/defaults'
import type { DateKey, Priority } from '../../state/types'

export interface QuickTask {
  title: string
  priority: Priority | null
  due: DateKey | null
  rounds: number | null
  /** Die erkannten Wörter, so wie sie getippt wurden. */
  found: string[]
}

const PRIORITY: Record<string, Priority> = {
  hoch: 'high',
  mittel: 'medium',
  niedrig: 'low',
  '1': 'high',
  '2': 'medium',
  '3': 'low',
}
const WEEKDAYS = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag']
const MONTHS = [
  'januar',
  'februar',
  'märz',
  'april',
  'mai',
  'juni',
  'juli',
  'august',
  'september',
  'oktober',
  'november',
  'dezember',
]

const PRIORITY_WORD = /(?:^|\s)!(hoch|mittel|niedrig|[123])(?=\s|$)/i
const ROUNDS_AT_END = /(?:^|\s)([1-9]) runden?$/i
const LEAD = String.raw`(?:^|\s)((?:(?:bis|am|für|ab)\s+)?`
const DATES: ReadonlyArray<{ pattern: RegExp; read: (match: RegExpMatchArray, today: DateKey) => DateKey | null }> = [
  { pattern: new RegExp(`${LEAD}heute)$`, 'i'), read: (_, today) => today },
  { pattern: new RegExp(`${LEAD}übermorgen)$`, 'i'), read: (_, today) => addDays(today, 2) },
  { pattern: new RegExp(`${LEAD}morgen)$`, 'i'), read: (_, today) => addDays(today, 1) },
  {
    pattern: /(?:^|\s)(in (\d{1,3}|einem|einer|zwei|drei) (tag|tagen|woche|wochen))$/i,
    read: (match, today) => {
      const words: Record<string, number> = { einem: 1, einer: 1, zwei: 2, drei: 3 }
      const amount = words[match[2]!.toLowerCase()] ?? Number(match[2])
      return addDays(today, match[3]!.toLowerCase().startsWith('woche') ? amount * 7 : amount)
    },
  },
  {
    pattern: new RegExp(`${LEAD}(?:nächste[nr]?\\s+|kommende[nr]?\\s+)?(${WEEKDAYS.join('|')}|sonnabend))$`, 'i'),
    read: (match, today) => {
      const name = match[2]!.toLowerCase()
      const wanted = name === 'sonnabend' ? 6 : WEEKDAYS.indexOf(name)
      const distance = (wanted - fromDateKey(today).getDay() + 7) % 7
      return addDays(today, distance === 0 ? 7 : distance)
    },
  },
  {
    pattern: new RegExp(`${LEAD}(\\d{1,2})\\.\\s?(\\d{1,2})\\.(\\d{4}|\\d{2})?)$`, 'i'),
    read: (match, today) => dayInYear(Number(match[2]), Number(match[3]), match[4], today),
  },
  {
    pattern: new RegExp(`${LEAD}(\\d{1,2})\\.\\s?(${MONTHS.join('|')})(?:\\s(\\d{4}))?)$`, 'i'),
    read: (match, today) =>
      dayInYear(Number(match[2]), MONTHS.indexOf(match[3]!.toLowerCase()) + 1, match[4], today),
  },
]

/** Ohne Jahreszahl ist der nächste Tag mit diesem Datum gemeint. */
function dayInYear(day: number, month: number, year: string | undefined, today: DateKey): DateKey | null {
  const key = (value: number) =>
    `${value}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const thisYear = fromDateKey(today).getFullYear()
  const chosen = year ? key(Number(year.length === 2 ? `20${year}` : year)) : key(thisYear)
  const result = !year && chosen < today ? key(thisYear + 1) : chosen
  return isDateKey(result) ? result : null
}

/**
 * Liest Fälligkeit, Priorität und geplante Runden aus dem getippten Text:
 * "Angebot schreiben bis Freitag !hoch 2 Runden". Datum und Runden zählen nur am Ende,
 * damit "Morgenlauf planen" oder "Guten Morgen Tee kaufen" bleiben, wie sie sind.
 */
export function readQuickTask(text: string, today: DateKey): QuickTask {
  const result: QuickTask = { title: text.trim(), priority: null, due: null, rounds: null, found: [] }

  const take = (match: RegExpMatchArray, words: string): boolean => {
    const rest = result.title.replace(match[0], '').trim()
    // Bleibt kein Titel übrig, war das Wort die Aufgabe selbst.
    if (!rest) return false
    result.title = rest
    result.found.push(words)
    return true
  }

  const readDate = (): boolean => {
    if (result.due) return false
    for (const { pattern, read } of DATES) {
      const match = result.title.match(pattern)
      const due = match && read(match, today)
      if (match && due && take(match, match[1]!)) {
        result.due = due
        return true
      }
    }
    return false
  }

  const readRounds = (): boolean => {
    const match = result.rounds === null ? result.title.match(ROUNDS_AT_END) : null
    if (!match || !take(match, match[0].trim())) return false
    result.rounds = Math.min(MAX_PLANNED_ROUNDS, Number(match[1]))
    return true
  }

  const priority = result.title.match(PRIORITY_WORD)
  if (priority && take(priority, priority[0].trim())) result.priority = PRIORITY[priority[1]!.toLowerCase()] ?? null
  while (readDate() || readRounds()) {
    // Die Reihenfolge am Ende ist frei, deshalb so lange lesen, bis nichts mehr passt.
  }
  return result
}

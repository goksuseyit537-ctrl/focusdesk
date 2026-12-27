import type { Priority } from '../../state/types'

export const PRIORITIES: ReadonlyArray<{ value: Priority; label: string }> = [
  { value: 'high', label: 'Hoch' },
  { value: 'medium', label: 'Mittel' },
  { value: 'low', label: 'Niedrig' },
]

export const priorityLabel = (priority: Priority) =>
  PRIORITIES.find((entry) => entry.value === priority)?.label ?? ''

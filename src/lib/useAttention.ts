import { useEffect, useState, type RefObject } from 'react'

/**
 * Wahr, solange jemand in diesem Bereich arbeitet, mit Fokus oder Zeiger.
 *
 * Ein Klick daneben zählt erst nach dem Loslassen: Klappte der Bereich schon beim Drücken zu, rutschte das
 * angeklickte Ziel unter dem Finger weg und der Klick ginge verloren.
 */
export function useAttention(area: RefObject<HTMLElement | null>): boolean {
  const [active, setActive] = useState(false)

  useEffect(() => {
    let pressed: Node | null = null
    let timeout: ReturnType<typeof setTimeout>
    const isInside = (node: Node | null) => area.current?.contains(node) ?? false

    const onPress = (event: PointerEvent) => {
      pressed = event.target as Node
    }
    const onRelease = () => {
      // Erst nach dem Klick, der auf das Loslassen folgt. Safari gibt Knöpfen beim Klick keinen Fokus.
      const inside = isInside(pressed)
      pressed = null
      clearTimeout(timeout)
      timeout = setTimeout(() => setActive(inside || isInside(document.activeElement)), 60)
    }
    const onFocus = (event: FocusEvent) => {
      if (isInside(event.target as Node)) setActive(true)
      else if (!pressed) setActive(false)
    }

    document.addEventListener('pointerdown', onPress, true)
    document.addEventListener('pointerup', onRelease, true)
    document.addEventListener('pointercancel', onRelease, true)
    document.addEventListener('focusin', onFocus)
    return () => {
      clearTimeout(timeout)
      document.removeEventListener('pointerdown', onPress, true)
      document.removeEventListener('pointerup', onRelease, true)
      document.removeEventListener('pointercancel', onRelease, true)
      document.removeEventListener('focusin', onFocus)
    }
  }, [area])

  return active
}

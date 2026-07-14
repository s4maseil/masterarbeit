import { useCallback, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

const DOUBLE_TAP_WINDOW_MS = 300
const MAX_TAP_DISTANCE_PX = 32

/**
 * Robuste Double-Tap-Erkennung über Pointer Events.
 *
 * - Funktioniert für Touch, Maus und Stift gleichermaßen (pointerdown).
 * - Zwei Taps müssen innerhalb von 300 ms und nah beieinander liegen,
 *   damit Scroll-Gesten nicht fälschlich auslösen.
 * - Taps auf Buttons, Links und Formularelementen werden ignoriert.
 * - Über `enabled` wird die Erkennung auf die Retention-Phase begrenzt;
 *   außerhalb löst ein Double Tap nichts aus und setzt auch keinen Zustand.
 */
export function useDoubleTap(onDoubleTap: () => void, enabled: boolean) {
  const lastTapTime = useRef(0)
  const lastTapPos = useRef<{ x: number; y: number } | null>(null)

  return useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) {
        lastTapTime.current = 0
        lastTapPos.current = null
        return
      }
      const target = event.target as HTMLElement
      if (target.closest('button, a, input, select, textarea, label')) {
        return
      }
      const now = performance.now()
      const pos = { x: event.clientX, y: event.clientY }
      const prevTime = lastTapTime.current
      const prevPos = lastTapPos.current

      const isDouble =
        prevPos !== null &&
        now - prevTime <= DOUBLE_TAP_WINDOW_MS &&
        Math.hypot(pos.x - prevPos.x, pos.y - prevPos.y) <= MAX_TAP_DISTANCE_PX

      if (isDouble) {
        lastTapTime.current = 0
        lastTapPos.current = null
        onDoubleTap()
      } else {
        lastTapTime.current = now
        lastTapPos.current = pos
      }
    },
    [enabled, onDoubleTap],
  )
}

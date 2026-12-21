import { useLayoutEffect, useState } from 'react'

// Keep just the outgoing panel mounted until its CSS exit has finished.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const exitMs = 150
document.documentElement.style.setProperty('--popup-exit', exitMs + 'ms')

export function usePresence<T>(value: T) {
  const [last, retain] = useState(value)
  useLayoutEffect(() => {
    if (value || reduced.matches) {
      retain(value)
      return
    }
    if (!last) return
    const timer = window.setTimeout(() => retain(value), exitMs)
    return () => window.clearTimeout(timer)
  }, [value, last])
  return [value || last, !value && !!last] as const
}

export function usePopupState<T>(initial?: T) {
  const [value, setValue] = useState(initial)
  const [panel, exiting] = usePresence(value)
  return [panel, setValue, exiting] as const
}

// A short highlight starts exactly where the finger or pointer landed.
// The browser still handles scrolling, focus and click dispatch.
const releases = new WeakMap<HTMLElement, number>()
document.addEventListener(
  'pointerdown',
  (event) => {
    if (!event.isPrimary || event.button !== 0 || reduced.matches) return
    const target = event.target
    if (!(target instanceof Element)) return
    const control = target.closest<HTMLElement>('button:enabled, a[href], .upload')
    if (!control) return
    const surface =
      control.parentElement?.classList.contains('card') && control.matches('a')
        ? control.parentElement
        : control
    const bounds = surface.getBoundingClientRect()
    surface.style.setProperty('--tap-x', event.clientX - bounds.left + 'px')
    surface.style.setProperty('--tap-y', event.clientY - bounds.top + 'px')
    // Even a very fast tap should last long enough for a frame to be painted.
    window.clearTimeout(releases.get(surface))
    surface.dataset.pressed = ''
    releases.set(
      surface,
      window.setTimeout(() => {
        delete surface.dataset.pressed
        releases.delete(surface)
      }, 85),
    )
  },
  { passive: true, capture: true },
)

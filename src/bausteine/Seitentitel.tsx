import { useEffect, useRef, type ReactNode } from 'react'

/** Überschrift, die beim Seitenwechsel den Fokus bekommt, damit Tastatur und Vorlesen oben beginnen. */
export function Seitentitel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    ref.current?.focus({ preventScroll: true })
  }, [])
  return <h1 ref={ref} tabIndex={-1} className="text-2xl font-bold wrap-anywhere">{children}</h1>
}

import { useEffect, useState } from 'react'

export const DESIGNS = ['system', 'hell', 'dunkel'] as const
export type Design = (typeof DESIGNS)[number]

// Bewusst localStorage: muss vor dem ersten Zeichnen bereitstehen (siehe index.html)
const SCHLUESSEL = 'design'

function lies(): Design {
  try {
    return DESIGNS.find((d) => d === localStorage.getItem(SCHLUESSEL)) ?? 'system'
  } catch {
    return 'system'
  }
}

export function useDesign() {
  const [design, setDesign] = useState<Design>(lies)
  useEffect(() => {
    try {
      localStorage.setItem(SCHLUESSEL, design)
    } catch {
      // Ohne Speicherzugriff gilt die Wahl nur bis zum Schließen
    }
    const system = matchMedia('(prefers-color-scheme: dark)')
    const wendeAn = () => {
      const dunkel = design === 'dunkel' || (design === 'system' && system.matches)
      document.documentElement.dataset.design = dunkel ? 'dunkel' : 'hell'
    }
    wendeAn()
    system.addEventListener('change', wendeAn)
    return () => system.removeEventListener('change', wendeAn)
  }, [design])
  return [design, setDesign] as const
}

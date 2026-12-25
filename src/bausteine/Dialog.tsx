import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  titel: string
  onSchliessen: () => void
  children: ReactNode
}

/** Dialog am unteren Rand, gut mit dem Daumen erreichbar. Escape und Tippen daneben schließen ihn. */
export function Dialog({ titel, onSchliessen, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titelId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titelId}
      className="mx-auto mt-auto mb-0 w-full max-w-xl rounded-t-3xl bg-karte p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-text backdrop:bg-black/50 sm:mb-auto sm:rounded-3xl"
      onCancel={(e) => {
        e.preventDefault()
        onSchliessen()
      }}
      onClick={(e) => e.target === e.currentTarget && onSchliessen()}
    >
      <h2 id={titelId} className="mb-4 text-xl font-bold wrap-anywhere">{titel}</h2>
      {children}
    </dialog>
  )
}

'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from './button'

const PanelContext = createContext({ close() {} })
/** `close()` for an editor inside a Sheet, e.g. once it has deleted what the panel shows. */
export const usePanel = () => useContext(PanelContext)

const stack = [] // open panels, so Esc closes only the top one

/**
 * Right-hand panel over the page (full screen on phones). Esc, the X or the backdrop closes it, asking first
 * if text was typed and no button pressed since; `wide` for tables. `onClose(touched)`: whether anything was typed or pressed.
 * Fields marked `data-clean` (a search box) don't count as edits.
 */
export function Sheet({ title, onClose, wide = false, children }) {
  const panel = useRef(null)
  const [host, setHost] = useState(null) // portal target, set after mount (no document on the server)
  const dirty = useRef(false)
  const touched = useRef(false)
  const ask = () => (!dirty.current || confirm('Discard unsaved changes?')) && onClose(touched.current)
  const latest = useRef(ask)
  latest.current = ask

  function track(e) {
    if (e.type === 'input' && !e.target.closest('[data-clean]')) dirty.current = touched.current = true
    else if (e.type === 'click' && e.target.closest('button,a')) {
      dirty.current = false
      touched.current = true
    }
  }

  useEffect(() => panel.current?.focus(), [host])

  useEffect(() => {
    setHost(document.querySelector('.dash') || document.body)
    stack.push(latest)
    const onKey = (e) => e.key === 'Escape' && stack.at(-1) === latest && latest.current()
    document.addEventListener('keydown', onKey)
    return () => {
      stack.splice(stack.indexOf(latest), 1)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  if (!host) return null
  return createPortal(
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onClick={ask}>
      <aside
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-full flex-col border-l border-border bg-background outline-none ${wide ? 'max-w-4xl' : 'max-w-xl'}`}
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <Button variant="ghost" size="icon" onClick={ask} aria-label="Close">
            <X aria-hidden />
          </Button>
        </header>
        <PanelContext.Provider value={{ close: () => onClose(true) }}>
          <div className="flex-1 space-y-4 overflow-y-auto p-5" onInput={track} onClick={track}>
            {children}
          </div>
        </PanelContext.Provider>
      </aside>
    </div>,
    host
  )
}

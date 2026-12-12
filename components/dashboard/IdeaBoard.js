'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ideaTags } from '@/config/ideas'
import { fieldClass } from './ui'

const UNDO_MS = 5000

/** Jot a short idea for the site, tap it to edit, tick it when done, delete it (with Undo). */
export default function IdeaBoard({ ideas }) {
  const router = useRouter()
  const [list, setList] = useState(ideas)
  const [draft, setDraft] = useState({ text: '', tag: '' })
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [undo, setUndo] = useState(null)
  const pending = useRef(null)

  useEffect(() => setList(ideas), [ideas])

  async function save(body) {
    const res = await fetch('/api/ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    setError(res.ok ? '' : (await res.json().catch(() => ({}))).error || 'Save failed')
    router.refresh()
    return res.ok
  }

  /** Change one idea on screen at once, then save. */
  const update = (idea, patch) => {
    setList((l) => l.map((i) => (i.id === idea.id ? { ...i, ...patch } : i)))
    save({ id: idea.id, ...patch })
  }

  /** Hide now; really delete after a few seconds unless Undo is pressed (or straight away on leaving). */
  function flush() {
    if (!pending.current) return
    clearTimeout(pending.current.timer)
    save({ id: pending.current.id, delete: true })
    pending.current = null
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only on leaving the page
  useEffect(() => flush, [])

  function remove(idea) {
    flush()
    setList((l) => l.filter((i) => i.id !== idea.id))
    setUndo(idea)
    const timer = setTimeout(() => {
      flush()
      setUndo(null)
    }, UNDO_MS)
    pending.current = { id: idea.id, timer }
  }

  function restore() {
    clearTimeout(pending.current?.timer)
    pending.current = null
    setList(ideas)
    setUndo(null)
  }

  async function add(e) {
    e.preventDefault()
    setBusy(true)
    if (await save(draft)) setDraft({ ...draft, text: '' })
    setBusy(false)
  }

  function finishEdit(idea, text) {
    setEditing(null)
    if (text.trim() && text.trim() !== idea.text) update(idea, { text: text.trim() })
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} placeholder="New idea…" maxLength={500} className={`${fieldClass} min-w-0 flex-1`} />
        <select value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value })} className={fieldClass} aria-label="Tag">
          <option value="">No tag</option>
          {ideaTags.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <Button type="submit" disabled={busy || !draft.text.trim()}>
          {busy ? 'Adding…' : 'Add'}
        </Button>
      </form>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {undo ? (
        <p className="text-sm text-muted-foreground">
          Deleted “{undo.text.slice(0, 60)}”.{' '}
          <button type="button" onClick={restore} className="text-foreground underline">
            Undo
          </button>
        </p>
      ) : null}
      {list.length ? (
        <ul className="divide-y divide-border">
          {list.map((idea) => (
            <li key={idea.id} className="flex items-center gap-3 py-2.5">
              <input type="checkbox" checked={idea.done} onChange={(e) => update(idea, { done: e.target.checked })} aria-label="Done" />
              {editing === idea.id ? (
                <input
                  autoFocus
                  defaultValue={idea.text}
                  maxLength={500}
                  aria-label="Edit idea"
                  className={`${fieldClass} min-w-0 flex-1`}
                  onBlur={(e) => finishEdit(idea, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') e.target.value = idea.text
                    if (e.key === 'Enter' || e.key === 'Escape') e.target.blur()
                  }}
                />
              ) : (
                <button type="button" onClick={() => setEditing(idea.id)} className={`min-w-0 flex-1 text-left ${idea.done ? 'text-muted-foreground line-through' : ''}`}>
                  {idea.text}
                </button>
              )}
              <select value={idea.tag} onChange={(e) => update(idea, { tag: e.target.value })} aria-label="Tag" className="bg-transparent text-xs text-muted-foreground">
                <option value="">—</option>
                {ideaTags.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <Button size="icon" variant="ghost" onClick={() => remove(idea)} aria-label="Delete idea">
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No ideas yet. Jot the first one above.</p>
      )}
    </div>
  )
}

'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ideaTags } from '@/config/ideas'
import { fieldClass } from './ui'

/** Jot a short idea for the site, tick it when done, delete when it's no longer useful. */
export default function IdeaBoard({ ideas }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')

  async function save(body) {
    const res = await fetch('/api/ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    setError(res.ok ? '' : (await res.json().catch(() => ({}))).error || 'Save failed')
    router.refresh()
    return res.ok
  }

  async function add(e) {
    e.preventDefault()
    if (await save({ text, tag })) setText('')
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New idea…" maxLength={500} className={`${fieldClass} min-w-0 flex-1`} />
        <select value={tag} onChange={(e) => setTag(e.target.value)} className={fieldClass} aria-label="Tag">
          <option value="">No tag</option>
          {ideaTags.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <Button type="submit" disabled={!text.trim()}>
          Add
        </Button>
      </form>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {ideas.length ? (
        <ul className="divide-y divide-border">
          {ideas.map((idea) => (
            <li key={idea.id} className="flex items-center gap-3 py-2.5">
              <input type="checkbox" checked={idea.done} onChange={(e) => save({ id: idea.id, done: e.target.checked })} aria-label="Done" />
              <span className={`min-w-0 flex-1 ${idea.done ? 'text-muted-foreground line-through' : ''}`}>{idea.text}</span>
              {idea.tag ? <Badge variant="muted">{idea.tag}</Badge> : null}
              <Button size="icon" variant="ghost" onClick={() => save({ id: idea.id, delete: true })} aria-label="Delete idea">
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

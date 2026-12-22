'use client'

import { useState } from 'react'
import Link from 'next/link'
import { quoteCard } from '@/config/quote-card'
import { clampQuoteInput, quoteLinesOverflowMessage, quoteMetrics } from '@/libs/quote-text'
import { useQuotePreview } from '@/components/site/useQuotePreview'
import TagPicker from '@/components/site/TagPicker'
import ThemeSelect from '@/components/site/ThemeSelect'
import SocialPost from '@/components/site/SocialPost'
import EmailQuoteList from '@/components/dashboard/EmailQuoteList'
import { toast } from '@/components/dashboard/toast'
import { usePanel } from '@/components/ui/sheet'
import SharedOn from '@/components/dashboard/SharedOn'
import CancelSchedule from '@/components/dashboard/CancelSchedule'

const inputClass =
  'w-full border border-line bg-ink px-4 py-3 text-paper outline-none focus:border-paper/40'
const { maxChars, maxLines } = quoteCard.quote

function formFromQuote(quote) {
  return {
    text: quote.text || '',
    author: quote.author || '',
    tags: quote.tags || [],
    theme: quote.theme || '',
    relatedBooks: (quote.related?.books || []).join(', '),
    relatedPosts: (quote.related?.posts || []).join(', '),
  }
}

/**
 * Edit one quote: text, author, tags, theme, pinned books/posts, regenerate, delete, then its social
 * posts and emails. Used in the Quotes list panel and the calendar panel; key it by slug.
 */
export default function QuoteEditor({ quote, tagOptions = [], themeOptions = [], initialRetry = [], posted, networks, scheduleId, onSaved, onDeleted }) {
  const [current, setCurrent] = useState(quote)
  const [form, setForm] = useState(() => formFromQuote(quote))
  const [busy, setBusy] = useState(false)
  const panel = usePanel()
  const { preview, previewing, error, setError } = useQuotePreview(form.text, form.author, form.tags)
  const chars = quoteMetrics(form.text).chars
  const lines = preview?.lines
  const overLines = lines != null && lines > maxLines

  function parseSlugs(raw) {
    return String(raw || '')
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }

  async function save(regenerate) {
    if (overLines) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/quotes/${quote.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: form.text,
          author: form.author,
          tags: form.tags,
          theme: form.theme,
          related: {
            books: parseSlugs(form.relatedBooks),
            posts: parseSlugs(form.relatedPosts),
          },
          regenerate,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setCurrent(data)
      setForm(formFromQuote(data))
      onSaved?.(data)
      toast(regenerate ? 'Saved & regenerated' : 'Saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!confirm(`Delete #${quote.n}? This cannot be undone.`)) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/quotes/${quote.slug}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      if (onDeleted) onDeleted(quote.slug)
      else panel.close()
      toast('Quote deleted')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {current.status === 'draft' || current.status === 'scheduled' ? (
        <p className="text-xs text-quiet">
          {current.status === 'scheduled' ? 'Scheduled — not on site yet' : 'Draft — not on site yet'}
        </p>
      ) : (
        <Link href={`/quotes/${current.slug}`} className="nav-link">
          View on site
        </Link>
      )}

      <SharedOn results={posted} networks={networks} />
      {scheduleId ? <CancelSchedule id={scheduleId} /> : null}

      {current.src ? (
        <img
          src={current.src}
          alt={`Quote #${current.n}`}
          className="mx-auto max-h-48 w-auto border border-line"
        />
      ) : null}

      <label className="block">
        <span className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-quiet">
          <span>Quote</span>
          <span className={`normal-case tracking-normal${overLines ? ' text-red-400' : ''}`}>
            {chars}/{maxChars} · {lines ?? 0}/{maxLines}
          </span>
        </span>
        <textarea
          rows={4}
          maxLength={maxChars}
          value={form.text}
          onChange={(e) => setForm({ ...form, text: clampQuoteInput(e.target.value) })}
          className={`${inputClass} resize-none`}
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-quiet">
          Author
        </span>
        <input
          value={form.author}
          onChange={(e) => setForm({ ...form, author: e.target.value })}
          placeholder="Optional"
          className={inputClass}
        />
      </label>

      <TagPicker
        options={tagOptions}
        value={form.tags}
        onChange={(tags) => setForm({ ...form, tags })}
      />

      <ThemeSelect value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} options={themeOptions} />

      <label className="block">
        <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-quiet">
          Pin books (slugs)
        </span>
        <input
          value={form.relatedBooks}
          onChange={(e) => setForm({ ...form, relatedBooks: e.target.value })}
          placeholder="atomic-habits, cant-hurt-me"
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-quiet">
          Pin posts (slugs)
        </span>
        <input
          value={form.relatedPosts}
          onChange={(e) => setForm({ ...form, relatedPosts: e.target.value })}
          placeholder="discipline-for-men"
          className={inputClass}
        />
      </label>

      {overLines ? (
        <p className="text-sm text-red-400">{quoteLinesOverflowMessage(lines)}</p>
      ) : null}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || overLines || previewing}
          onClick={() => save(false)}
          className="btn disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          disabled={busy || !form.text.trim() || overLines || previewing}
          onClick={() => save(true)}
          className="btn btn-outline disabled:opacity-50"
        >
          Save & regenerate
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={remove}
          className="btn btn-danger disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      <SocialPost slug={quote.slug} initialRetry={initialRetry} />
      <EmailQuoteList slug={quote.slug} />
    </>
  )
}

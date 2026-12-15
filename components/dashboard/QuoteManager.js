'use client'

import { useEffect, useMemo, useState } from 'react'
import { filterQuotes, quoteStatuses } from '@/config/dashboard'
import { Badge } from '@/components/ui/badge'
import { Sheet } from '@/components/ui/sheet'
import QuoteEditor from '@/components/dashboard/QuoteEditor'
import { cardNumber } from '@/libs/thought'

/** One filter row: "All" plus `[value, label]` options. */
function Chips({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-3">
      {[['', 'All'], ...options].map(([v, label]) => (
        <button key={v || 'all'} type="button" onClick={() => onChange(v)} className={value === v ? 'tag-active' : 'tag'}>
          {label}
        </button>
      ))}
    </div>
  )
}

export default function QuoteManager({
  quotes: initial,
  tagOptions = [],
  initialSlug = null,
  initialRetry = [],
  initialTag = '',
  themeOptions = [],
}) {
  const [items, setItems] = useState(initial)
  const [q, setQ] = useState('')
  const [tag, setTag] = useState(initialTag)
  const [status, setStatus] = useState('')
  const [slug, setSlug] = useState(initialSlug)
  const filtered = useMemo(() => filterQuotes(items, { q, tag, status }), [items, q, tag, status])
  const current = items.find((x) => x.slug === slug)

  /** Deep-link once per slug — do not reset the open form when `items` updates after save. */
  useEffect(() => {
    if (!initialSlug) return
    const quote = items.find((x) => x.slug === initialSlug)
    if (!quote) return
    setSlug(initialSlug)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: ignore `items` churn
  }, [initialSlug])

  const pick = (quote) => setSlug(slug === quote.slug ? null : quote.slug)
  const close = () => setSlug(null)

  return (
    <div className="space-y-6">
      {!items.length ? (
        <p className="text-sm text-quiet">No cards yet. Create one under New quote.</p>
      ) : null}
      <div>
        <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-quiet">Search</span>
        <div className="flex gap-3">
          <div className="flex min-w-0 flex-1 items-center border border-line bg-ink focus-within:border-paper/40">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Text, author, or #"
              data-clean
              className="min-w-0 flex-1 bg-transparent px-4 py-3 text-paper outline-none"
            />
            <span className="shrink-0 px-4 text-sm text-quiet">
              {filtered.length} of {items.length}
            </span>
          </div>
        </div>
      </div>

      <Chips value={tag} onChange={setTag} options={tagOptions.map((t) => [t, t])} />
      <Chips value={status} onChange={setStatus} options={quoteStatuses} />

      {!filtered.length ? (
        <p className="text-sm text-quiet">No quotes match.</p>
      ) : (
        <ul className="max-h-[min(70vh,48rem)] divide-y divide-line overflow-y-auto rounded-lg border border-line">
          {filtered.map((quote) => {
            const open = slug === quote.slug && current
            return (
              <li key={quote.slug}>
                <button
                  type="button"
                  onClick={() => pick(quote)}
                  aria-haspopup="dialog"
                  className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-paper/5 ${
                    open ? 'bg-paper/5' : ''
                  }`}
                >
                  {quote.src ? (
                    <img src={quote.src} alt="" loading="lazy" className="size-12 shrink-0 rounded object-cover" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <span className="text-paper">{cardNumber(quote)}</span>
                    {quote.status === 'draft' || quote.status === 'scheduled' ? (
                      <Badge variant={quote.status === 'draft' ? 'muted' : 'default'} className="ml-2">
                        {quote.status}
                      </Badge>
                    ) : null}
                    {!quote.text ? <span className="ml-2 text-xs text-quiet">no text</span> : null}
                    <p className="truncate text-sm text-body/85">{quote.text?.split('\n')[0] || '—'}</p>
                  </div>
                  <span className="shrink-0 text-xs text-quiet">{quote.author || '—'}</span>
                </button>

              </li>
            )
          })}
        </ul>
      )}

      {!slug ? <p className="text-sm text-quiet">Select a quote to edit.</p> : null}

      {current ? (
        <Sheet title={`Edit #${current.n}`} onClose={close}>
          <QuoteEditor
            key={slug}
            quote={current}
            tagOptions={tagOptions}
            themeOptions={themeOptions}
            initialRetry={slug === initialSlug ? initialRetry : []}
            onSaved={(data) => setItems((prev) => prev.map((x) => (x.slug === data.slug ? data : x)))}
            onDeleted={(gone) => (setItems((prev) => prev.filter((x) => x.slug !== gone)), close())}
          />
        </Sheet>
      ) : null}
    </div>
  )
}

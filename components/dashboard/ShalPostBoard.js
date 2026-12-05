'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DashPanel } from '@/components/dashboard/ui'
import { adminDays } from '@/libs/dashboard-ops'
import { adapt, SEP } from '@/libs/shal-social/adapt'
import { FIELDS, NETWORKS } from '@/libs/shal-social/networks'

const NETS = Object.keys(NETWORKS)
const CONNECT_URL = { linkedin: '/api/social/linkedin/callback', x: '/api/social/x/callback?for=shal', facebook: '/api/social/facebook/callback' }
const CONNECT_NOTE = {
  connected: 'Connected.',
  denied: 'Sign-in was cancelled.',
  signin: 'Sign in to the dashboard first, then try again.',
  config: 'Connect is not set up yet: the app ID and secret are missing on the server.',
  state: 'That sign-in expired. Try again.',
}
const field = 'w-full rounded-md border border-border bg-background px-3 py-2 text-sm'

async function api(body) {
  const res = await fetch(
    '/api/shal-social',
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) }
      : { credentials: 'same-origin', cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

/** Any image → a JPEG of at most 1600px, small enough to send in one request. */
function toJpeg(file, max = 1600) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => reject(new Error('Could not read that image'))
    img.src = URL.createObjectURL(file)
  })
}

const outcome = (results) =>
  Object.entries(results || {})
    .map(([net, r]) => `${NETWORKS[net]}: ${r.ok ? 'posted' : r.error}`)
    .join(' · ')

export default function ShalPostBoard() {
  const [data, setData] = useState(null)
  const [text, setText] = useState('')
  const [over, setOver] = useState({})
  const [off, setOff] = useState({})
  const [image, setImage] = useState('')
  const [linkInPost, setLinkInPost] = useState(false)
  const [draftId, setDraftId] = useState('')
  const [later, setLater] = useState(false)
  const [date, setDate] = useState('')
  const [keys, setKeys] = useState({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => api().then(setData).catch((e) => setError(e.message)), [])
  useEffect(() => {
    load()
    // Back from a network's sign-in page: say how it went, then tidy the address bar.
    const q = new URLSearchParams(window.location.search)
    const [net, status] = (q.get('connect') || '').split(':')
    if (NETWORKS[net]) {
      const note = CONNECT_NOTE[status] || `Could not connect: ${q.get('why') || 'unknown error'}`
      status === 'connected' ? setMessage(`${NETWORKS[net]}: ${note}`) : setError(`${NETWORKS[net]}: ${note}`)
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [load])

  // Next 14 days whose 14:00 UTC run is still ahead, like the BeBetterYou schedule calendar.
  const slots = useMemo(() => adminDays(14).filter(({ key }) => new Date(`${key}T14:00:00Z`) > new Date()), [])
  const taken = new Set((data?.posts || []).filter((p) => p.status === 'pending').map((p) => String(p.runAt).slice(0, 10)))

  const drafts = (data?.posts || []).filter((p) => p.status === 'draft')
  const history = (data?.posts || []).filter((p) => p.status !== 'draft')

  const adapted = useMemo(() => adapt(text, { linkInPost }), [text, linkInPost])
  const reset = () => {
    setText('')
    setOver({})
    setImage('')
    setDraftId('')
  }
  const view = (net) => ({ ...adapted[net], ...over[net] })
  const connected = (net) => Boolean(data?.accounts?.[net]?.connected)
  const chosen = NETS.filter((net) => connected(net) && !off[net])

  async function run(label, body, done) {
    setBusy(label)
    setError('')
    setMessage('')
    try {
      const res = await api(body)
      done?.(res)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  const edit = (net, key, value) => setOver((o) => ({ ...o, [net]: { ...o[net], [key]: value } }))

  const submit = () =>
    run(
      'post',
      { action: 'post', draftId, text, image, posts: Object.fromEntries(chosen.map((n) => [n, view(n)])), runAt: later ? `${date}T14:00:00Z` : null },
      ({ post }) => {
        setMessage(later ? `Scheduled for ${date}, 14:00 UTC.` : outcome(post?.results))
        reset()
      }
    )

  const saveDraft = () =>
    run('draft', { action: 'draft', id: draftId, text, image, linkInPost }, ({ post }) => {
      setDraftId(post.id)
      setMessage('Draft saved. Find it under Drafts below.')
    })

  const openDraft = (id) =>
    run(`open-${id}`, { action: 'get-draft', id }, ({ draft }) => {
      setText(draft.text)
      setImage(draft.image)
      setLinkInPost(draft.linkInPost)
      setOver({})
      setDraftId(draft.id)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })

  const save = (net) =>
    run(
      `save-${net}`,
      { action: 'connect', network: net, values: Object.fromEntries(FIELDS[net].map(([k]) => [k, keys[`${net}.${k}`] || ''])) },
      () => {
        setKeys((k) => Object.fromEntries(Object.entries(k).filter(([key]) => !key.startsWith(`${net}.`))))
        setMessage(`${NETWORKS[net]} saved.`)
      }
    )

  return (
    <>
      {error ? <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-red-300">{error}</p> : null}
      {message ? <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">{message}</p> : null}

      <DashPanel title="Write a post" description="Write once. Each network gets its own version below, which you can edit before posting.">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setOver({})
          }}
          rows={6}
          placeholder="What do you want to say? Links and #hashtags are placed for each network automatically."
          className={field}
        />
        <p className="mt-1 text-xs text-muted-foreground">Editing this text rebuilds the versions below, so write it first.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="btn cursor-pointer">
            {image ? 'Change image' : 'Add image'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && toJpeg(e.target.files[0]).then(setImage).catch((err) => setError(err.message))}
            />
          </label>
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="h-14 w-14 rounded-md object-cover" />
              <button type="button" className="btn" onClick={() => setImage('')}>
                Remove
              </button>
            </>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          {NETS.map((net) => (
            <label key={net} className={`flex items-center gap-2 ${connected(net) ? '' : 'text-muted-foreground'}`}>
              <input type="checkbox" disabled={!connected(net)} checked={chosen.includes(net)} onChange={() => setOff((o) => ({ ...o, [net]: !o[net] }))} />
              {NETWORKS[net]}
              {connected(net) ? '' : ' (connect below)'}
            </label>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={linkInPost}
            onChange={(e) => {
              setLinkInPost(e.target.checked)
              setOver({})
            }}
          />
          Keep the link in the post
          <span className="text-xs text-muted-foreground">(more clicks, but fewer people see it. Off puts it in a comment or reply)</span>
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn" disabled={Boolean(busy) || !text.trim()} onClick={saveDraft}>
            {busy === 'draft' ? 'Saving…' : draftId ? 'Update draft' : 'Save as draft'}
          </button>
          {draftId ? (
            <button type="button" className="btn" onClick={reset}>
              Start a new post
            </button>
          ) : null}
        </div>
      </DashPanel>

      {text.trim() && chosen.length ? (
        <DashPanel title="How it will look" description="Edit any version. Links go in a first comment (LinkedIn, Facebook) or a last reply (X) so the post itself is shown to more people.">
          <div className="grid gap-4 lg:grid-cols-3">
            {chosen.map((net) => {
              const v = view(net)
              const parts = v.text.split(SEP)
              return (
                <div key={net} className="space-y-2">
                  <p className="text-sm font-medium">{NETWORKS[net]}</p>
                  <textarea value={v.text} onChange={(e) => edit(net, 'text', e.target.value)} rows={net === 'x' ? 10 : 12} className={field} />
                  {net === 'x' ? (
                    <p className="text-xs text-muted-foreground">
                      Posts, separated by a --- line:{' '}
                      {parts.map((p, i) => (
                        <span key={i} className={p.trim().length > 280 ? 'text-red-300' : ''}>
                          {i ? ' · ' : ''}
                          {p.trim().length}/280
                        </span>
                      ))}
                    </p>
                  ) : (
                    <>
                      <p className={`text-xs ${net === 'linkedin' && v.text.length > 3000 ? 'text-red-300' : 'text-muted-foreground'}`}>{v.text.length} characters</p>
                      <input
                        value={v.comment || ''}
                        onChange={(e) => edit(net, 'comment', e.target.value)}
                        placeholder="First comment (link)"
                        className={field}
                      />
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" checked={!later} onChange={() => setLater(false)} /> Post now
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={later} onChange={() => { setLater(true); setDate((d) => d || slots[0]?.key || '') }} /> Schedule
            </label>
            {later ? (
              <div className="flex w-full flex-wrap gap-2">
                {slots.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDate(key)}
                    className={`rounded-md border px-2 py-1 text-xs ${date === key ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:border-primary/50'}`}
                  >
                    {label}
                    {taken.has(key) ? ' ·1' : ''}
                  </button>
                ))}
              </div>
            ) : null}
            <button type="button" className="btn" disabled={Boolean(busy) || (later && !date)} onClick={submit}>
              {busy === 'post' ? 'Posting…' : later ? 'Schedule' : `Post to ${chosen.map((n) => NETWORKS[n]).join(', ')}`}
            </button>
          </div>
          {later ? <p className="mt-2 text-xs text-muted-foreground">Scheduled posts go out in the daily run at 14:00 UTC (9–10 AM US East, 8 PM Bangladesh).</p> : null}
        </DashPanel>
      ) : null}

      {drafts.length ? (
        <DashPanel title="Drafts" description="Saved to finish later. Open one to edit, schedule or post it.">
          <ul className="space-y-2 text-sm">
            {drafts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <span className="min-w-0 truncate">{p.text}{p.hasImage ? ' · image' : ''}</span>
                <span className="flex shrink-0 gap-2">
                  <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => openDraft(p.id)}>
                    Open
                  </button>
                  <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run(`del-${p.id}`, { action: 'delete-draft', id: p.id }, () => draftId === p.id && setDraftId(''))}>
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </DashPanel>
      ) : null}

      <DashPanel title="Posted and scheduled" description="Last 20, newest first. Links open the post on each network. History older than 90 days is removed automatically.">
        {history.length ? (
          <ul className="space-y-3 text-sm">
            {history.map((p) => (
              <li key={p.id} className="rounded-md border border-border p-3">
                <p className="text-foreground">{p.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.status === 'pending' ? `Scheduled ${new Date(p.runAt).toISOString().slice(0, 10)} 14:00 UTC` : `${p.status} ${new Date(p.updatedAt || p.createdAt).toISOString().slice(0, 10)}`} · {p.networks.map((n) => NETWORKS[n]).join(', ')}
                </p>
                {Object.entries(p.results).map(([net, r]) => (
                  <p key={net} className={`text-xs ${r.ok ? 'text-muted-foreground' : 'text-red-300'}`}>
                    {NETWORKS[net]}:{' '}
                    {r.ok ? (
                      <>
                        {r.url ? (
                          <a href={r.url} target="_blank" rel="noreferrer" className="underline">
                            posted
                          </a>
                        ) : (
                          'posted'
                        )}
                        {r.warn ? ` (comment failed: ${r.warn})` : ''}
                      </>
                    ) : (
                      r.error
                    )}
                  </p>
                ))}
                <div className="mt-2 flex gap-2">
                  {p.status === 'failed' ? (
                    <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run(`retry-${p.id}`, { action: 'retry', id: p.id })}>
                      Retry failed
                    </button>
                  ) : null}
                  {p.status === 'pending' ? (
                    <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run(`cancel-${p.id}`, { action: 'cancel', id: p.id })}>
                      Cancel
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing posted yet.</p>
        )}
      </DashPanel>

      <DashPanel title="Connect your accounts" description="Sign in as the right account on each network. Your own, kept apart from BeBetterYou's. LinkedIn sign-ins last about 60 days.">
        <div className="space-y-5">
          {NETS.map((net) => {
            const acct = data?.accounts?.[net]
            const days = acct?.expiresAt ? Math.ceil((new Date(acct.expiresAt) - Date.now()) / 864e5) : null
            return (
              <div key={net} className="space-y-2">
                <p className="text-sm font-medium">
                  {NETWORKS[net]}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    {acct?.connected
                      ? acct.shared
                        ? "connected (using BeBetterYou's X account)"
                        : `connected${acct.label ? ` as ${acct.label}` : ''}${days !== null ? (days > 0 ? ` · ${days} days left` : ' · expired') : ''}`
                      : acct?.pages?.length
                        ? 'choose a Page'
                        : 'not connected'}
                  </span>
                </p>
                {acct?.lastError ? <p className="text-xs text-red-300">Last error: {acct.lastError}</p> : null}
                {acct?.connected && !acct.shared && (days !== null && days <= 7 ? true : Boolean(acct.lastError)) ? (
                  <p className="text-xs text-amber-300">
                    {days !== null && days <= 7 ? `This sign-in ${days > 0 ? `ends in ${days} day${days === 1 ? '' : 's'}` : 'has expired'}.` : 'The last post failed.'} Press Reconnect, log in again, and it is fixed.
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  <a className="btn" href={CONNECT_URL[net]}>
                    {acct?.connected && !acct.shared ? 'Reconnect' : `Connect ${NETWORKS[net]}`}
                  </a>
                  {acct?.pages?.length > 1 ? (
                    <select
                      className={`${field} sm:w-64`}
                      value=""
                      disabled={Boolean(busy)}
                      onChange={(e) => e.target.value && run('page', { action: 'pick-page', pageId: e.target.value }, (res) => setData((d) => ({ ...d, accounts: res.accounts })))}
                    >
                      <option value="">{acct.connected ? `Page: ${acct.label} (change)` : 'Choose your Page…'}</option>
                      {acct.pages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </div>
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer">Advanced: paste keys instead</summary>
                  <div className="mt-2 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {FIELDS[net].map(([key, label]) => (
                        <input
                          key={key}
                          type="password"
                          autoComplete="off"
                          placeholder={label}
                          value={keys[`${net}.${key}`] || ''}
                          onChange={(e) => setKeys((k) => ({ ...k, [`${net}.${key}`]: e.target.value }))}
                          className={field}
                        />
                      ))}
                    </div>
                    <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => save(net)}>
                      {busy === `save-${net}` ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </details>
              </div>
            )
          })}
        </div>
      </DashPanel>
    </>
  )
}

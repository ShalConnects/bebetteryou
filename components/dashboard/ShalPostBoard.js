'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DashError, DashPanel } from '@/components/dashboard/ui'
import { toast } from '@/components/dashboard/toast'
import PostCalendar from '@/components/dashboard/shal/PostCalendar'
import { adapt, SEP, xLength } from '@/libs/shal-social/adapt'
import { FIELDS, NETWORKS, postWhen, runAtFor } from '@/libs/shal-social/networks'

const NETS = Object.keys(NETWORKS)
const CONNECT_URL = { linkedin: '/api/social/linkedin/callback', x: '/api/social/x/callback?for=shal', facebook: '/api/social/facebook/callback' }
const CONNECT_NOTE = {
  connected: 'Connected.',
  denied: 'Sign-in was cancelled.',
  signin: 'Sign in to the dashboard first, then try again.',
  config: 'Connect is not set up yet: the app ID and secret are missing on the server.',
  state: 'That sign-in expired. Try again.',
}
const field = 'w-full'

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
  const [error, setError] = useState('')

  const load = useCallback(() => api().then(setData).catch((e) => setError(e.message)), [])
  useEffect(() => {
    load()
    // Back from a network's sign-in page: say how it went, then tidy the address bar.
    const q = new URLSearchParams(window.location.search)
    const [net, status] = (q.get('connect') || '').split(':')
    if (NETWORKS[net]) {
      const note = CONNECT_NOTE[status] || `Could not connect: ${q.get('why') || 'unknown error'}`
      status === 'connected' ? toast(`${NETWORKS[net]}: ${note}`) : setError(`${NETWORKS[net]}: ${note}`)
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [load])

  // From the Content calendar: `?date=` starts a post for that day, `?edit=` opens a scheduled one.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('date')) pickDay(q.get('date'))
    else if (q.get('edit')) openDraft(q.get('edit'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


  const drafts = (data?.posts || []).filter((p) => p.status === 'draft')
  const history = (data?.posts || []).filter((p) => p.status !== 'draft')

  const adapted = useMemo(() => adapt(text, { linkInPost }), [text, linkInPost])
  const reset = () => {
    setText('')
    setOver({})
    setOff({})
    setImage('')
    setDraftId('')
    setLater(false)
    setDate('')
  }
  const view = (net) => ({ ...adapted[net], ...over[net] })
  const connected = (net) => Boolean(data?.accounts?.[net]?.connected)
  const chosen = NETS.filter((net) => connected(net) && !off[net])

  async function run(label, body, done) {
    setBusy(label)
    setError('')
    toast('')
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
      { action: 'post', draftId, text, image, posts: Object.fromEntries(chosen.map((n) => [n, view(n)])), runAt: later ? runAtFor(date) : null },
      ({ post }) => {
        toast(later ? `Scheduled for ${date}, 14:00 UTC.` : outcome(post?.results))
        reset()
      }
    )

  const saveDraft = () =>
    run('draft', { action: 'draft', id: draftId, text, image, linkInPost }, ({ post }) => {
      setDraftId(post.id)
      toast('Draft saved. Find it under Drafts below.')
    })

  const openDraft = (id) =>
    run(`open-${id}`, { action: 'get-draft', id }, ({ draft }) => {
      setText(draft.text)
      setImage(draft.image)
      setLinkInPost(draft.linkInPost)
      // A scheduled post comes back with its own per-network versions, networks and day.
      setOver(draft.posts)
      if (Object.keys(draft.posts).length) setOff(Object.fromEntries(NETS.map((n) => [n, !draft.posts[n]])))
      setLater(Boolean(draft.runAt))
      if (draft.runAt) setDate(String(draft.runAt).slice(0, 10))
      setDraftId(draft.id)
      toTop()
    })

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.getElementById('post-text')?.focus({ preventScroll: true })
  }
  const pickDay = (key) => {
    setLater(true)
    setDate(key)
    toTop()
  }

  const save = (net) =>
    run(
      `save-${net}`,
      { action: 'connect', network: net, values: Object.fromEntries(FIELDS[net].map(([k]) => [k, keys[`${net}.${k}`] || ''])) },
      () => {
        setKeys((k) => Object.fromEntries(Object.entries(k).filter(([key]) => !key.startsWith(`${net}.`))))
        toast(`${NETWORKS[net]} saved.`)
      }
    )

  return (
    <>
      <DashError>{error}</DashError>

      <DashPanel title="Write a post" description="Write once. Each network gets its own version below, which you can edit before posting.">
        <textarea
          id="post-text"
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
          <label className="btn btn-outline cursor-pointer">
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
              <button type="button" className="btn btn-outline" onClick={() => setImage('')}>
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
          <button type="button" className="btn btn-outline" disabled={Boolean(busy) || !text.trim()} onClick={saveDraft}>
            {busy === 'draft' ? 'Saving…' : draftId ? 'Update draft' : 'Save as draft'}
          </button>
          {draftId ? (
            <button type="button" className="btn btn-outline" onClick={reset}>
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
                    <ol className="space-y-2">
                      {parts.map((p, i) => (
                        <li key={i} className="rounded-md border border-border p-2 text-xs">
                          <p className={`mb-1 ${xLength(p.trim()) > 280 ? 'text-red-300' : 'text-muted-foreground'}`}>
                            {i + 1}/{parts.length} · {xLength(p.trim())}/280
                          </p>
                          <p className="whitespace-pre-wrap">{p.trim()}</p>
                        </li>
                      ))}
                      <li className="text-xs text-muted-foreground">Edit above; a --- line starts the next post in the thread.</li>
                    </ol>
                  ) : (
                    <>
                      <p className={`text-xs ${net === 'linkedin' && v.text.length > 3000 ? 'text-red-300' : 'text-muted-foreground'}`}>{v.text.length} characters</p>
                      <span className="block text-xs text-muted-foreground">First comment</span>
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
              <input type="radio" checked={later} onChange={() => setLater(true)} /> Schedule
            </label>
            {later ? (
              <span className="text-muted-foreground">{date ? postWhen({ status: 'pending', runAt: `${date}T14:00:00Z` }) : 'Pick a day in the calendar below'}</span>
            ) : null}
            <button type="button" className="btn" disabled={Boolean(busy) || (later && !date)} onClick={submit}>
              {busy === 'post' ? 'Posting…' : later ? (draftId ? 'Save changes' : 'Schedule') : `Post to ${chosen.map((n) => NETWORKS[n]).join(', ')}`}
            </button>
          </div>
          {later ? <p className="mt-2 text-xs text-muted-foreground">Scheduled posts go out in the daily run at 14:00 UTC (9–10 AM US East, 8 PM Bangladesh).</p> : null}
        </DashPanel>
      ) : null}

      <DashPanel title="Next 14 days" description="Click a day to write a post for it, or a scheduled post to edit or move it.">
        <PostCalendar posts={history} selected={later ? date : ''} onDay={pickDay} onPost={openDraft} />
      </DashPanel>

      {drafts.length ? (
        <DashPanel title="Drafts" description="Saved to finish later. Open one to edit, schedule or post it.">
          <ul className="space-y-2 text-sm">
            {drafts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <span className="min-w-0 truncate">{p.text}{p.hasImage ? ' · image' : ''}</span>
                <span className="flex shrink-0 gap-2">
                  <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => openDraft(p.id)}>
                    Open
                  </button>
                  <button type="button" className="btn btn-danger" disabled={Boolean(busy)} onClick={() => run(`del-${p.id}`, { action: 'delete-draft', id: p.id }, () => draftId === p.id && setDraftId(''))}>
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
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span className={p.status === 'failed' ? 'text-red-300' : ''}>{postWhen(p)}</span>
                  {p.networks.map((net) => {
                    const r = p.results[net]
                    const label = `${r ? (r.ok ? '✓' : '✕') : '·'} ${NETWORKS[net]}`
                    return r?.url ? (
                      <a key={net} href={r.url} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                        {label}
                      </a>
                    ) : (
                      <span key={net}>{label}</span>
                    )
                  })}
                </p>
                {Object.entries(p.results)
                  .filter(([, r]) => !r.ok || r.warn)
                  .map(([net, r]) => (
                    <p key={net} className="text-xs text-red-300">
                      {NETWORKS[net]}: {r.ok ? `link comment failed: ${r.warn}` : r.error}
                    </p>
                  ))}
                <div className="mt-2 flex gap-2">
                  {p.status === 'failed' ? (
                    <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run(`retry-${p.id}`, { action: 'retry', id: p.id })}>
                      Retry failed
                    </button>
                  ) : null}
                  {p.status === 'failed' ? (
                    <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => run(`mark-${p.id}`, { action: 'mark-posted', id: p.id, url: window.prompt('Posted it by hand? Paste its link (optional).') || '' })}>
                      Mark as posted
                    </button>
                  ) : null}
                  {p.status === 'pending' ? (
                    <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => openDraft(p.id)}>
                      Edit
                    </button>
                  ) : null}
                  {p.status === 'pending' || p.status === 'failed' ? (
                    <button type="button" className="btn btn-danger" disabled={Boolean(busy)} onClick={() => run(`cancel-${p.id}`, { action: 'cancel', id: p.id })}>
                      {p.status === 'failed' ? 'Remove' : 'Cancel'}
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
                  <a className="btn btn-outline" href={CONNECT_URL[net]}>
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
                    <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() => save(net)}>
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

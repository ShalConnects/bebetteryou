'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DashPanel } from '@/components/dashboard/ui'
import { adapt, SEP } from '@/libs/shal-social/adapt'
import { FIELDS, NETWORKS } from '@/libs/shal-social/networks'

const NETS = Object.keys(NETWORKS)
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
  const [later, setLater] = useState(false)
  const [date, setDate] = useState('')
  const [keys, setKeys] = useState({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => api().then(setData).catch((e) => setError(e.message)), [])
  useEffect(() => {
    load()
  }, [load])

  const adapted = useMemo(() => adapt(text), [text])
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
      { action: 'post', text, image, posts: Object.fromEntries(chosen.map((n) => [n, view(n)])), runAt: later ? `${date}T14:00:00Z` : null },
      ({ post }) => {
        setMessage(later ? `Scheduled for ${date}, 14:00 UTC.` : outcome(post?.results))
        setText('')
        setOver({})
        setImage('')
      }
    )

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
              <input type="radio" checked={later} onChange={() => setLater(true)} /> Schedule
            </label>
            {later ? (
              <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border bg-background px-2 py-1" />
            ) : null}
            <button type="button" className="btn" disabled={Boolean(busy) || (later && !date)} onClick={submit}>
              {busy === 'post' ? 'Posting…' : later ? 'Schedule' : `Post to ${chosen.map((n) => NETWORKS[n]).join(', ')}`}
            </button>
          </div>
          {later ? <p className="mt-2 text-xs text-muted-foreground">Scheduled posts go out in the daily run at 14:00 UTC (9–10 AM US East, 8 PM Bangladesh).</p> : null}
        </DashPanel>
      ) : null}

      <DashPanel title="Recent posts" description="Last 20, newest first.">
        {data?.posts?.length ? (
          <ul className="space-y-3 text-sm">
            {data.posts.map((p) => (
              <li key={p.id} className="rounded-md border border-border p-3">
                <p className="text-foreground">{p.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.status === 'pending' ? `Scheduled ${new Date(p.runAt).toISOString().slice(0, 10)} 14:00 UTC` : p.status} · {p.networks.map((n) => NETWORKS[n]).join(', ')}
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

      <DashPanel title="Connect your accounts" description="Your own accounts, kept apart from BeBetterYou's. Paste a value only to set or replace it. LinkedIn tokens last about 60 days.">
        <div className="space-y-5">
          {NETS.map((net) => {
            const acct = data?.accounts?.[net]
            return (
              <div key={net} className="space-y-2">
                <p className="text-sm font-medium">
                  {NETWORKS[net]} <span className="text-xs font-normal text-muted-foreground">{acct?.connected ? (acct.shared ? "connected (using BeBetterYou's X account)" : 'connected') : 'not connected'}</span>
                </p>
                {acct?.lastError ? <p className="text-xs text-red-300">Last error: {acct.lastError}</p> : null}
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
            )
          })}
        </div>
      </DashPanel>
    </>
  )
}

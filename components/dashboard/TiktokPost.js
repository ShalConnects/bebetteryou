'use client'

import { useState } from 'react'
import SocialFix from './SocialFix'

const api = (body) =>
  fetch('/api/social/post', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tiktok: true, ...body }) }).then(
    async (r) => {
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Failed')
      return data
    },
  )

const privacyLabel = { PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me' }
const field = 'mt-1 w-full border border-line bg-ink px-3 py-2 text-sm text-paper'

/** Post one card's video to TikTok, with the choices TikTok asks every posting screen to show (nothing pre-picked). */
export default function TiktokPost() {
  const [screen, setScreen] = useState(null)
  const [form, setForm] = useState({ comment: false, duet: false, stitch: false, ownBrand: false })
  const [note, setNote] = useState('')
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const card = screen?.cards.find((c) => c.slug === form.slug)

  async function open() {
    setNote('Loading…')
    try {
      const { tiktok } = await api({ action: 'screen' })
      setScreen(tiktok)
      set({ slug: tiktok.cards[0]?.slug, caption: tiktok.cards[0]?.text || '' })
      setNote('')
    } catch (e) {
      setNote(e.message)
    }
  }

  async function post() {
    setNote('Posting… (making the video takes about a minute)')
    try {
      const { results } = await api({ action: 'post', slug: form.slug, caption: form.caption, options: form })
      setNote(results[0]?.ok ? 'Sent. TikTok may take a few minutes to process it before it shows on your profile.' : results[0]?.error || 'Failed')
    } catch (e) {
      setNote(e.message)
    }
  }

  if (!screen)
    return (
      <p className="mt-4 text-sm">
        <button type="button" onClick={open} className="text-paper underline-offset-2 hover:underline">
          Post a video to TikTok
        </button>
        {note ? <span className="ml-2 text-quiet">{note}</span> : null}
      </p>
    )

  const { creator } = screen
  const toggle = (key, label, off) => (
    <label className={`flex items-center gap-2 text-sm ${off ? 'opacity-40' : ''}`}>
      <input type="checkbox" disabled={off} checked={!off && form[key]} onChange={(e) => set({ [key]: e.target.checked })} /> {label}
    </label>
  )

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <p className="text-sm text-quiet">
        Posting to <span className="text-paper">{creator.creator_nickname || creator.creator_username}</span>
      </p>
      <label className="block text-sm">
        Card
        <select
          className={field}
          value={form.slug}
          onChange={(e) => set({ slug: e.target.value, caption: screen.cards.find((c) => c.slug === e.target.value)?.text })}
        >
          {screen.cards.map((c) => (
            <option key={c.slug} value={c.slug}>
              #{c.n} — {c.text.slice(0, 60)}
            </option>
          ))}
        </select>
      </label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {card ? <img src={card.src} alt="" className="w-32" /> : null}
      <label className="block text-sm">
        Caption
        <textarea className={field} rows={3} value={form.caption} onChange={(e) => set({ caption: e.target.value })} />
      </label>
      <label className="block text-sm">
        Who can see this video
        <select className={field} value={form.privacy || ''} onChange={(e) => set({ privacy: e.target.value })}>
          <option value="" disabled>
            Choose…
          </option>
          {creator.privacy_level_options.map((p) => (
            <option key={p} value={p}>
              {privacyLabel[p] || p}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-5">
        {toggle('comment', 'Allow comments', creator.comment_disabled)}
        {toggle('duet', 'Allow Duet', creator.duet_disabled)}
        {toggle('stitch', 'Allow Stitch', creator.stitch_disabled)}
      </div>
      {toggle('ownBrand', 'This promotes my own business (labelled "Promotional content")')}
      <p className="text-xs text-quiet">
        By posting, you agree to TikTok&apos;s{' '}
        <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer" className="underline">
          Music Usage Confirmation
        </a>
        .
      </p>
      <button
        type="button"
        disabled={!form.privacy || !form.slug}
        onClick={post}
        className="border border-paper/40 px-3 py-1.5 text-sm text-paper hover:bg-paper/10 disabled:opacity-40"
      >
        Post to TikTok
      </button>
      {note ? <p className="text-sm text-quiet">{note}</p> : null}
      {/^TikTok:|Failed/.test(note) ? <SocialFix network="tiktok" error={note} /> : null}
    </div>
  )
}

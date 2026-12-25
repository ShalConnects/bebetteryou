'use client'

import SocialFix from './SocialFix'
import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import SharedOn from '@/components/dashboard/SharedOn'
import { Button } from '@/components/ui/button'
import { tabItem, tabList } from '@/components/ui/tabs'
import { postNetworks } from '@/config/social'
import {
  failedResults,
  formatScheduleWhen,
  manageQuotesHref,
  networkStates,
  scheduleFailures,
  slotBadges,
  slotStatus,
} from '@/libs/dashboard-ops'
import { toast } from '@/components/dashboard/toast'

const networkLabels = Object.fromEntries(postNetworks.map((n) => [n.id, n.label]))
const tabs = [
  ['fix', 'Needs fixing'],
  ['history', 'History'],
]
const legend = [
  ['Card posted', { id: 'instagram', ok: true }],
  ['Ray video instead', { id: 'instagram', ok: true, ray: true }],
  ['In queue', { id: 'x', queued: true }],
  ['Failed', { id: 'pinterest', ok: false }],
]
const empty = {
  fix: 'Nothing failed recently.',
  history: 'No posts yet.',
}

/** Queue & history: past posts and failures, filtered by tab (what is still scheduled is on the calendar). Chips show each network's outcome for that post. */
export default function ScheduleBoard({ initial = [], postsBySlug: initialPosts = {}, covers = {} }) {
  const [rows, setRows] = useState(initial)
  const [postsBySlug, setPostsBySlug] = useState(initialPosts)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  /** The server-rendered calendar beside this board re-reads after every change. */
  const router = useRouter()

  async function onRetry(row) {
    const open = failedResults(row, postsBySlug)
    if (!open.length) return
    const nets = open.filter((f) => !f.ray).map((f) => f.id)
    setBusyId(row.id)
    setError('')
    try {
      const nextResults = [
        ...(nets.length ? (await post({ slug: row.slug, networks: nets })).results || [] : []),
        ...(open.some((f) => f.ray) ? (await post({ ray: true, repost: true, slug: row.slug })).ray.results.map((r) => ({ ...r, ray: true })) : []),
      ]
      const merged = mergeResults(row.results, nextResults)
      const nextPosts = {
        ...(postsBySlug[row.slug] || {}),
        ...Object.fromEntries(
          nextResults.filter((r) => r.ok && !r.ray).map((r) => [r.id, { ok: true, error: '', manual: false }]),
        ),
      }
      const stillOpen = failedResults(
        { ...row, results: merged },
        {
          ...postsBySlug,
          [row.slug]: nextPosts,
        },
      )
      setPostsBySlug((prev) => ({ ...prev, [row.slug]: nextPosts }))
      setRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                results: merged,
                error: stillOpen.map((x) => `${x.id}: ${x.error || 'Failed'}`).join('; '),
              }
            : r,
        ),
      )
      toast(
        stillOpen.length ? `Retry: ${stillOpen.map((x) => x.id).join(', ')} still failing` : 'Retry posted',
      )
      router.refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  const now = Date.now()
  const lists = {
    fix: scheduleFailures(rows, { postsBySlug }),
    history: rows
      .filter((r) => r.status !== 'pending')
      .sort((x, y) => Date.parse(y.runAt) - Date.parse(x.runAt)),
  }
  const [tab, setTab] = useState(lists.fix.length ? 'fix' : 'history')
  const [shown, setShown] = useState(10)
  const list = lists[tab]

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className={tabList} role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={tabItem(tab === id)}
            >
              {label} ({lists[id].length})
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {legend.map(([label, result]) => (
          <span key={label} className="flex items-center gap-1.5">
            <SharedOn results={[result]} />
            {label}
          </span>
        ))}
      </div>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      {list.length ? (
        <ul className="divide-y divide-border">
          {list.slice(0, tab === 'history' ? shown : undefined).map((row) => {
            const nets = networkStates(row, postsBySlug)
            const failed = nets.filter((n) => n.state === 'failed')
            const [variant, label] = slotBadges[slotStatus(row, now, postsBySlug)] || ['muted', row.status]
            const href = manageQuotesHref({
              quote: row.slug,
              section: 'cards',
              retry: failed.filter((n) => !n.ray).map((n) => n.id),
            })
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 hover:text-foreground max-sm:basis-full">
                  {covers[row.slug] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={covers[row.slug]}
                      alt=""
                      loading="lazy"
                      className="size-10 shrink-0 rounded object-cover"
                    />
                  ) : null}
                  <span className="min-w-0">
                    <span className="block text-foreground">{row.slug}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatScheduleWhen(row.runAt)}
                    </span>
                  </span>
                </Link>
                <SharedOn
                  networks={row.networks}
                  results={nets.filter((n) => n.state !== 'waiting').map((n) => ({ id: n.id, ok: n.state === 'ok', queued: n.state === 'queued', ray: n.ray, url: n.url, error: n.error }))}
                />
                <Badge variant={variant}>{failed.length ? `${failed.length} failed` : label}</Badge>
                {/* Fixed-width action slot keeps status badges in one column. */}
                <span className="flex justify-end sm:w-32">
                  {failed.length ? (
                    <Button size="sm" disabled={busyId === row.id} onClick={() => onRetry(row)}>
                      {busyId === row.id ? 'Retrying…' : failed.every((n) => n.ray) ? 'Post to the rest' : `Retry ${failed.length}`}
                    </Button>
                  ) : null}
                </span>
                {tab === 'fix'
                  ? failed.map((n) => (
                      <div key={n.id} className="basis-full">
                        <span className="text-xs text-muted-foreground">
                          {networkLabels[n.id] || n.id}: {n.error || 'Failed'}
                        </span>
                        <SocialFix network={n.id} error={n.error || 'Failed'} />
                      </div>
                    ))
                  : null}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty[tab]}</p>
      )}

      {tab === 'history' && list.length > shown ? (
        <Button variant="ghost" size="sm" onClick={() => setShown((n) => n + 10)}>
          Show more
        </Button>
      ) : null}
    </div>
  )
}

async function post(body) {
  const res = await fetch('/api/social/post', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Retry failed')
  return data
}

function mergeResults(prev = [], next = []) {
  const map = Object.fromEntries((prev || []).map((r) => [r.id, r]))
  for (const r of next || []) map[r.id] = { ...map[r.id], ...r }
  return Object.values(map)
}

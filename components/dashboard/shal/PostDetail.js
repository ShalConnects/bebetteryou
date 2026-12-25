'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DashError } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import { usePanel } from '@/components/ui/sheet'
import SharedOn, { asResults } from '@/components/dashboard/SharedOn'
import { toast } from '@/components/dashboard/toast'
import { postApi } from '@/components/dashboard/shal/post-api'
import { copy } from '@/components/dashboard/FableBoard'
import { ACCOUNTS, outcome, postWhen, YOUTUBE_POST_URL } from '@/libs/shal-social/networks'

/** One personal post in the side panel: its start, where it went, and what can still be done with it. */
export default function PostDetail({ post }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { close } = usePanel()
  const results = asResults(post.results)
  const failed = post.status === 'failed'
  const onYoutube = Boolean(post.results.youtube)
  const pending = post.status === 'pending'

  async function run(action, message, extra) {
    setBusy(true)
    setError('')
    try {
      const res = await postApi({ action, id: post.id, ...extra })
      toast(message || outcome(res.post?.results))
      close()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  function markPosted() {
    const url = prompt('Posted it by hand? Paste its link (optional).')
    if (url !== null) run('mark-posted', 'Marked as posted', { url })
  }

  return (
    <div className="space-y-4">
      <DashError>{error}</DashError>
      <p className="text-muted-foreground">{postWhen(post)}</p>
      <p className="whitespace-pre-wrap text-foreground">
        {post.fullText}
      </p>
      <SharedOn results={results} networks={post.networks} />
      {results
        .filter((r) => !r.ok || r.warn)
        .map((r) => (
          <p key={r.id} className="text-xs text-red-300">
            {ACCOUNTS[r.id]}: {r.ok ? `link comment failed: ${r.warn}` : r.error}
          </p>
        ))}
      <div className="flex flex-wrap items-center gap-2">
        <span>YouTube, by hand</span>
        <Button variant="outline" size="sm" onClick={() => copy(post.fullText, 'Post')}>
          Copy
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={YOUTUBE_POST_URL} target="_blank" rel="noreferrer">
            Open YouTube
          </a>
        </Button>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => run('mark-youtube', onYoutube ? 'YouTube tick removed' : 'Marked as shared on YouTube', { ok: !onYoutube })}>
          {onYoutube ? 'Undo the tick' : 'Shared there'}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {pending ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/shal/post?edit=${post.id}`}>Edit post</Link>
          </Button>
        ) : null}
        {failed ? (
          <>
            <Button size="sm" disabled={busy} onClick={() => run('retry')}>
              {busy ? 'Working…' : 'Retry failed'}
            </Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={markPosted}>
              Mark as posted
            </Button>
          </>
        ) : null}
        {pending || failed ? (
          <Button
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={() => confirm(pending ? 'Cancel this scheduled post?' : 'Remove this failed post?') && run('cancel', pending ? 'Post cancelled' : 'Post removed')}
          >
            {pending ? 'Cancel post' : 'Remove'}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

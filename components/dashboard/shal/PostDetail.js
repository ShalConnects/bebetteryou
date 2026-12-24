import Link from 'next/link'
import { Button } from '@/components/ui/button'
import SharedOn from '@/components/dashboard/SharedOn'
import { NETWORKS, postWhen } from '@/libs/shal-social/networks'

/** One personal post in the side panel: its start, where it went, and the way to the Post page to change it. */
export default function PostDetail({ post }) {
  const results = Object.entries(post.results).map(([id, r]) => ({ id, ...r }))
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{postWhen(post)}</p>
      <p className="whitespace-pre-wrap text-foreground">
        {post.text}
        {post.text.length === 140 ? '…' : ''}
      </p>
      <SharedOn results={results} networks={post.networks} />
      {results
        .filter((r) => !r.ok)
        .map((r) => (
          <p key={r.id} className="text-xs text-red-300">
            {NETWORKS[r.id]}: {r.error}
          </p>
        ))}
      <Button asChild variant="outline" size="sm">
        <Link href={post.status === 'pending' ? `/dashboard/shal/post?edit=${post.id}` : '/dashboard/shal/post'}>{post.status === 'pending' ? 'Edit post' : 'Open Post page'}</Link>
      </Button>
    </div>
  )
}

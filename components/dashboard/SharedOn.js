import SocialIcon from '@/components/site/SocialIcon'
import { postNetworks } from '@/config/social'
import { cn } from '@/libs/cn'

const labels = Object.fromEntries(postNetworks.map((n) => [n.id, n.label]))
const chip = 'inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs'

/** A card's saved posts `{ network: { ok, url } }` as the `results` list below. */
export const asResults = (posts = {}) => Object.entries(posts).map(([id, post]) => ({ id, ...post }))

/**
 * Where a post went: one icon chip per network. Green and clickable once posted, red if it failed (error on hover),
 * grey while it still waits. `networks` adds the ones not tried yet; `results` is [{ id, ok, url?, error? }].
 */
export default function SharedOn({ results = [], networks = [] }) {
  const byId = Object.fromEntries(results.map((r) => [r.id, r]))
  const ids = [...new Set([...networks, ...results.map((r) => r.id)])]
  return ids.length ? (
    <div className="flex flex-wrap items-center gap-2">
      {ids.map((id) => {
        const r = byId[id]
        const body = (
          <>
            <SocialIcon id={id} className="size-3.5" />
            {labels[id] || id}
          </>
        )
        return r?.ok && r.url ? (
          <a key={id} href={r.url} target="_blank" rel="noreferrer" className={cn(chip, 'text-primary hover:underline')}>
            {body}
          </a>
        ) : (
          <span
            key={id}
            title={r ? r.error || 'Posted' : 'Not posted yet'}
            className={cn(chip, r ? (r.ok ? 'text-primary' : 'text-red-400') : 'text-muted-foreground opacity-60')}
          >
            {body}
          </span>
        )
      })}
    </div>
  ) : null
}

import SocialIcon from '@/components/site/SocialIcon'
import { postNetworks } from '@/config/social'
import { cn } from '@/libs/cn'
import { isScheduled } from '@/libs/fables/plan'

const labels = Object.fromEntries(postNetworks.map((n) => [n.id, n.label]))
const chip = 'inline-flex items-center rounded-full border border-border p-1'

/** A card's saved posts `{ network: { ok, url } }` as the `results` list below. */
export const asResults = (posts = {}) => Object.entries(posts).map(([id, post]) => ({ id, ...post }))

/**
 * Where a post went: one icon chip per network. Icon only (name on hover). Green and clickable once posted, red if it failed (error on hover),
 * grey while it still waits or is scheduled for later (`at`, date on hover). `networks` adds the ones not tried yet; `results` is [{ id, ok, url?, error? }].
 */
export default function SharedOn({ results = [], networks = [] }) {
  const byId = Object.fromEntries(results.map((r) => [r.id, r]))
  const ids = [...new Set([...networks, ...results.map((r) => r.id)])]
  return ids.length ? (
    <div className="flex flex-wrap items-center gap-1.5">
      {ids.map((id) => {
        const r = byId[id]
        const name = labels[id] || id
        const body = <SocialIcon id={id} className="size-3" />
        const later = r && isScheduled(r)
        return r?.ok && r.url ? (
          <a
            key={id}
            href={r.url}
            target="_blank"
            rel="noreferrer"
            title={name}
            aria-label={name}
            className={cn(chip, 'text-primary hover:bg-primary/10')}
          >
            {body}
          </a>
        ) : (
          <span
            key={id}
            title={`${name}: ${later ? `Scheduled${r.at ? ` for ${new Date(r.at).toLocaleString()}` : ' (time not saved)'}` : r ? r.error || 'Posted' : 'Not posted yet'}`}
            aria-label={name}
            className={cn(chip, r && !later ? (r.ok ? 'text-primary' : 'text-red-400') : 'text-muted-foreground opacity-60')}
          >
            {body}
          </span>
        )
      })}
    </div>
  ) : null
}

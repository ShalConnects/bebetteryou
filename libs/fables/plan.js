/**
 * Fables plan: pure functions over data/fables.json (no '@/' imports, so scripts can use it too).
 * Long fables are already scheduled in YouTube Studio; this only works out status, copy text and Short slots.
 */

/** Fable Shorts go out Tue/Thu/Sun at 23:00 UTC (6 pm US Eastern), never before their long video is live. */
const SHORT_DAYS = [0, 2, 4]
const SHORT_HOUR_UTC = 23
const SHORT_GAP_MS = 12 * 3_600_000

export const isLive = (iso, now = new Date()) => new Date(iso) <= now

/** Each Short gets the first free slot after its parent fable is live. */
export function shortSlots(data) {
  const parentAt = Object.fromEntries(data.fables.map((f) => [f.n, new Date(f.liveAt).getTime()]))
  const taken = new Set()
  return [...data.shorts]
    .sort((a, b) => parentAt[a.parent] - parentAt[b.parent] || a.n - b.n)
    .map((s) => {
      const d = new Date(Math.max(parentAt[s.parent] + SHORT_GAP_MS, Date.parse(data.shortsFrom)))
      d.setUTCHours(SHORT_HOUR_UTC, 0, 0, 0)
      while (!SHORT_DAYS.includes(d.getUTCDay()) || taken.has(d.getTime()) || d.getTime() < parentAt[s.parent] + SHORT_GAP_MS) {
        d.setUTCDate(d.getUTCDate() + 1)
      }
      taken.add(d.getTime())
      return { ...s, publishAt: d.toISOString() }
    })
}

/** Full description for a fable: its text, chapters, links to the other fables already live, then the site. */
export function fableDescription(fable, data, links = {}, now = new Date()) {
  const more = data.fables
    .filter((f) => f.n !== fable.n && links[f.n] && isLive(f.liveAt, now))
    .map((f) => `${f.emoji} Fable #${f.n} – ${f.name}: ${links[f.n]}`)
  return [
    fable.body,
    `Chapters:\n${fable.chapters.join('\n')}`,
    more.length ? `More BeBetterYou fables:\n${more.join('\n')}` : '',
    `👉 Daily motivation and quote merch: ${data.site}\n🔔 Subscribe for the next BeBetterYou fable.`,
    fable.hashtags,
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Description for a fable Short: hook line and a link to the full story. */
export const shortDescription = (short, fable, link, site) =>
  `${short.title}\n\n▶ Full story: ${fable.name} — ${link}\n\n👉 ${site}\n#shorts #motivation #aesopsfables`

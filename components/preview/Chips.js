import { previewCopy as c } from '@/config/preview'

export { default } from '@/components/site/Chips'

/** "All" + one chip per mood whose tag is in `tags`, each linking via `hrefFor(tag)`. */
export function moodLinks(moods, tags, active, hrefFor) {
  const have = new Set(tags)
  return [
    { key: 'all', label: c.all, href: hrefFor(), active: !active },
    ...moods
      .filter((m) => have.has(m.tag))
      .map((m) => ({
        key: m.tag,
        label: m.label,
        href: hrefFor(m.tag),
        active: active === m.tag,
      })),
  ]
}

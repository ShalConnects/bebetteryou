/** Milestones: pure rules (no '@/' imports, so tests and scripts can use them). */

/** Where a number stands on its ladder: the steps passed, the next one, and how far along the way to it (0-100). */
export function progress(value, ladder) {
  const v = Number(value) || 0
  const reached = ladder.filter((step) => v >= step)
  const next = ladder.find((step) => v < step) ?? null
  const from = reached.at(-1) ?? 0
  return { reached, next, pct: next ? Math.floor(((v - from) / (next - from)) * 100) : 100 }
}

export const stepKey = (id, step) => `${id}:${step}`

/** Steps passed that are not saved yet, as [{ id, step }]. `values` is { id: number | null }; null (source unavailable) never counts. */
export function newlyReached(metrics, values, saved) {
  return metrics.flatMap(({ id, ladder }) =>
    values[id] == null ? [] : progress(values[id], ladder).reached.filter((s) => !saved[stepKey(id, s)]).map((step) => ({ id, step }))
  )
}

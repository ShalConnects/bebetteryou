/** Big live numbers with a small label under each (About, Ray). Empty values are skipped. */
export default function StatRow({ stats, children }) {
  return (
    <div className="mt-12 flex flex-wrap items-center gap-x-12 gap-y-6">
      {children}
      <dl className="flex flex-wrap gap-x-12 gap-y-6">
        {stats
          .filter(([n]) => n)
          .map(([n, label]) => (
            <div key={label}>
              <dt className="font-display text-3xl text-paper">{n}</dt>
              <dd className="text-sm text-quiet">{label}</dd>
            </div>
          ))}
      </dl>
    </div>
  )
}

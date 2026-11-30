import { socialFix } from '@/config/social-fixes'

/** "How to fix" box under a social error: likely cause and steps, matched without AI. */
export default function SocialFix({ network, error }) {
  const fix = socialFix(network, error)
  if (!fix) return null
  return (
    <div className="mt-2 border-l-2 border-amber-400/60 pl-3 text-sm">
      <p className="text-paper">How to fix: {fix.cause}</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-quiet">
        {fix.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </div>
  )
}

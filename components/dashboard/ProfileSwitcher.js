'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/libs/cn'
import { isShalPath } from '@/config/dashboard'

const COOKIE = 'dash_profile'
const PROFILES = [
  { id: 'bebetteryou', href: '/dashboard', short: 'BBY', name: 'BeBetterYou' },
  { id: 'shalconnects', href: '/dashboard/shal', short: 'SC', name: 'ShalConnects' },
]

function setProfile(id) {
  try {
    document.cookie = `${COOKIE}=${id};path=/;max-age=31536000;samesite=lax`
  } catch {
    /* ignore */
  }
}

/** BeBetterYou ↔ ShalConnects profile switch. Same admin login; separate mail stacks. */
export default function ProfileSwitcher() {
  const path = usePathname()
  const shal = isShalPath(path)

  return (
    <div
      className="flex gap-1 rounded-lg border border-border bg-muted/40 p-1"
      role="group"
      aria-label="Dashboard profile"
    >
      {PROFILES.map(({ id, href, short, name }) => (
        <Link
          key={id}
          href={href}
          title={name}
          aria-label={name}
          onClick={() => setProfile(id)}
          className={cn(
            'flex-1 rounded-md px-2.5 py-1 text-center text-xs font-medium transition-colors',
            (id === 'shalconnects') === shal ? 'bg-background text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <span className="md:hidden">{short}</span>
          <span className="hidden md:inline">{name}</span>
        </Link>
      ))}
    </div>
  )
}

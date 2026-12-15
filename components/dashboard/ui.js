import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { tabItem, tabList } from '@/components/ui/tabs'
import { cn } from '@/libs/cn'
import LinkPending from './LinkPending'

/** Every admin page: optional title and intro, actions and tabs, then its body. A page with none of them has no header. */
export function DashPage({ title, description, actions, tabs, active, children }) {
  return (
    <div className="space-y-6">
      {title || description || actions ? (
        <header className="flex flex-wrap items-end justify-between gap-4 md:flex-nowrap">
          <div className="min-w-0 md:flex-1">
            {title ? <h1 className="font-display text-2xl tracking-wide text-foreground md:text-3xl">{title}</h1> : null}
            {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap justify-end gap-2 md:max-w-[60%]">{actions}</div> : null}
        </header>
      ) : null}
      {tabs ? <PageTabs tabs={tabs} active={active} /> : null}
      {children}
    </div>
  )
}

/** Link tabs — the server renders only the active tab, so each tab loads only its own data. */
export function PageTabs({ tabs, active }) {
  return (
    <nav aria-label="Sections" className="-mx-1 overflow-x-auto">
      <div className={tabList}>
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={t.id === active ? 'page' : undefined}
            className={tabItem(t.id === active)}
          >
            {t.label}
            <LinkPending />
          </Link>
        ))}
      </div>
    </nav>
  )
}

export function DashPanel({ title, description, action, children, className, contentClassName }) {
  return (
    <Card className={className}>
      {title || description ? (
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div>
            {title ? <CardTitle>{title}</CardTitle> : null}
            {description ? <CardDescription>{description}</CardDescription> : null}
          </div>
          {action}
        </CardHeader>
      ) : null}
      <CardContent className={cn('space-y-4', contentClassName)}>{children}</CardContent>
    </Card>
  )
}

/** An error the person has to act on. Passing confirmations go to toast() instead. */
export const DashError = ({ children }) =>
  children ? <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-red-300">{children}</p> : null

export function Stat({ label, value, hint }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </Card>
  )
}

/** Text input / select style used by dashboard forms. */
export const fieldClass = 'border border-line bg-ink px-3 py-2 text-sm text-paper outline-none focus:border-paper/40'

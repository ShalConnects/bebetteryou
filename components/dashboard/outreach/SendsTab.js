import { DashPanel } from '@/components/dashboard/ui'
import { EmailTable } from '@/components/dashboard/outreach/parts'

export default function SendsTab({ message, status }) {
  return (
        <>
          <DashPanel
            title={`Failed / removed (${status?.recentRemoved?.length || 0})`}
            description="Invalid imports, send failures, and auto-stops. Do not re-import bounced or complained addresses."
          >
            <EmailTable
              empty="No removed rows yet."
              rows={(status?.recentRemoved || []).map((r) => ({
                email: r.email,
                meta: `${r.reason}${r.day ? ` · ${r.day}` : ''}`,
              }))}
            />
          </DashPanel>

          <DashPanel
            title={`Bounces & spam (${(status?.bounced || 0) + (status?.complained || 0)})`}
            description="From ShalConnects Resend webhook (/api/webhook/shal-resend). These addresses are auto-unsubscribed."
          >
            <EmailTable
              stacked
              empty="No bounce or complaint events yet. Configure SHALCONNECTS_RESEND_WEBHOOK_SECRET."
              rows={(status?.recentEvents || []).map((r) => ({
                email: r.email || '(missing address)',
                meta: `${r.type}${r.message ? ` · ${r.message}` : ''}${r.createdAt ? ` · ${String(r.createdAt).slice(0, 10)}` : ''}`,
              }))}
            />
          </DashPanel>

          <DashPanel
            title={`Unsubscribed (${status?.unsubscribed || 0})`}
            description="Won’t receive outreach again (Mongo stop list)."
          >
            <EmailTable
              empty="No unsubscribes yet."
              rows={(status?.recentUnsubscribed || []).map((r) => ({
                email: r.email,
                meta: r.reason || 'stopped',
              }))}
            />
          </DashPanel>

          <DashPanel title="Recent sends" description="Mongo send log (walk-once until list finished).">
            <EmailTable
              empty="No sends logged yet."
              rows={(status?.recentSent || []).map((r) => ({ email: r.email, meta: r.day }))}
            />
          </DashPanel>
        </>
  )
}

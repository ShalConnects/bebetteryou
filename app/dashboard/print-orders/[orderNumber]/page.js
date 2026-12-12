import Link from 'next/link'
import { notFound } from 'next/navigation'
import PrintOrderDetail from '@/components/dashboard/PrintOrderDetail'
import { DashPage } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { formatPrintOrderDate, formatStatus, presentPrintOrder } from '@/libs/print-format'
import { findOrder, printOrdersReady } from '@/libs/print-orders'

export const metadata = { title: 'Print order' }

export default async function AdminPrintOrderPage({ params }) {
  await requireAdminPage()
  const { orderNumber } = await params
  const raw = printOrdersReady() ? await findOrder(decodeURIComponent(orderNumber)) : null
  if (!raw) notFound()
  const order = presentPrintOrder(raw)

  return (
    <DashPage
      title={order.orderNumber}
      description={`${formatStatus(order.status)}${order.createdAt ? ` · ${formatPrintOrderDate(order.createdAt)}` : ''}`}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/print-orders">All orders</Link>
        </Button>
      }
    >
      <PrintOrderDetail order={order} />
    </DashPage>
  )
}

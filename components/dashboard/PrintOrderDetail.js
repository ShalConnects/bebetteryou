import Link from 'next/link'
import PrintOrderActions from '@/components/dashboard/PrintOrderActions'

/** One print order: art, item, customer, shipping and Printful actions (order page and Shop side panel). */
export default function PrintOrderDetail({ order }) {
  return (
    <div className="flex items-start gap-6">
      {order.artSrc ? (
        <a href={order.printFileUrl || order.artSrc} target="_blank" rel="noreferrer">
          <img src={order.artSrc} alt="" className="h-32 w-24 object-contain" />
        </a>
      ) : null}
      <div className="space-y-2 text-sm text-quiet">
        <p className="text-paper">{order.itemLabel}</p>
        <p>{order.totalLabel}</p>
        {order.quoteHref ? (
          <p>
            <Link href={order.quoteHref} className="underline">
              {order.quoteSlug}
            </Link>
          </p>
        ) : (
          <p>{order.quoteSlug}</p>
        )}
        <p>{order.customerName}</p>
        {order.customerEmail ? (
          <p>
            <a href={`mailto:${order.customerEmail}`} className="underline">
              {order.customerEmail}
            </a>
          </p>
        ) : null}
        {order.shipTo ? <p>{order.shipTo}</p> : null}
        {order.printfulOrderId ? <p>Printful {order.printfulOrderId}</p> : null}
        {order.failureReason ? <p className="text-red-400">{order.failureReason}</p> : null}
        <div className="pt-2">
          <PrintOrderActions order={order} />
        </div>
      </div>
    </div>
  )
}

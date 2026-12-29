import { ArrowUpRight, Receipt } from 'lucide-react'
import { Link } from 'react-router'
import BookingList from '../../components/BookingList'
import { EventBanner } from '../../components/EventCard'
import StatusBadge from '../../components/StatusBadge'
import { formatRupiah, formatShortDateTime } from '../../lib/format'

function OrderRow({ order }) {
  const events = [...new Set(order.items.map((item) => item.ticket_type.event.title))]
  const summary = order.items.map((item) => item.qty + '× ' + item.ticket_type.name).join(' · ')
  const pending = order.status === 'pending'

  return (
    <Link
      to={'/orders/' + order.order_code}
      className="card card-link group flex flex-col overflow-hidden sm:flex-row sm:items-center"
    >
      <div className="h-32 w-full shrink-0 overflow-hidden sm:relative sm:h-auto sm:w-40 sm:self-stretch lg:w-56">
        <EventBanner
          event={order.items[0].ticket_type.event}
          small
          loading="lazy"
          alt=""
          className="object-[center_24%] transition-transform duration-500 motion-safe:group-hover:scale-105 sm:absolute sm:inset-0"
        />
      </div>
      <div className="min-w-0 flex-1 p-5 sm:p-6">
        <div className="mb-2 flex flex-wrap items-center gap-2.5">
          <StatusBadge status={order.status} />
          <span className="font-mono text-xs text-muted">{order.order_code}</span>
        </div>
        <h2 className="card-title transition-colors group-hover:text-accent">{events.join(', ')}</h2>
        <p className="mt-1 text-sm wrap-anywhere">{summary}</p>
        <p className="mt-3 text-xs text-muted">
          {pending && order.expires_at
            ? 'Batas bayar ' + formatShortDateTime(order.expires_at)
            : 'Dipesan ' + formatShortDateTime(order.created_at)}
        </p>
      </div>
      <div className="mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-rule py-4 sm:m-0 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:px-6">
        <strong className="font-ui text-lg tabular-nums">{formatRupiah(order.total)}</strong>
        <span className="inline-flex items-center gap-1.5 font-ui text-sm font-bold text-accent">
          {pending ? 'Lihat pembayaran' : 'Lihat detail'} <ArrowUpRight className="size-4" />
        </span>
      </div>
    </Link>
  )
}

export default function MyOrders() {
  return (
    <BookingList
      title="Pesanan"
      endpoint="/orders"
      filters={{ pending: 'Menunggu', paid: 'Lunas', expired: 'Kedaluwarsa', failed: 'Gagal', refunded: 'Dikembalikan' }}
      statusOf={(order) => order.status}
      empty={{
        icon: Receipt,
        title: 'Belum ada pesanan',
        description: 'Setelah Anda memesan tiket, rincian dan status pembayaran akan muncul di sini.',
      }}
    >
      {(orders) => (
        <div className="space-y-5">
          {orders.map((order) => <OrderRow key={order.id} order={order} />)}
        </div>
      )}
    </BookingList>
  )
}

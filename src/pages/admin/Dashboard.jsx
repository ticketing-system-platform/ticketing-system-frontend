import { Clock, Receipt, ScanLine, Ticket, Wallet } from 'lucide-react'
import { Link, useOutletContext } from 'react-router'
import Alert from '../../components/Alert'
import { EventBanner } from '../../components/EventCard'
import { concertPhoto } from '../../lib/concerts'
import PageLoader from '../../components/Loading'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { formatRupiah, formatShortDateTime } from '../../lib/format'

// Kartu angka ringkas (KPI)
function StatTile({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center gap-2 font-ui text-sm text-muted [&>svg]:shrink-0 [&>svg]:text-accent">
        <Icon className="size-4" /> {label}
      </div>
      <p className="mt-2 text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

// Bar progres terjual/kuota. Warna berubah saat hampir habis & habis.
function SalesMeter({ sold, quota }) {
  const percent = quota > 0 ? Math.round((sold / quota) * 100) : 0
  const tone =
    percent >= 100
      ? { track: 'bg-subtle', fill: 'bg-warning' }
      : percent >= 80
        ? { track: 'bg-subtle', fill: 'bg-positive' }
        : { track: 'bg-subtle', fill: 'bg-accent' }

  return (
    <div className="flex items-center gap-3">
      <div className={`h-2 flex-1 overflow-hidden rounded-full ${tone.track}`}>
        <div
          className={`h-full rounded-full ${tone.fill}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <span className="w-10 text-right text-xs font-medium text-muted tabular-nums">
        {percent}%
      </span>
    </div>
  )
}

export default function Dashboard() {
  const { stats, error, refresh } = useOutletContext()
  if (!stats && !error) return <PageLoader />
  if (!stats) return <button onClick={refresh} className="btn btn-secondary">Muat ulang dashboard</button>
  const shows = stats.events.filter((event) => event.status === 'published' || event.tickets_sold > 0)

  const checkinRate = stats.tickets_issued
    ? Math.round((stats.tickets_checked_in / stats.tickets_issued) * 100)
    : 0

  return (
    <>
      <PageHeader title="Dashboard" description="Ringkasan penjualan tiket dan kehadiran." />

      {stats.refunds_needed > 0 && (
        <div className="mb-4">
          <Alert type="error">
            {stats.refunds_needed} pembayaran diterima setelah ordernya ditutup dan tiketnya sudah tidak tersedia.
            Kembalikan dananya lewat dashboard Midtrans.{' '}
            <Link to="/admin/orders" className="text-link">Lihat transaksi</Link>
          </Alert>
        </div>
      )}

      {/* Angka utama: total pendapatan */}
      <div className="admin-income">
        <div className="absolute inset-0 -z-20">
          <EventBanner event={{ banner_url: concertPhoto('orchestra') }} alt="" />
        </div>
        <p className="flex items-center gap-2 text-sm text-ivory">
          <Wallet className="size-4" /> Total pendapatan (order lunas)
        </p>
        <p className="mt-2 font-display text-5xl font-semibold tracking-tight wrap-anywhere text-accent tabular-nums sm:text-7xl">
          {formatRupiah(stats.revenue)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile icon={Receipt} label="Order lunas" value={stats.paid_orders} />
        <StatTile icon={Clock} label="Menunggu bayar" value={stats.pending_orders} />
        <StatTile icon={Ticket} label="Tiket terbit" value={stats.tickets_issued} />
        <StatTile
          icon={ScanLine}
          label="Sudah check-in"
          value={stats.tickets_checked_in}
          hint={`${checkinRate}% dari tiket terbit`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        {/* Penjualan per event */}
        <section className="card xl:col-span-3">
          <div className="border-b border-rule px-5 py-4">
            <h2 className="font-semibold text-ink">Penjualan per event</h2>
            <p className="text-xs text-muted">
              Kuota terpakai mencakup tiket lunas dan reservasi yang menunggu pembayaran.
            </p>
          </div>
          <ul className="divide-y divide-rule">
            {!shows.length && <li className="p-5 text-sm text-muted">Belum ada konser tayang.</li>}
            {shows.map((event) => (
              <li key={event.id} className="px-5 py-4">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="wrap-anywhere text-sm font-medium text-ink">{event.title}</p>
                  <p className="shrink-0 text-xs text-muted tabular-nums">
                    {event.tickets_sold} / {event.tickets_quota}
                  </p>
                </div>
                <SalesMeter sold={event.tickets_sold} quota={event.tickets_quota} />
              </li>
            ))}
          </ul>
        </section>

        {/* Order terbaru */}
        <section className="card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-rule px-5 py-4">
            <h2 className="font-semibold text-ink">Order terbaru</h2>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-accent hover:text-ink"
            >
              Lihat semua
            </Link>
          </div>
          {stats.recent_orders.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">Belum ada order.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {stats.recent_orders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{order.user.name}</p>
                    <p className="text-xs text-muted">
                      {formatShortDateTime(order.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {formatRupiah(order.total)}
                    </p>
                    <StatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

import { ArrowLeft, ArrowRight, CircleCheck, CircleX, Clock, SearchX, TimerOff, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import Alert from '../../components/Alert'
import { BookingCover } from '../../components/Booking'
import EmptyState from '../../components/EmptyState'
import PageLoader, { Spinner } from '../../components/Loading'
import StatusBadge from '../../components/StatusBadge'
import api, { getErrorMessage } from '../../lib/api'
import { formatRupiah, formatShortDateTime } from '../../lib/format'
import { payWithSnap } from '../../lib/midtrans'

const views = {
  pending: {
    icon: Clock,
    color: 'bg-warning/10 text-warning',
    title: 'Menunggu Pembayaran',
    text: 'Status di halaman ini akan diperbarui otomatis setelah pembayaran dikonfirmasi.',
  },
  paid: {
    icon: CircleCheck,
    color: 'bg-positive/10 text-positive',
    title: 'Pembayaran Berhasil',
    text: 'Buka Tiket Saya dan tunjukkan kode QR kepada petugas di pintu masuk.',
  },
  expired: {
    icon: TimerOff,
    color: 'bg-subtle text-muted',
    title: 'Order Kedaluwarsa',
    text: 'Batas waktu pembayaran sudah lewat. Silakan pilih kembali tiket Anda.',
  },
  failed: {
    icon: CircleX,
    color: 'bg-negative/10 text-negative',
    title: 'Pembayaran Gagal',
    text: 'Pembayaran dibatalkan atau ditolak. Anda bisa memesan tiket kembali.',
  },
  refunded: {
    icon: Undo2,
    color: 'bg-subtle text-muted',
    title: 'Dana Dikembalikan',
    text: 'Pembayaran pesanan ini sudah dikembalikan. Tiketnya tidak berlaku lagi.',
  },
}

function PendingPayment({ order }) {
  const { state } = useLocation()
  const [message, setMessage] = useState(state?.snapUnavailable
    ? 'Pesanan tersimpan. Jendela pembayaran gagal terbuka. Coba lagi melalui tombol di bawah.'
    : '')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const seconds = Math.ceil((Date.parse(order.expires_at) - now) / 1000)
  const expired = seconds <= 0

  useEffect(() => {
    if (expired) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [expired])

  async function payAgain() {
    if (busy || Date.parse(order.expires_at) <= Date.now()) return
    setBusy(true)
    setMessage('')
    const finish = () => setBusy(false)
    try {
      await payWithSnap(order.snap_token, {
        onClose: finish, onSuccess: finish, onPending: finish, onError: finish,
      })
    } catch {
      setMessage('Jendela pembayaran gagal terbuka. Periksa koneksi Anda dan coba lagi.')
      finish()
    }
  }

  // Hanya server yang menentukan status akhir, termasuk setelah hitung mundur selesai.
  if (expired) return <Alert>Batas bayar telah lewat. Menunggu konfirmasi status dari server.</Alert>

  return (
    <>
      <div>
        <p className="text-xs text-muted">Sisa waktu pembayaran</p>
        <p role="timer" className="mt-1 font-ui text-4xl font-bold text-accent tabular-nums">
          {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
        </p>
      </div>
      {message && <Alert type="error">{message}</Alert>}
      <button onClick={payAgain} disabled={busy} className="btn btn-primary min-h-12 w-full rounded-full">
        {busy && <Spinner />} Bayar Sekarang
      </button>
    </>
  )
}

function Receipt({ order }) {
  const event = order.items[0].ticket_type.event
  const tickets = order.items.flatMap((item) =>
    (item.tickets ?? []).map((ticket) => ({ ...ticket, typeName: item.ticket_type.name })),
  )

  return (
    <section className="card overflow-hidden">
      <BookingCover event={event}>
        <p className="eyebrow">Rincian pesanan</p>
        <h2 className="card-title mt-2 text-3xl">{event.title}</h2>
      </BookingCover>
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm font-semibold wrap-anywhere">{order.order_code}</span>
          <StatusBadge status={order.status} />
        </div>
        <ul className="space-y-3 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div className="min-w-0 wrap-anywhere text-muted">
                {item.ticket_type.event.id !== event.id && <p>{item.ticket_type.event.title}</p>}
                {item.ticket_type.name} × {item.qty}
              </div>
              <span className="font-semibold tabular-nums">{formatRupiah(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-dashed border-rule py-4">
          <span className="font-semibold">Total</span>
          <strong className="font-ui text-xl text-accent tabular-nums">{formatRupiah(order.total)}</strong>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
          <div>
            <dt className="mb-1 text-xs text-muted">Dipesan</dt>
            <dd>{formatShortDateTime(order.created_at)}</dd>
          </div>
          <div>
            <dt className="mb-1 text-xs text-muted">{order.paid_at ? 'Dibayar' : 'Batas bayar'}</dt>
            <dd>{formatShortDateTime(order.paid_at ?? order.expires_at)}</dd>
          </div>
        </dl>
        {tickets.length > 0 && (
          <div>
            <p className="mb-2 text-xs text-muted">Kode tiket</p>
            <div className="flex flex-wrap gap-2">
              {tickets.map((ticket) => (
                <span key={ticket.id} className="rounded-lg bg-subtle px-2.5 py-1 font-mono text-xs wrap-anywhere">
                  {ticket.code} · {ticket.typeName}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function OrderStatus({ code }) {
  const [order, setOrder] = useState(null)
  const [failure, setFailure] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let timer

    async function refresh() {
      try {
        const { data } = await api.get('/orders/' + encodeURIComponent(code), { signal: controller.signal })
        if (controller.signal.aborted) return
        setOrder(data.data)
        setFailure(null)
        if (data.data.status === 'pending') timer = setTimeout(refresh, 5000)
      } catch (error) {
        if (controller.signal.aborted) return
        const missing = [403, 404].includes(error.response?.status)
        setFailure({ missing, message: getErrorMessage(error) })
        if (!missing && (!error.response || error.response.status >= 500)) timer = setTimeout(refresh, 5000)
      }
    }

    refresh()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [code, attempt])

  if (failure) {
    return (
      <div className="shell max-w-xl py-section">
        <EmptyState
          icon={SearchX}
          title={failure.missing ? 'Order tidak ditemukan' : 'Status pembayaran gagal dimuat'}
          description={failure.message}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {!failure.missing && (
                <button type="button" className="btn btn-primary" onClick={() => {
                  setFailure(null)
                  setOrder(null)
                  setAttempt((value) => value + 1)
                }}>Coba lagi</button>
              )}
              <Link to="/orders" className="btn btn-secondary">Lihat Pesanan Saya</Link>
            </div>
          }
        />
      </div>
    )
  }

  if (!order) return <PageLoader text="Memeriksa status pembayaran..." />

  const { icon: Icon, color, title, text } = views[order.status]
  const concert = order.items[0].ticket_type.event
  const buyable = concert.status === 'published' && concert.on_sale !== false
  return (
    <div className="booking">
      <Link to="/orders" className="text-link mb-4 inline-flex min-h-11 items-center gap-2 text-sm">
        <ArrowLeft className="size-4" /> Semua pesanan
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.25fr] lg:gap-8">
        <section className="card flex flex-col items-center gap-5 border-accent/25 px-5 py-8 text-center sm:p-9">
          <div key={order.status} className={'grid size-16 place-items-center rounded-full motion-safe:animate-enter ' + color}>
            <Icon className="size-8" />
          </div>
          <div aria-live="polite">
            <h1 className="section-title text-4xl">{title}</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-balance text-muted">{text}</p>
          </div>
          {order.status === 'pending' ? (
            <PendingPayment order={order} />
          ) : order.status === 'paid' ? (
            <Link to="/my-tickets" className="btn btn-primary min-h-12 rounded-full px-6">
              Lihat Tiket Saya <ArrowRight className="size-4" />
            </Link>
          ) : (
            <Link to={buyable ? '/events/' + concert.slug : '/#konser'}
              className="btn btn-secondary rounded-full px-6">
              {buyable ? 'Pesan ulang' : 'Jelajahi konser'}
            </Link>
          )}
        </section>
        <Receipt order={order} />
      </div>
    </div>
  )
}

export default function PaymentStatus() {
  const { code } = useParams()
  return <OrderStatus key={code} code={code} />
}

import { ArrowRight, Check, Clock, Pencil, ShieldCheck, ShoppingBag, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../../components/Alert'
import { BookingCover, BookingEmpty, ConcertFacts } from '../../components/Booking'
import { Spinner } from '../../components/Loading'
import { useAuth } from '../../context/AuthContext'
import api, { getErrorMessage } from '../../lib/api'
import { formatRupiah } from '../../lib/format'
import { payWithSnap } from '../../lib/midtrans'

function Steps() {
  return (
    <ol className="booking-steps" aria-label="Tahapan pemesanan">
      <li>
        <span className="border-accent bg-accent text-on-accent"><Check className="size-4" /></span>
        Pilih tiket
      </li>
      <li aria-current="step" className="text-accent">
        <span className="border-accent bg-tint">2</span>
        Pembayaran
      </li>
      <li><span>3</span>E-tiket</li>
    </ol>
  )
}

export default function Checkout() {
  const { state } = useLocation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  if (!state?.event || !state.items?.length) {
    return (
      <div className="booking">
        <BookingEmpty
          icon={ShoppingBag}
          title="Belum ada tiket yang dipilih"
          description="Pilih konser dan kategori tiket untuk melanjutkan ke pembayaran."
        />
      </div>
    )
  }

  const { event, items, catalogSearch } = state
  const total = items.reduce((sum, item) => sum + item.ticketType.price * item.qty, 0)
  const count = items.reduce((sum, item) => sum + item.qty, 0)
  const ticketSelection = {
    eventId: event.id,
    items: items.map(({ ticketType, qty }) => ({ id: ticketType.id, price: ticketType.price, qty })),
  }

  async function handlePay() {
    if (processing) return
    setProcessing(true)
    setError('')

    let order
    try {
      const response = await api.post('/checkout', {
        items: items.map(({ ticketType, qty }) => ({ ticket_type_id: ticketType.id, qty })),
      })
      order = response.data.data
    } catch (err) {
      setError(getErrorMessage(err))
      setProcessing(false)
      return
    }

    // Setelah kuota dipesan, percobaan berikutnya harus menggunakan pesanan yang sama.
    const statusPath = '/orders/' + order.order_code
    const goToStatus = () => navigate(statusPath, { replace: true })
    try {
      await payWithSnap(order.snap_token, {
        onSuccess: goToStatus,
        onPending: goToStatus,
        onError: goToStatus,
        onClose: goToStatus,
      })
    } catch {
      navigate(statusPath, { replace: true, state: { snapUnavailable: true } })
    }
  }

  return (
    <div className="booking">
      <Steps />
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
        <div className="card overflow-hidden">
          <BookingCover event={event}>
            <p className="eyebrow">Konser Anda</p>
            <h1 className="section-title mt-2 text-4xl">{event.title}</h1>
            <div className="mt-4"><ConcertFacts event={event} /></div>
          </BookingCover>
          <section className="p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 className="card-title">Tiket yang dipesan</h2>
              {!processing && (
                <Link
                  to={'/events/' + event.slug}
                  state={{ catalogSearch, ticketSelection }}
                  replace
                  className="text-link inline-flex min-h-11 items-center gap-2 text-sm"
                >
                  <Pencil className="size-3.5" /> Ubah tiket
                </Link>
              )}
            </div>
            <ul className="mt-3 space-y-4">
              {items.map(({ ticketType, qty }) => (
                <li key={ticketType.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-ui font-bold">{ticketType.name}</p>
                    <p className="mt-1 text-xs text-muted">{qty} × {formatRupiah(ticketType.price)}</p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatRupiah(ticketType.price * qty)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="flex items-start gap-3 border-t border-dashed border-rule p-5 sm:px-7">
            <UserRound className="mt-1 size-5 shrink-0 text-accent" />
            <div className="min-w-0 space-y-1 text-sm wrap-anywhere">
              <h2 className="text-xs text-muted">Data pemesan</h2>
              <p className="font-semibold">{user.name}</p>
              <p className="text-muted">{user.email}</p>
            </div>
          </section>
        </div>

        <aside className="card border-accent/35 p-5 sm:p-7 lg:sticky lg:top-(--nav-clearance)">
          <h2 className="card-title">Ringkasan pembayaran</h2>
          <div className="mt-5 flex flex-wrap justify-between gap-2 border-b border-rule pb-5 text-sm text-muted">
            <span>{count} tiket</span><span className="tabular-nums">{formatRupiah(total)}</span>
          </div>
          <div className="my-5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">Total bayar</span>
            <strong className="font-ui text-2xl font-extrabold text-accent tabular-nums">{formatRupiah(total)}</strong>
          </div>
          <p className="mb-5 flex gap-2.5 text-sm leading-relaxed text-muted">
            <Clock className="mt-1 size-4 shrink-0 text-accent" />
            Selesaikan pembayaran sebelum batas waktu yang tertera di pesanan.
          </p>
          {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}
          <button
            onClick={handlePay}
            disabled={processing}
            className="btn btn-primary min-h-12 w-full rounded-full"
          >
            {processing ? <><Spinner /> Memproses…</> : <>Bayar Sekarang <ArrowRight className="size-4" /></>}
          </button>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0 text-positive" /> Pembayaran melalui Midtrans
          </p>
        </aside>
      </div>
    </div>
  )
}

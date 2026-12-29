import { ArrowRight, Minus, Plus, Ticket } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { formatRupiah } from '../lib/format'
import Alert from './Alert'

const MAX_PER_TYPE = 10 // Sesuai batas di CheckoutRequest.

function limit(type) {
  return Math.max(0, Math.min(type.remaining, MAX_PER_TYPE))
}

// Setelah masuk, cocokkan pilihan dengan respons terbaru untuk konser yang sama.
function restoreSelection(event, draft) {
  const quantities = {}
  let changed = false
  if (draft?.eventId !== event.id || !Array.isArray(draft.items)) {
    return { quantities, changed, restored: false }
  }

  for (const item of draft.items) {
    const type = event.ticket_types.find((type) => type.id === item.id)
    if (!type || !Number.isInteger(item.qty) || item.qty < 1) {
      changed = true
      continue
    }
    const qty = Math.min(limit(type), item.qty)
    quantities[type.id] = qty
    if (qty !== item.qty || item.price !== type.price) changed = true
  }
  return { quantities, changed, restored: true }
}

function TicketOption({ type, qty, closed, onAdjust }) {
  const max = limit(type)
  return (
    <div className="ticket-option rounded-xl border" data-selected={qty > 0}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="font-ui text-base font-bold wrap-anywhere">{type.name}</p>
          <span className={`text-xs ${max === 0 ? 'text-negative' : type.remaining <= 10 ? 'text-warning' : 'text-muted'}`}>
            {max === 0 ? 'Habis' : `Sisa ${type.remaining}`}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium wrap-anywhere text-accent tabular-nums">
          {formatRupiah(type.price)}
        </p>
      </div>
      {max > 0 && !closed && (
        <div className="ticket-stepper">
          <button type="button" aria-label={`Kurangi tiket ${type.name}`}
            onClick={() => onAdjust(-1)} disabled={!qty}>
            <Minus className="size-4" />
          </button>
          <span className="text-center text-sm font-bold tabular-nums">{qty}</span>
          <button type="button" aria-label={`Tambah tiket ${type.name}`}
            onClick={() => onAdjust(1)} disabled={qty >= max}>
            <Plus className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export default function TicketPicker({ event }) {
  const { user, loading } = useAuth()
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const panel = useRef(null)
  const [initial] = useState(() => restoreSelection(event, state?.ticketSelection))
  const [quantities, setQuantities] = useState(initial.quantities)
  const selected = event.ticket_types
    .filter((type) => quantities[type.id] > 0)
    .map((type) => ({ ticketType: type, qty: quantities[type.id] }))
  const count = selected.reduce((sum, item) => sum + item.qty, 0)
  const total = selected.reduce((sum, item) => sum + item.ticketType.price * item.qty, 0)
  const closed = event.on_sale === false
  const available = !closed && event.ticket_types.some((type) => limit(type) > 0)

  useEffect(() => {
    if (initial.restored) {
      panel.current.focus({ preventScroll: true })
      panel.current.scrollIntoView({ block: 'nearest' })
    }
  }, [initial])

  function adjust(type, delta) {
    setQuantities((current) => ({
      ...current,
      [type.id]: Math.max(0, Math.min(limit(type), (current[type.id] ?? 0) + delta)),
    }))
  }

  function buy() {
    if (!count || loading) return
    if (!user) {
      const ticketSelection = {
        eventId: event.id,
        items: selected.map(({ ticketType, qty }) => ({ id: ticketType.id, price: ticketType.price, qty })),
      }
      const from = { pathname, state: { catalogSearch: state?.catalogSearch, ticketSelection } }
      navigate('/login', { state: { from } })
      return
    }
    navigate('/checkout', { state: { event, items: selected, catalogSearch: state?.catalogSearch } })
  }

  return (
    <aside className="card ticket-picker" aria-labelledby="pilih-tiket" ref={panel} tabIndex={-1}>
      <div className="ticket-heading">
        <h2 id="pilih-tiket" className="card-title">Pilih Tiket</h2>
        <Ticket className="size-6 text-accent" />
      </div>
      {available && (
        <p className="mt-1 text-sm text-muted">Maksimal {MAX_PER_TYPE} tiket per kategori.</p>
      )}
      {initial.restored && (
        <div className="mt-4">
          <Alert type={initial.changed ? 'warning' : 'info'}>
            {initial.changed
              ? 'Harga atau kuota berubah. Periksa kembali jumlah tiket dan total terbaru.'
              : 'Pilihan tiket Anda sudah dipulihkan.'}
          </Alert>
        </div>
      )}
      <div className="mt-5 grid gap-2.5">
        {event.ticket_types.map((type) => (
          <TicketOption key={type.id} type={type} qty={quantities[type.id] ?? 0} closed={closed}
            onAdjust={(delta) => adjust(type, delta)} />
        ))}
      </div>

      {available ? (
        <div className="ticket-summary" data-active={count > 0}>
          <div className="flex flex-wrap items-baseline justify-between gap-2" role="status" aria-atomic="true">
            <span className="text-sm text-muted">Total · {count} tiket</span>
            <strong className="font-ui text-xl tabular-nums">{formatRupiah(total)}</strong>
          </div>
          <button type="button" className="btn btn-primary mt-4 min-h-12 w-full rounded-full"
            onClick={buy} disabled={!count || loading}>
            {user ? 'Beli Tiket' : 'Masuk untuk Membeli'}
            <ArrowRight className="size-4" />
          </button>
        </div>
      ) : (
        <p role="status" className="my-5 text-sm text-warning">
          {closed
            ? 'Penjualan tiket sudah ditutup.'
            : event.ticket_types.length ? 'Semua tiket sudah habis.' : 'Tiket belum tersedia.'}
        </p>
      )}
    </aside>
  )
}

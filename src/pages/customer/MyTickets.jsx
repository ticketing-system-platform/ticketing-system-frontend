import { CircleCheck, Maximize2, Ticket, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import QRCode from 'react-qr-code'
import { Link } from 'react-router'
import { BookingCover, ConcertFacts } from '../../components/Booking'
import BookingList from '../../components/BookingList'
import { formatShortDateTime } from '../../lib/format'

function TicketCard({ ticket, onShowQr }) {
  const used = Boolean(ticket.checked_in_at)

  return (
    <article className="card flex flex-col overflow-hidden border-accent/25">
      <BookingCover event={ticket.event}>
        <span className="eyebrow">{ticket.ticket_type}</span>
        <h2 className="card-title mt-2 text-3xl">{ticket.event.title}</h2>
      </BookingCover>
      <div className="flex-1 p-5 sm:p-6">
        <ConcertFacts event={ticket.event} />
        <p className="mt-4 text-sm wrap-anywhere text-muted">
          Atas nama <strong className="font-medium text-ink">{ticket.holder_name}</strong>
        </p>
      </div>
      <div className="relative mx-3 border-t border-dashed border-accent/40">
        <span className="absolute -top-3 -left-6 size-6 rounded-full bg-canvas" />
        <span className="absolute -top-3 -right-6 size-6 rounded-full bg-canvas" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        {used ? (
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-positive">
              <CircleCheck className="size-4 shrink-0" /> Check-in {formatShortDateTime(ticket.checked_in_at)}
            </p>
            <p className="mt-1 font-mono text-xs text-muted">{ticket.code}</p>
          </div>
        ) : (
          <button
            type="button"
            title="Perbesar QR"
            aria-haspopup="dialog"
            onClick={() => onShowQr(ticket)}
            className="group flex flex-wrap items-center gap-4 rounded-control text-left"
          >
            <QRCode value={ticket.code} size={92} className="rounded-control bg-white p-3" />
            <span>
              <span className="inline-flex items-center gap-2 font-ui text-sm font-bold text-accent group-hover:underline">
                <Maximize2 className="size-4" /> Perbesar QR
              </span>
              <span className="mt-1 block font-mono text-xs">{ticket.code}</span>
            </span>
          </button>
        )}
        <Link to={'/orders/' + ticket.order_code} className="text-link inline-flex min-h-11 items-center text-xs">
          Detail pesanan
        </Link>
      </div>
    </article>
  )
}

function QrModal({ ticket, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="qr-title"
      className="qr-dialog fixed inset-0 m-auto max-h-[90dvh] w-[min(24rem,90vw)] rounded-panel border border-accent/35 bg-panel text-ink backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current.close() }}
    >
      <div className="relative p-5 pt-12 text-center sm:p-8 sm:pt-12">
        <button
          type="button"
          onClick={() => dialog.current.close()}
          aria-label="Tutup kode QR"
          className="btn btn-ghost btn-icon absolute top-2 right-2"
        >
          <X className="size-5" />
        </button>
        <p className="font-ui text-sm font-bold text-accent">{ticket.ticket_type}</p>
        <h2 id="qr-title" className="card-title mt-1">{ticket.event.title}</h2>
        <div className="mx-auto mt-5 w-fit max-w-full rounded-2xl bg-white p-8">
          <QRCode value={ticket.code} size={224} className="h-auto max-w-full" />
        </div>
        <p className="mt-4 font-mono text-lg font-semibold tracking-wider">{ticket.code}</p>
        <p className="mt-2 text-sm text-balance text-muted">Tunjukkan kode ini kepada petugas di pintu masuk.</p>
      </div>
    </dialog>
  )
}

export default function MyTickets() {
  const [activeTicket, setActiveTicket] = useState(null)

  return (
    <>
      <BookingList
        title="Tiket"
        endpoint="/my-tickets"
        filters={{ unused: 'Belum digunakan', used: 'Sudah check-in' }}
        statusOf={(ticket) => ticket.checked_in_at ? 'used' : 'unused'}
        empty={{
          icon: Ticket,
          title: 'Belum ada tiket',
          description: 'E-tiket dan kode QR Anda akan tersedia di sini setelah pembayaran berhasil.',
        }}
      >
        {(tickets) => (
          <div className="grid gap-6 lg:grid-cols-2">
            {tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} onShowQr={setActiveTicket} />
            ))}
          </div>
        )}
      </BookingList>
      {activeTicket && <QrModal ticket={activeTicket} onClose={() => setActiveTicket(null)} />}
    </>
  )
}

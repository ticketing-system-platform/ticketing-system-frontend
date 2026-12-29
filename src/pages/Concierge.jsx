import { ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { EventBanner } from '../components/EventCard'
import PageLoader from '../components/Loading'
import { useAuth } from '../context/AuthContext'
import { genreOf } from '../lib/concerts'
import { formatDateTime, formatRupiah } from '../lib/format'
import '../customer.css'

const defaults = { genre: '', location: '', date: '', people: 2, budget: '', category: '' }
const concertDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' })

function matches(events, filter, user) {
  const favorites = user?.favorites ?? []
  const visited = sessionStorage.getItem('recent-concert-' + (user?.id ?? 'guest'))
  const recent = events.find((event) => String(event.id) === visited)
  const result = []

  for (const event of events) {
    const genre = genreOf(event.title)
    if (filter.genre && filter.genre !== genre) continue
    if (!event.venue.toLowerCase().includes(filter.location.trim().toLowerCase())) continue
    if (filter.date && concertDate.format(new Date(event.start_at)) !== filter.date) continue
    const types = event.ticket_types.filter((ticket) =>
      ticket.remaining >= filter.people &&
      (!filter.category || filter.category === ticket.name) &&
      (!filter.budget || ticket.price * filter.people <= Number(filter.budget)),
    ).sort((a, b) => a.price - b.price)
    if (!types.length) continue

    const recommended = user?.genres?.includes(genre)
    const favorite = favorites.includes(event.id)
    const similar = recent && (recent.venue === event.venue || genreOf(recent.title) === genre)
    result.push({
      event, ticket: types[0],
      reason: favorite ? 'Favorit Anda' : recommended ? 'Genre pilihan Anda' : similar ? 'Dari riwayat Anda' : genre,
      priority: favorite ? 3 : recommended ? 2 : similar ? 1 : 0,
    })
  }
  return result.sort((a, b) => b.priority - a.priority || a.ticket.price - b.ticket.price)
}

function Result({ event, ticket, reason, people }) {
  const ticketSelection = {
    eventId: event.id,
    items: [{ id: ticket.id, price: ticket.price, qty: people }],
  }
  return (
    <article className="card flex flex-col overflow-hidden sm:flex-row">
      <div className="h-36 shrink-0 sm:relative sm:h-auto sm:w-2/5">
        <EventBanner event={event} small alt="" loading="lazy" className="object-[center_25%] sm:absolute sm:inset-0" />
      </div>
      <div className="min-w-0 flex-1 p-5">
        <p className="eyebrow">{reason}</p>
        <h2 className="card-title mt-2">{event.title}</h2>
        <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-muted">
          {formatDateTime(event.start_at)}<br />{event.venue}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <div>
            <p className="text-xs text-muted">{people} × {ticket.name} · {formatRupiah(ticket.price)}</p>
            <strong className="font-ui text-lg tabular-nums">{formatRupiah(people * ticket.price)}</strong>
          </div>
          <Link to={'/events/' + event.slug} state={{ ticketSelection }} className="btn btn-primary rounded-full">
            Pilih tiket <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function Concierge() {
  const { user } = useAuth()
  const { events, error, retry } = useOutletContext()
  const [filter, setFilter] = useState(defaults)
  if (error) return <div className="booking text-center"><button onClick={retry} className="btn btn-primary">Muat ulang konser</button></div>
  if (!events) return <PageLoader />
  const results = matches(events, filter, user)
  const genres = [...new Set(events.map((event) => genreOf(event.title)))]
  const categories = [...new Set(events.flatMap((event) => event.ticket_types.map((type) => type.name)))]

  function field(name) {
    return {
      className: 'input min-w-0',
      value: filter[name],
      onChange: (e) => setFilter({ ...filter, [name]: name === 'people' ? Number(e.target.value) : e.target.value }),
    }
  }

  return (
    <div className="booking">
      <header className="booking-head">
        <h1>Asisten <em>konser</em></h1>
        <p>Temukan tiket untuk seluruh rombongan. Hasil mengikuti anggaran total dan kuota yang tersedia.</p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[21rem_1fr]">
        <section className="card grid gap-4 p-5 sm:grid-cols-2 lg:sticky lg:top-(--nav-clearance) lg:grid-cols-1">
          <div className="col-span-full flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-ui font-bold">
              <SlidersHorizontal className="size-4 text-accent" /> Preferensi
            </h2>
            <button className="text-link min-h-11 text-sm" onClick={() => setFilter(defaults)}>Atur ulang</button>
          </div>
          <label className="min-w-0">
            <span className="label">Anggaran total (Rp)</span>
            <input inputMode="numeric" placeholder="Tanpa batas" maxLength={15}
              className="input" value={filter.budget ? Number(filter.budget).toLocaleString('id-ID') : ''}
              onChange={(e) => setFilter({ ...filter, budget: e.target.value.replace(/\D/g, '') })} />
          </label>
          <label className="min-w-0">
            <span className="label">Jumlah orang</span>
            <select {...field('people')}>
              {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1} orang</option>)}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Genre musik</span>
            <select {...field('genre')}>
              <option value="">Semua genre</option>
              {genres.map((genre) => <option key={genre}>{genre}</option>)}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Kategori tiket</span>
            <select {...field('category')}>
              <option value="">Harga terendah</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Kota atau tempat</span>
            <input {...field('location')} placeholder="Misalnya Jakarta" />
          </label>
          <label className="min-w-0">
            <span className="label">Tanggal konser</span>
            <input type="date" {...field('date')} />
          </label>
        </section>
        <div className="min-w-0 space-y-5">
          <p role="status" className="text-sm text-muted">
            {results.length} konser untuk {filter.people} orang{filter.budget && ' hingga ' + formatRupiah(filter.budget)}
          </p>
          {!results.length && (
            <div className="card p-7">
              <h2 className="card-title">Belum ada tiket yang cocok</h2>
              <p className="mt-2 text-sm text-muted">Coba ubah anggaran, tanggal, atau kategori tiket.</p>
            </div>
          )}
          {results.map((result) => <Result key={result.event.id} {...result} people={filter.people} />)}
        </div>
      </div>
    </div>
  )
}

import { ArrowDownUp, ArrowLeft, CalendarDays, ChevronDown, ConciergeBell, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { concertCatalog } from '../lib/concerts'
import Alert from './Alert'
import EmptyState from './EmptyState'
import EventCard from './EventCard'

function GenreFilter({ choices, genre, onChange }) {
  const genres = ['Semua genre', ...choices]

  return (
    <>
      <div role="group" aria-label="Genre konser" className="genre-list">
        {genres.map((label, index) => {
          const value = index ? label.toLowerCase() : ''
          return (
            <button
              type="button"
              key={label}
              aria-pressed={value === genre}
              onClick={() => onChange(value)}
            >
              {label}
            </button>
          )
        })}
      </div>
      <label className="catalog-select lg:hidden">
        <select aria-label="Genre konser" value={genre} onChange={(e) => onChange(e.target.value)}>
          {genres.map((label, index) => (
            <option key={label} value={index ? label.toLowerCase() : ''}>{label}</option>
          ))}
        </select>
        <ChevronDown className="size-4" />
      </label>
    </>
  )
}

function LoadingCards() {
  return (
    <div className="concert-grid" aria-hidden="true">
      {[1, 2, 3].map((id) => (
        <div key={id} className="card animate-pulse overflow-hidden">
          <div className="aspect-[2/1] bg-subtle" />
          <div className="space-y-5 p-6">
            <div className="h-7 w-4/5 rounded bg-subtle" />
            <div className="h-4 w-3/4 rounded bg-subtle" />
            <div className="h-4 w-2/3 rounded bg-subtle" />
            <div className="mt-8 h-10 w-1/2 rounded bg-subtle" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ConcertCatalog({ events, error, onRetry, search, genre, order }) {
  const navigate = useNavigate()
  const loading = !events && !error
  const Heading = search || !events?.length ? 'h1' : 'h2'
  const { choices, results } = concertCatalog(events ?? [], { search, genre, order })

  function changeFilters(changes) {
    const next = { search, genre, urut: order, ...changes }
    const params = new URLSearchParams()
    for (const [name, value] of Object.entries(next)) {
      if (value) params.set(name, value)
    }
    navigate({ pathname: '/', search: params.toString(), hash: '#konser' })
  }

  function submit(e) {
    e.preventDefault()
    changeFilters({ search: e.currentTarget.elements.keyword.value.trim() })
  }

  return (
    <section
      id="konser"
      tabIndex={-1}
      aria-labelledby="judul-konser"
      className="shell pt-5 pb-section outline-none md:pt-8"
    >
      {search && (
        <Link to="/#konser" className="text-link mb-3 inline-flex min-h-11 items-center gap-2 text-sm">
          <ArrowLeft className="size-4" /> Semua konser
        </Link>
      )}
      <div className="catalog-heading">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
          <Heading id="judul-konser" className="section-title">
            {search ? `Hasil pencarian "${search}"` : 'Jadwal Konser'}
          </Heading>
          <p role="status" className="font-ui text-sm text-muted">
            {loading ? 'Memuat...' : !error && `${results.length} konser`}
          </p>
          <Link to="/asisten" className="text-link inline-flex min-h-11 items-center gap-2 text-sm">
            <ConciergeBell className="size-4" /> Asisten konser
          </Link>
        </div>
        <form onSubmit={submit} role="search" className="search-field">
          <Search className="size-5 shrink-0 text-accent" />
          <input
            type="text"
            key={search}
            name="keyword"
            defaultValue={search}
            aria-label="Cari konser atau kota"
            placeholder="Cari konser atau kota..."
          />
          <button type="submit" className="btn btn-secondary sm:px-6">Cari</button>
        </form>
      </div>

      {loading && (
        <div aria-hidden="true" className="catalog-tools h-11 animate-pulse rounded-control bg-panel lg:h-[53px]" />
      )}
      {events?.length > 0 && (
        <div className="catalog-tools">
          <GenreFilter choices={choices} genre={genre} onChange={(genre) => changeFilters({ genre })} />
          <label className="catalog-select">
            <ArrowDownUp className="size-4" />
            <select
              aria-label="Urutkan konser"
              value={order}
              onChange={(e) => changeFilters({ urut: e.target.value })}
            >
              <option value="">Terdekat</option>
              <option value="termurah">Termurah</option>
              <option value="termahal">Termahal</option>
            </select>
            <ChevronDown className="size-4" />
          </label>
        </div>
      )}

      {error ? (
        <Alert type="error">
          Jadwal konser gagal dimuat.
          <button type="button" className="text-link ml-2 min-h-11" onClick={onRetry}>
            Coba lagi
          </button>
        </Alert>
      ) : loading ? (
        <LoadingCards />
      ) : results.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={search || genre ? 'Konser tidak ditemukan' : 'Belum ada konser'}
          description={search || genre
            ? 'Coba nama konser, kota, atau genre lain.'
            : 'Kunjungi halaman ini lagi untuk melihat jadwal terbaru.'}
          action={(search || genre) && <Link to="/#konser" className="btn btn-secondary">Hapus filter</Link>}
        />
      ) : (
        <div className="concert-grid">
          {results.map(({ event, genre, offer }, index) => (
            <EventCard key={event.id} event={event} genre={genre} offer={offer} priority={index < 3} />
          ))}
        </div>
      )}
    </section>
  )
}

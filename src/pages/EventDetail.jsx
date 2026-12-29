import { ArrowLeft, CalendarDays, Heart, MapPin, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import EmptyState from '../components/EmptyState'
import { EventBanner } from '../components/EventCard'
import PageLoader from '../components/Loading'
import TicketPicker from '../components/TicketPicker'
import { useAuth } from '../context/AuthContext'
import api, { getErrorMessage } from '../lib/api'
import { genreOf } from '../lib/concerts'
import { cachedEvent } from '../lib/eventCache'
import { formatDateTime } from '../lib/format'
import '../concert-detail.css'

function FavoriteButton({ event }) {
  const { user, updateProfile } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    sessionStorage.setItem('recent-concert-' + (user?.id ?? 'guest'), String(event.id))
  }, [event.id, user?.id])

  if (!user) return null
  const favorites = user.favorites ?? []
  const active = favorites.includes(event.id)

  async function toggle() {
    setSaving(true)
    setError('')
    try {
      await updateProfile({ favorites: active ? favorites.filter((id) => id !== event.id) : [...favorites, event.id] })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-4">
      <button type="button" className="btn btn-secondary rounded-full text-accent" disabled={saving} aria-pressed={active} onClick={toggle}>
        <Heart className="size-4" fill={active ? 'currentColor' : 'none'} />
        {active ? 'Hapus dari favorit' : 'Simpan ke favorit'}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-negative">{error}</p>}
    </div>
  )
}

export default function EventDetail() {
  const { slug } = useParams()
  const { state } = useLocation()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const catalog = { pathname: '/', search: state?.catalogSearch ?? '', hash: '#konser' }

  useEffect(() => {
    const controller = new AbortController()
    api.get(`/events/${slug}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ slug, event: data.data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ slug, missing: error.response?.status === 404 })
      })
    return () => controller.abort()
  }, [slug, attempt])

  // Tampilkan data dari katalog lebih dulu. Harga dan kuota tetap menunggu server.
  const fresh = result?.slug === slug
  const event = fresh ? result.event : cachedEvent(slug)
  if (!fresh && !event) return <PageLoader text="Memuat detail konser..." />

  if (!event) {
    const { missing } = result
    return (
      <div className="shell max-w-xl py-section">
        <EmptyState
          icon={SearchX}
          title={missing ? 'Event tidak ditemukan' : 'Detail konser gagal dimuat'}
          description={missing
            ? 'Konser ini belum dipublikasikan atau sudah dihapus.'
            : 'Periksa koneksi Anda dan coba lagi.'}
          action={missing ? (
            <Link to={catalog} className="btn btn-primary">Lihat jadwal konser</Link>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => {
              setResult(null)
              setAttempt((value) => value + 1)
            }}>
              Coba lagi
            </button>
          )}
        />
      </div>
    )
  }

  const genre = genreOf(event.title)

  return (
    <div className="shell concert-detail">
      <Link to={catalog} className="detail-back">
        <ArrowLeft className="size-4" /> Kembali ke jadwal konser
      </Link>

      <div className="detail-layout">
        <header className="detail-intro">
          <div className="detail-photo">
            <EventBanner event={event} alt="" className="object-top" />
            <span className="eyebrow">{genre === 'Lainnya' ? 'Pertunjukan' : genre}</span>
          </div>
          <h1 className="detail-title">{event.title}</h1>
          <div className="detail-facts">
            <CalendarDays />
            <time dateTime={event.start_at}>{formatDateTime(event.start_at)}</time>
            <MapPin />
            <span>{event.venue}</span>
          </div>
          <FavoriteButton event={event} />
        </header>

        {fresh ? <TicketPicker key={event.id} event={event} /> : (
          <aside className="card ticket-picker" aria-busy="true">
            <PageLoader text="Memuat harga dan sisa tiket..." />
          </aside>
        )}

        {event.description && (
          <section className="detail-notes" aria-labelledby="tentang-konser">
            <h2 id="tentang-konser" className="card-title">Tentang konser</h2>
            <p>{event.description}</p>
          </section>
        )}
      </div>
    </div>
  )
}

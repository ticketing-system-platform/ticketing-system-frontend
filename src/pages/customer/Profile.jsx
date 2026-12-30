import { Heart, Save } from 'lucide-react'
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import Alert from '../../components/Alert'
import { EventBanner } from '../../components/EventCard'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../lib/api'
import { genreOf } from '../../lib/concerts'
import { formatDateTime } from '../../lib/format'
import '../../customer.css'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const { events, error, retry } = useOutletContext()
  const [name, setName] = useState(user.name)
  const [genres, setGenres] = useState(user.genres ?? [])
  const [reminders, setReminders] = useState(user.reminders_enabled ?? true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const available = [...new Set([...(events ?? []).map((event) => genreOf(event.title)), ...genres])]
  const favorites = (events ?? []).filter((event) => user.favorites?.includes(event.id))

  async function save(changes, message) {
    setSaving(true)
    setFeedback(null)
    try {
      await updateProfile(changes)
      setFeedback({ type: 'success', message })
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    save({ name: name.trim(), genres, reminders_enabled: reminders }, 'Profil tersimpan.')
  }

  return (
    <div className="booking">
      <header className="booking-head">
        <h1>Profil <em>Saya</em></h1>
        <p className="wrap-anywhere">{user.email}</p>
      </header>
      {feedback && <div className="mb-4"><Alert type={feedback.type}>{feedback.message}</Alert></div>}
      {error && <button className="btn btn-secondary mb-5" onClick={retry}>Muat ulang konser</button>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form className="card space-y-5 p-5 sm:p-7" onSubmit={submit} onChange={() => setFeedback(null)}>
          <h2 className="card-title">Pengaturan akun</h2>
          <div>
            <label className="label" htmlFor="display-name">Nama lengkap</label>
            <input className="input disabled:cursor-not-allowed disabled:opacity-60" id="display-name" autoComplete="name" required maxLength={100}
              disabled={user.is_demo} value={name} onChange={(e) => setName(e.target.value)} />
            {user.is_demo && <p className="mt-1.5 text-xs text-muted">Nama akun demo tidak bisa diubah.</p>}
          </div>
          <fieldset>
            <legend className="label">Genre pilihan</legend>
            <div className="booking-filter mb-0 justify-start">
              {available.map((genre) => (
                <button type="button" key={genre} aria-pressed={genres.includes(genre)} onClick={() => {
                  setGenres(genres.includes(genre) ? genres.filter((value) => value !== genre) : [...genres, genre])
                  setFeedback(null)
                }}>{genre}</button>
              ))}
            </div>
          </fieldset>
          <label className="flex items-start gap-3 text-sm leading-relaxed text-muted">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-gold"
              checked={reminders} onChange={(e) => setReminders(e.target.checked)} />
            Tampilkan pengingat konser, tiket favorit, dan pembayaran di situs ini.
          </label>
          <button className="btn btn-primary w-full rounded-full" disabled={saving || !name.trim()}>
            <Save className="size-4" /> Simpan profil
          </button>
        </form>
        <section className="card p-5 sm:p-7">
          <h2 className="card-title">Konser favorit</h2>
          <Link className="text-link mt-2 inline-flex min-h-11 items-center text-sm" to="/asisten">Lihat rekomendasi konser</Link>
          {!events ? <p className="mt-4 text-sm text-muted">{error ? 'Konser gagal dimuat.' : 'Memuat konser…'}</p>
            : favorites.length === 0 ? (
              <div className="mt-6 text-sm text-muted">
                <p>Pilih ikon hati di detail konser untuk menyimpannya di sini.</p>
                <Link className="btn btn-secondary mt-5 rounded-full" to="/#konser">Jelajahi konser</Link>
              </div>
            ) : favorites.map((event) => (
              <div key={event.id} className="mt-5 flex items-center gap-3 border-t border-rule pt-5">
                <Link to={'/events/' + event.slug} className="group flex min-w-0 flex-1 items-center gap-3">
                  <div className="size-16 shrink-0 overflow-hidden rounded-control">
                    <EventBanner event={event} small alt="" loading="lazy" />
                  </div>
                  <div className="min-w-0 wrap-anywhere">
                    <h3 className="font-ui text-sm font-bold group-hover:text-accent">{event.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{formatDateTime(event.start_at)}</p>
                  </div>
                </Link>
                <button className="btn btn-icon text-accent" aria-label={'Hapus dari favorit ' + event.title} disabled={saving}
                  onClick={() => save({ favorites: user.favorites.filter((id) => id !== event.id) }, 'Konser dihapus dari favorit.')}>
                  <Heart className="size-5" fill="currentColor" />
                </button>
              </div>
            ))}
        </section>
      </div>
    </div>
  )
}

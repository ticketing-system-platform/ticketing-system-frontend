import { ArrowUpRight, CalendarDays, MapPin, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { formatDateTime, formatRupiah } from '../lib/format'

export function EventBanner({ event, className = '', loading = 'eager', alt = event.title }) {
  const [failedUrl, setFailedUrl] = useState(null)

  if (event.banner_url && event.banner_url !== failedUrl) {
    return (
      <img
        src={event.banner_url}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={() => setFailedUrl(event.banner_url)}
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`flex h-full w-full items-center justify-center bg-linear-to-br from-midnight via-slate-800 to-slate-600 ${className}`}
    >
      <Ticket className="size-12 text-white/70" />
    </div>
  )
}

export default function EventCard({ event, genre, offer, priority }) {
  const { search } = useLocation()
  return (
    <Link
      to={`/events/${event.slug}`}
      state={{ catalogSearch: search }}
      className="concert-card group card card-link"
    >
      <div className="concert-art">
        <EventBanner
          event={event}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          className="object-top transition-transform duration-700 ease-concert motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
        />
        <span className="eyebrow">{genre}</span>
      </div>

      <div className="concert-info">
        <h3 className="card-title text-pretty transition-colors group-hover:text-accent group-focus-visible:text-accent">
          {event.title}
        </h3>
        <div className="concert-meta">
          <CalendarDays />
          <time dateTime={event.start_at}>{formatDateTime(event.start_at)}</time>
          <MapPin />
          <span>{event.venue}</span>
        </div>
        <div className="concert-footer">
          <div>
            <span className={offer.price === null ? 'text-warning' : 'text-muted'}>{offer.status}</span>
            {offer.price !== null && (
              <strong className="mt-0.5 block text-lg font-bold text-ink tabular-nums">
                {formatRupiah(offer.price)}
              </strong>
            )}
          </div>
          <span className="concert-action">
            {offer.price === null ? 'Lihat detail' : 'Pilih tiket'}
            <ArrowUpRight className="size-[1.125rem]" />
          </span>
        </div>
      </div>
    </Link>
  )
}

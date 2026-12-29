import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { formatDateTime } from '../lib/format'
import { concertPhoto } from '../lib/concerts'
import { EventBanner } from './EventCard'
import '../customer.css'

export function ConcertFacts({ event }) {
  return (
    <div className="booking-facts">
      <CalendarDays />
      <time dateTime={event.start_at}>{formatDateTime(event.start_at)}</time>
      <MapPin />
      <span>{event.venue}</span>
    </div>
  )
}

export function BookingCover({ event, children }) {
  return (
    <div className="booking-cover">
      <div className="absolute inset-0 -z-20">
        <EventBanner event={event} alt="" className="object-[center_26%]" />
      </div>
      {children}
    </div>
  )
}

export function BookingEmpty({ icon: Icon, title, description }) {
  return (
    <section className="card booking-empty">
      <div className="absolute inset-0 -z-20">
        <EventBanner event={{ banner_url: concertPhoto('orchestra') }} alt="" className="object-center" />
      </div>
      <div className="mb-4 rounded-full border border-accent/50 bg-midnight/70 p-4 text-accent">
        <Icon className="size-7" />
      </div>
      <h2 className="card-title text-3xl sm:text-4xl">{title}</h2>
      <p className="mt-2 max-w-sm text-balance text-sm leading-relaxed text-ivory/90">{description}</p>
      <Link to="/#konser" className="btn btn-primary mt-6 rounded-full px-6">
        Jelajahi konser <ArrowUpRight className="size-4" />
      </Link>
    </section>
  )
}

import { formatDateTime } from '../lib/format'
import useConcertRotation from '../lib/useConcertRotation'
import { ConcertName, SlidePlayback } from './ConcertSlides'
import { EventBanner } from './EventCard'
import Logo from './Logo'

function AuthArt() {
  const { frame, event, count, paused, setPaused } = useConcertRotation()

  return (
    <div ref={frame} className="auth-art relative isolate flex min-h-32 items-center justify-between overflow-hidden px-5 sm:px-10 md:items-start md:p-9">
      {event && (
        <div key={event.id} className="absolute inset-0 -z-20">
          <EventBanner event={event} alt="" className="stage-photo-auth" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-panel via-midnight/35 to-midnight/25 md:from-midnight md:via-transparent md:to-midnight/45" />
      <Logo variant="symbol" />
      {count > 1 && <SlidePlayback paused={paused} setPaused={setPaused} />}
      {event && (
        <div key={'caption-' + event.id} className="absolute inset-x-9 bottom-9 hidden md:block motion-safe:animate-enter">
          <p className="eyebrow">Konser pilihan</p>
          <p className="mt-3 font-display text-[clamp(2rem,4.1vw,3.75rem)] leading-none tracking-tight wrap-anywhere">
            <ConcertName title={event.title} />
          </p>
          <time className="mt-4 block text-sm text-ivory" dateTime={event.start_at}>
            {formatDateTime(event.start_at)}
          </time>
        </div>
      )}
    </div>
  )
}

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="shell flex min-h-[calc(100dvh-11rem)] items-center justify-center py-6 sm:py-10">
      <div className="card grid w-full max-w-5xl overflow-hidden border-accent/25 shadow-2xl motion-safe:animate-enter md:grid-cols-[0.9fr_1.1fr] lg:grid-cols-2">
        <AuthArt />
        <div className="min-w-0 self-center px-5 pt-1 pb-7 sm:px-10 sm:pb-9 md:py-10 lg:px-14">
          <h1 className="section-title text-balance">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-5 text-center text-sm text-muted">{footer}</p>
        </div>
      </div>
    </div>
  )
}

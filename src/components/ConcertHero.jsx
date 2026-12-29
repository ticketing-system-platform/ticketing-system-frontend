import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import useConcertRotation from '../lib/useConcertRotation'
import { ConcertName, SlidePlayback } from './ConcertSlides'
import { ticketOffer } from '../lib/concerts'
import { formatDateTime, formatRupiah } from '../lib/format'

function TicketAction({ event, onFocus }) {
  const { price, status } = ticketOffer(event)

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:mt-7 sm:gap-x-6">
      <Link
        to={`/events/${event.slug}`}
        onFocus={onFocus}
        className="stage-cta btn btn-primary group min-h-12 rounded-full px-5 sm:min-h-14 sm:px-7 sm:text-base"
      >
        {price === null ? 'Lihat detail' : 'Pilih tiket'}
        <ArrowUpRight className="size-5 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
      </Link>
      <p className="border-l border-ivory/35 pl-4 text-left font-ui text-xs text-ivory/90 sm:pl-6">
        {status}
        {price !== null && (
          <strong className="mt-0.5 block text-base text-ink sm:text-lg">
            {formatRupiah(price)}
          </strong>
        )}
      </p>
    </div>
  )
}

function Backdrop({ src }) {
  const [failed, setFailed] = useState(false)

  return src && !failed ? (
    <img
      className="stage-photo"
      src={src}
      alt=""
      fetchPriority="high"
      decoding="async"
      onError={() => setFailed(true)}
    />
  ) : (
    <div className="stage-monogram" aria-hidden="true" />
  )
}

export default function ConcertHero() {
  const { event, count, index, frame, move, paused, setPaused } = useConcertRotation()
  const touch = useRef(null)
  const summary = event.description?.trim().split(/(?<=[.!?])\s+|\n/)[0]

  function handleKey(event) {
    if (count < 2 || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  function startSwipe(event) {
    touch.current = event.touches.length === 1 ? event.touches[0] : null
  }

  function finishSwipe(event) {
    const start = touch.current
    touch.current = null
    if (!start || count < 2) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    const dy = end.clientY - start.clientY
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1)
  }

  return (
    <section
      ref={frame}
      aria-label="Konser pilihan"
      aria-roledescription={count > 1 ? 'karusel' : undefined}
      className="stage"
      onKeyDown={handleKey}
      onTouchStart={startSwipe}
      onTouchEnd={finishSwipe}
    >
      <Backdrop key={event.banner_url} src={event.banner_url} />
      <div className="shell stage-inner">
        <div className="stage-copy">
          <p className="eyebrow">Konser pilihan</p>
          <div aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
            <div key={event.id} className="motion-safe:animate-enter">
              <span className="sr-only">{index + 1} dari {count}</span>
              <h1 className={event.title.length > 22 ? 'stage-title stage-title-long' : 'stage-title'}>
                <ConcertName title={event.title} />
              </h1>
              {summary && <p className="stage-summary"><span>{summary}</span></p>}
              <div className="stage-meta">
                <p>
                  <CalendarDays className="mt-0.5 size-[1.125rem] shrink-0 text-accent" />
                  <time dateTime={event.start_at}>{formatDateTime(event.start_at)}</time>
                </p>
                <p>
                  <MapPin className="mt-0.5 size-[1.125rem] shrink-0 text-accent" />
                  <span>{event.venue}</span>
                </p>
              </div>
            </div>
            <TicketAction event={event} onFocus={() => setPaused(true)} />
          </div>
        </div>

        {count > 1 && (
          <div className="stage-controls">
            <button type="button" aria-label="Konser sebelumnya" onClick={() => move(-1)}>
              <ArrowLeft className="size-5" />
            </button>
            <div className="stage-count" aria-hidden="true">
              <span className="font-bold text-accent">{String(index + 1).padStart(2, '0')}</span>
              <span className="h-px flex-1 bg-ivory/30">
                <span
                  className="block h-full origin-left bg-accent transition-transform duration-500"
                  style={{ transform: `scaleX(${(index + 1) / count})` }}
                />
              </span>
              {String(count).padStart(2, '0')}
            </div>
            <SlidePlayback paused={paused} setPaused={setPaused} />
            <button type="button" aria-label="Konser berikutnya" onClick={() => move(1)}>
              <ArrowRight className="size-5" />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

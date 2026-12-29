import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../lib/api'
import { BookingEmpty } from './Booking'
import PageLoader from './Loading'

export default function BookingList({ title, endpoint, empty, filters, statusOf, children }) {
  const [records, setRecords] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const controller = new AbortController()
    api.get(endpoint, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRecords(data.data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [endpoint, attempt])

  function retry() {
    setFailed(false)
    setAttempt((value) => value + 1)
  }

  if (!records && !failed) return <PageLoader />

  const counts = new Map([['all', records?.length]])
  for (const record of records ?? []) {
    const key = statusOf(record)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return (
    <div className="booking">
      <header className="booking-head">
        <h1>{title} <em>Saya</em></h1>
      </header>

      {failed ? (
        <div className="card px-5 py-12 text-center">
          <p role="alert">Data gagal dimuat. Periksa koneksi Anda.</p>
          <button type="button" onClick={retry} className="btn btn-secondary mt-5 rounded-full">
            <RefreshCw className="size-4" /> Coba lagi
          </button>
        </div>
      ) : !records.length ? (
        <BookingEmpty {...empty} />
      ) : (
        <>
          {counts.size > 2 && (
            <div className="booking-filter" role="group" aria-label={'Filter ' + title.toLowerCase()}>
              {Object.entries({ all: 'Semua', ...filters }).map(([key, label]) =>
                counts.has(key) && (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={filter === key}
                    onClick={() => setFilter(key)}
                  >
                    {label} <span>{counts.get(key)}</span>
                  </button>
                ),
              )}
            </div>
          )}
          {children(filter === 'all' ? records : records.filter((record) => statusOf(record) === filter))}
        </>
      )}
    </div>
  )
}

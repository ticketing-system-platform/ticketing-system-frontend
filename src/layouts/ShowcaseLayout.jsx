import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import api from '../lib/api'
import { cachedEvents, cacheEvents } from '../lib/eventCache'

// Pertahankan konser yang sedang tampil saat berpindah antara beranda, masuk, dan daftar.
export default function ShowcaseLayout() {
  const [events, setEvents] = useState(cachedEvents)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/events', { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return
        cacheEvents(res.data.data)
        setEvents(res.data.data)
        // Siapkan halaman detail supaya klik pertama tidak menunggu unduhan
        import('../pages/EventDetail').catch(() => {})
      })
      .catch(() => {
        if (!controller.signal.aborted && !cachedEvents()) setError(true)
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setError(false)
    setAttempt((value) => value + 1)
  }

  return <Outlet context={{ events, error, retry, index, setIndex, paused, setPaused }} />
}

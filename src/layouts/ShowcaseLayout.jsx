import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import api from '../lib/api'

// Pertahankan konser yang sedang tampil saat berpindah antara beranda, masuk, dan daftar.
export default function ShowcaseLayout() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/events', { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setEvents(res.data.data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setError(false)
    setAttempt((value) => value + 1)
  }

  return <Outlet context={{ events, error, retry, index, setIndex, paused, setPaused }} />
}

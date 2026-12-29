import { useEffect, useRef } from 'react'
import { useOutletContext } from 'react-router'

const SLIDE_MS = 7000

export default function useConcertRotation() {
  const { events, index, setIndex, paused, setPaused } = useOutletContext()
  const frame = useRef(null)
  const count = events?.length ?? 0
  const nextPhoto = count > 1 ? events[(index + 1) % count].banner_url : null

  useEffect(() => {
    if (count < 2 || paused) return
    let timer
    let visible = false
    function schedule() {
      clearTimeout(timer)
      if (!visible || document.hidden) return
      timer = setTimeout(() => setIndex((index + 1) % count), SLIDE_MS)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(frame.current)
    document.addEventListener('visibilitychange', schedule)
    if (nextPhoto) {
      const image = new Image()
      image.fetchPriority = 'low'
      image.src = nextPhoto
    }
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [count, index, nextPhoto, paused, setIndex])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => { if (preference.matches) setPaused(true) }
    preference.addEventListener('change', stop)
    return () => preference.removeEventListener('change', stop)
  }, [setPaused])

  function move(step) {
    setIndex((current) => (current + step + count) % count)
  }

  return { frame, event: events?.[index], index, count, paused, setPaused, move }
}

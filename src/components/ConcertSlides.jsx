import { Pause, Play } from 'lucide-react'

export function SlidePlayback({ paused, setPaused }) {
  return (
    <button
      type="button"
      className="stage-play"
      aria-label={paused ? 'Putar otomatis' : 'Jeda pergantian otomatis'}
      onClick={() => setPaused((value) => !value)}
    >
      {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
    </button>
  )
}

export function ConcertName({ title }) {
  const middle = title.length / 2
  const before = title.lastIndexOf(' ', middle)
  const after = title.indexOf(' ', middle)
  const split = before < 0 || (after >= 0 && after - middle < middle - before) ? after : before
  if (split < 0) return title
  return <>{title.slice(0, split)} <em className="block text-accent">{title.slice(split + 1)}</em></>
}

import { Bell, ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import api from '../lib/api'
import { formatDateTime, formatRupiah } from '../lib/format'

function reminders(orders, favorites, now) {
  const messages = new Map()
  for (const order of orders) {
    if (order.status === 'pending') {
      const minutes = Math.ceil((Date.parse(order.expires_at) - now) / 60000)
      messages.set(order.order_code, {
        to: '/orders/' + order.order_code, title: order.order_code,
        text: minutes > 0
          ? 'Sisa waktu pembayaran ' + minutes + ' menit · ' + formatRupiah(order.total)
          : 'Batas pembayaran telah lewat. Periksa status pesanan.',
      })
    }
    if (order.status === 'paid') {
      for (const item of order.items) {
        const event = item.ticket_type.event
        const remaining = Date.parse(event.start_at) - now
        if (remaining >= 0 && remaining <= 7 * 86400000) {
          messages.set('show-' + event.id, {
            to: '/my-tickets', title: event.title,
            text: 'Siapkan e-tiket Anda · ' + formatDateTime(event.start_at) + ' · ' + event.venue,
          })
        }
      }
    }
  }
  for (const event of favorites) {
    if (Date.parse(event.start_at) <= now) continue
    const left = event.ticket_types.reduce((total, type) => total + type.remaining, 0)
    const availability = left === 0 ? 'Tiket habis' : left <= 10 ? 'Tersisa ' + left + ' tiket' : 'Tiket tersedia'
    messages.set('favorite-' + event.id, {
      to: '/events/' + event.slug, title: event.title,
      text: 'Favorit · ' + availability + ' · ' + formatDateTime(event.start_at),
    })
  }
  return [...messages.values()]
}

export default function Reminders({ user, events }) {
  const [updates, setUpdates] = useState([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    let timer
    let busy = false
    let initial = true
    async function refresh() {
      clearTimeout(timer)
      if (document.hidden || busy) return
      busy = true
      try {
        const [orders, shows] = await Promise.all([
          api.get('/orders', options),
          !initial && user.favorites?.length ? api.get('/events', options) : null,
        ])
        if (controller.signal.aborted) return
        initial = false
        const favorites = (shows?.data.data ?? events).filter((event) => user.favorites?.includes(event.id))
        setUpdates(reminders(orders.data.data, favorites, Date.now()))
        setFailed(false)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      } finally {
        busy = false
        if (!controller.signal.aborted && !document.hidden) timer = setTimeout(refresh, 60000)
      }
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      controller.abort()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [user, events])

  if (!updates.length && !failed) return null
  return (
    <div className="shell mt-4">
      <details className="group card border-accent/30">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-sm">
          <Bell className="size-5 shrink-0 text-accent" />
          <span aria-live="polite" className="min-w-0 flex-1 wrap-anywhere">
            {failed ? 'Pengingat gagal diperbarui. Situs akan mencoba lagi.' : updates.length + ' pengingat · ' + updates[0].title + ' · ' + updates[0].text}
          </span>
          <ChevronDown className="size-4 shrink-0 group-open:rotate-180" />
        </summary>
        <div className="grid divide-y divide-rule border-t border-rule px-5">
          {updates.map(({ to, title, text }) => (
            <Link key={title + text} to={to} className="py-4 text-sm text-muted hover:text-ink">
              <strong className="mb-1 block text-accent">{title}</strong>{text}
            </Link>
          ))}
          <Link to="/profile" className="text-link py-4 text-sm">Atur pengingat</Link>
        </div>
      </details>
    </div>
  )
}

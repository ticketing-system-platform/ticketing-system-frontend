import {
  Bell, CalendarDays, ExternalLink, LayoutDashboard, LogOut, Menu,
  PanelLeftClose, PanelLeftOpen, Receipt, ScanLine, Tags, X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import Alert from '../components/Alert'
import Logo from '../components/Logo'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { formatRupiah } from '../lib/format'
import '../admin.css'

const menu = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/events', label: 'Event', icon: CalendarDays },
  { to: '/admin/ticket-types', label: 'Jenis Tiket', icon: Tags },
  { to: '/admin/orders', label: 'Transaksi', icon: Receipt },
  { to: '/admin/scanner', label: 'Scan Check-in', icon: ScanLine },
]

function Activity({ stats, error }) {
  const panel = useRef(null)

  useEffect(() => {
    function close(e) {
      if (panel.current?.open && !panel.current.contains(e.target)) panel.current.open = false
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [])

  return (
    <details className="relative" ref={panel} onKeyDown={(e) => {
      if (e.key === 'Escape') {
        panel.current.open = false
        panel.current.querySelector('summary').focus()
      }
    }}>
      <summary aria-label="Aktivitas admin" className="admin-bell">
        <Bell className="size-5" />
        {stats?.pending_orders > 0 && <span className="rounded-full bg-accent px-1.5 text-xs text-on-accent">{stats.pending_orders}</span>}
      </summary>
      <div className="card absolute top-full right-0 z-30 mt-3 max-h-[75dvh] w-[min(21rem,90vw)] overflow-auto p-5 shadow-2xl">
        <h2 className="card-title">Aktivitas terbaru</h2>
        {error && <p role="alert" className="text-negative">Aktivitas gagal diperbarui.</p>}
        {stats && (
          <>
            <p className="my-3 text-sm text-muted">{stats.pending_orders} menunggu pembayaran · {stats.tickets_checked_in} check-in</p>
            {stats.recent_orders.map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-rule py-3 text-xs">
                <span>{order.order_code}<br />{formatRupiah(order.total)}</span>
                <StatusBadge status={order.status} />
              </div>
            ))}
            {!stats.recent_orders.length && <p className="text-sm text-muted">Belum ada transaksi.</p>}
            <Link to="/admin/orders" className="text-link mt-4 block text-sm">Lihat transaksi</Link>
          </>
        )}
      </div>
    </details>
  )
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [small, setSmall] = useState(() => localStorage.getItem('admin-compact') === 'true')
  const [open, setOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const toggle = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    let timer
    async function refresh() {
      try {
        if (document.hidden) return
        const res = await api.get('/admin/stats', { signal: controller.signal })
        if (!controller.signal.aborted) {
          setStats(res.data.data)
          setError(false)
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 60000)
      }
    }
    refresh()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [pathname, attempt])

  function collapse() {
    localStorage.setItem('admin-compact', String(!small))
    setSmall(!small)
  }

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="concert-theme admin" data-compact={small}>
      <aside className="admin-side" data-open={open} onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false)
          toggle.current.focus()
        }
      }}>
        <div className="admin-brand">
          <Logo variant="compact" />
          <div className="flex items-center gap-1 lg:hidden">
            <button onClick={handleLogout} className="btn btn-icon btn-ghost" title="Keluar"><LogOut className="size-5" /></button>
            <button className="btn btn-icon btn-secondary" aria-label="Menu admin" aria-controls="admin-menu"
              ref={toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <nav className="admin-links" id="admin-menu" aria-label="Panel admin">
          {menu.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} title={label} aria-label={label} onClick={() => setOpen(false)}>
              <Icon /><span>{label}</span>
            </NavLink>
          ))}
          <Link to="/" title="Lihat Website" aria-label="Lihat Website" className="mt-auto">
            <ExternalLink /><span>Lihat Website</span>
          </Link>
          <button className="hidden lg:flex" onClick={handleLogout} title="Keluar" aria-label="Keluar">
            <LogOut /><span>Keluar</span>
          </button>
        </nav>
      </aside>
      <div className="admin-work">
        <header className="admin-top">
          <button onClick={collapse} className="btn btn-icon btn-secondary hidden lg:inline-flex"
            aria-label={small ? 'Perluas sidebar' : 'Ciutkan sidebar'} aria-expanded={!small} aria-controls="admin-menu">
            {small ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </button>
          <p className="eyebrow">Panel admin</p>
          <span className="ml-auto min-w-0 truncate font-ui text-sm font-bold">{user.name}</span>
          <Activity key={pathname} stats={stats} error={error} />
        </header>
        <main className="mx-auto max-w-7xl py-6 sm:py-9">
          {user.is_demo && (
            <div className="mb-6">
              <Alert>
                <strong>Mode demo.</strong> Pesanan dan pelanggannya hanya contoh. Semua halaman dan formulir boleh
                dicoba, tetapi perubahannya tidak disimpan. Email pelanggan disamarkan.
              </Alert>
            </div>
          )}
          <Outlet context={{ stats, error, refresh: () => setAttempt((n) => n + 1) }} />
        </main>
      </div>
    </div>
  )
}

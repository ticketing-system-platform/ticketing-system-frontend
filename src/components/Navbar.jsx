import {
  ArrowUpRight,
  CalendarDays,
  ConciergeBell,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Ticket,
  UserRound,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

const links = [
  { to: '/#konser', label: 'Jelajahi Event', icon: CalendarDays },
  { to: '/asisten', label: 'Asisten konser', icon: ConciergeBell },
  { to: '/my-tickets', label: 'Tiket Saya', icon: Ticket },
  { to: '/orders', label: 'Pesanan Saya', icon: ReceiptText },
]
const dashboard = { to: '/admin', label: 'Panel Admin', icon: LayoutDashboard }

export default function Navbar() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const nav = useRef(null)
  const toggle = useRef(null)
  const linksForAccount = user ? [...links, { to: '/profile', label: 'Profil & Favorit', icon: UserRound }] : links
  const items = user?.role === 'admin' ? [...linksForAccount, dashboard] : linksForAccount

  useEffect(() => {
    if (!open) return

    function closeOutside(event) {
      if (!nav.current?.contains(event.target)) setOpen(false)
    }

    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus({ preventScroll: true })
    }

    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/login')
  }

  return (
    <header className="site-header">
      <nav aria-label="Utama" ref={nav} className="site-nav">
        <button
          ref={toggle}
          type="button"
          className="nav-toggle"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
          aria-controls={open ? 'site-menu' : undefined}
          onClick={() => setOpen(!open)}
        >
          <span className="nav-lines" aria-hidden="true" />
          <span className="hidden sm:inline">{open ? 'Tutup' : 'Menu'}</span>
        </button>

        {open && (
          <div id="site-menu" className="nav-panel">
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link className="nav-item group" to={to}>
                    <Icon className="size-5 shrink-0 text-accent" />
                    {label}
                    <ArrowUpRight className="ml-auto size-4 text-muted group-hover:text-accent" />
                  </Link>
                </li>
              ))}
            </ul>
            {!loading && (
              <div className="mt-3 flex items-center gap-3 border-t border-rule pt-3 md:hidden">
                {user ? (
                  <>
                    <span className="min-w-0 flex-1 truncate pl-3 text-sm">{user.name}</span>
                    <button type="button" onClick={handleLogout} className="btn btn-ghost">
                      <LogOut className="size-4" /> Keluar
                    </button>
                  </>
                ) : (
                  <Link to="/login" className="btn btn-secondary w-full">
                    Masuk
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        <Logo variant="navbar" />

        <div className="nav-actions">
          {loading ? (
            <span className="size-11 animate-pulse rounded-full bg-subtle" role="status">
              <span className="sr-only">Memuat akun</span>
            </span>
          ) : user ? (
            <>
              <Link to="/profile" className="nav-link hidden min-w-0 truncate text-sm leading-[2.75rem] font-semibold lg:block">
                {user.name}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost btn-icon hidden md:inline-flex"
                aria-label="Keluar"
                title="Keluar"
              >
                <LogOut className="size-4" />
              </button>
              <Link to="/my-tickets" className="nav-cta" aria-label="Tiket Saya">
                <Ticket className="size-5" />
                <span className="hidden sm:inline">Tiket Saya</span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/#konser" className="nav-link hidden lg:inline-flex">
                Konser
              </Link>
              <Link to="/login" className="nav-link hidden md:inline-flex">
                Masuk
              </Link>
              <Link to="/register" className="nav-cta group">
                Daftar
                <ArrowUpRight className="hidden size-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 sm:block" />
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

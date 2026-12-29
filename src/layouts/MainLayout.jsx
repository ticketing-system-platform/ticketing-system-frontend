import { ArrowUp } from 'lucide-react'
import { Suspense, useLayoutEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import PageLoader from '../components/Loading'
import Navbar from '../components/Navbar'

export default function MainLayout() {
  const location = useLocation()
  const navigation = useNavigationType()

  useLayoutEffect(() => {
    if (location.hash === '#konser') {
      const catalog = document.getElementById('konser')
      if (!catalog?.contains(document.activeElement)) catalog?.focus({ preventScroll: true })
      catalog?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    } else if (navigation !== 'POP') {
      window.scrollTo(0, 0)
    }
  }, [location, navigation])

  return (
    <div id="atas" className="concert-theme flex min-h-dvh flex-col bg-canvas text-ink">
      <Navbar key={location.key} />

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-rule">
        <div className="shell flex flex-col items-center gap-3 py-6 text-center text-sm text-muted md:flex-row md:justify-between">
          <p className="font-ui text-ink">© 2027 TiketEvent</p>
          <a href="#atas" className="nav-link inline-flex gap-2">
            Kembali ke atas <ArrowUp className="size-4 text-accent" />
          </a>
        </div>
      </footer>
    </div>
  )
}

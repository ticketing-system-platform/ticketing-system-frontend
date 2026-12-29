import { lazy, Suspense } from 'react'
import { useAuth } from '../context/AuthContext'
import { useOutletContext, useSearchParams } from 'react-router'
import ConcertCatalog from '../components/ConcertCatalog'
import ConcertHero from '../components/ConcertHero'

const Reminders = lazy(() => import('../components/Reminders'))

export default function Home() {
  const { user } = useAuth()
  const { events, error, retry } = useOutletContext()
  const [params] = useSearchParams()
  const search = params.get('search')?.trim() ?? ''

  return (
    <>
      {!search && !events && !error && (
        <div className="stage" aria-hidden="true">
          <div className="shell stage-inner animate-pulse">
            <div className="stage-copy flex flex-col items-center">
              <div className="h-3 w-36 rounded bg-subtle" />
              <div className="my-6 h-28 w-4/5 rounded-panel bg-subtle md:h-44" />
              <div className="h-5 w-2/3 rounded bg-subtle" />
              <div className="mt-6 h-12 w-40 rounded-full bg-subtle" />
            </div>
          </div>
        </div>
      )}
      {!search && events?.length > 0 && <ConcertHero />}

      {!search && user?.reminders_enabled && events && (
        <Suspense fallback={null}>
          <Reminders key={user.id} user={user} events={events} />
        </Suspense>
      )}

      <ConcertCatalog
        events={events}
        error={error}
        onRetry={retry}
        search={search}
        genre={params.get('genre')?.toLowerCase() ?? ''}
        order={params.get('urut') ?? ''}
      />
    </>
  )
}

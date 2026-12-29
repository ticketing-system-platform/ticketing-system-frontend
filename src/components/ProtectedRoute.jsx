import { WifiOff } from 'lucide-react'
import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router'
import { useAuth } from '../context/AuthContext'
import EmptyState from './EmptyState'
import PageLoader from './Loading'
import VerifyEmailNotice from './VerifyEmailNotice'

/**
 * Pembungkus route yang wajib login.
 * <Route element={<ProtectedRoute />}>             -> wajib login
 * <Route element={<ProtectedRoute role="admin" />}> -> wajib login sebagai admin
 */
export default function ProtectedRoute({ role }) {
  const { user, loading, sessionError, retrySession } = useAuth()
  const location = useLocation()
  const context = useOutletContext()

  if (loading) return <PageLoader />

  if (!user && sessionError) {
    return (
      <div className="concert-theme bg-canvas text-ink">
        <div className="shell max-w-xl py-section">
          <EmptyState
            icon={WifiOff}
            title="Server belum bisa dihubungi"
            description="Anda masih masuk ke akun ini. Periksa koneksi Anda, lalu coba lagi."
            action={<button type="button" className="btn btn-primary" onClick={retrySession}>Coba lagi</button>}
          />
        </div>
      </div>
    )
  }

  if (!user) {
    // Simpan halaman asal agar setelah login bisa kembali ke sini
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && user.role !== role) {
    return <Navigate to="/" replace />
  }

  // Outlet = tempat halaman anak (child route) ditampilkan
  return (
    <>
      {!role && <VerifyEmailNotice />}
      <Outlet context={context} />
    </>
  )
}

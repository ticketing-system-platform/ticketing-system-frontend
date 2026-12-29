import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import { Spinner } from '../components/Loading'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../lib/api'

export default function VerifyEmail() {
  const { user, loading, verifyEmail } = useAuth()
  const { id, hash } = useParams()
  const { search } = useLocation()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)

  // Tunggu sesi selesai dimuat, supaya status barunya tidak tertimpa data lama
  useEffect(() => {
    if (loading) return
    let active = true
    verifyEmail(id, hash, search)
      .then((message) => active && setResult({ type: 'success', message }))
      .catch((error) => active && setResult({
        type: 'error',
        message: getErrorMessage(error),
        // Tautan yang ditolak tidak akan berhasil bila dicoba lagi
        retry: error.response?.status !== 403,
      }))
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, id, hash, search, attempt])

  return (
    <AuthCard
      title={<>Verifikasi <em className="text-accent">email</em></>}
      subtitle="Memastikan konfirmasi pembayaran dan e-tiket sampai ke alamat Anda."
      footer={user
        ? <Link to="/profile" className="text-link">Buka profil</Link>
        : <Link to="/login" className="text-link">Masuk ke akun</Link>}
    >
      {!result ? (
        <p role="status" className="flex items-center gap-3 text-sm text-muted"><Spinner /> Memeriksa tautan…</p>
      ) : (
        <div className="space-y-4">
          <Alert type={result.type}>{result.message}</Alert>
          {result.retry && (
            <button
              type="button"
              className="btn btn-secondary w-full rounded-full"
              onClick={() => {
                setResult(null)
                setAttempt((value) => value + 1)
              }}
            >
              Coba lagi
            </button>
          )}
          {result.type === 'error' && !result.retry && (
            <p className="text-sm leading-relaxed text-muted">
              Tautan baru bisa diminta dari halaman profil setelah Anda masuk.
            </p>
          )}
          {result.type === 'success' && (
            <Link to="/#konser" className="btn btn-primary min-h-12 w-full rounded-full">Jelajahi konser</Link>
          )}
        </div>
      )}
    </AuthCard>
  )
}

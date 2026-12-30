import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import AuthField from '../components/AuthField'
import { Spinner } from '../components/Loading'
import { useAuth } from '../context/AuthContext'
import api, { getErrorMessage, getFieldErrors } from '../lib/api'

const demoAccounts = [
  { label: 'User', email: 'budi@tiket.test' },
  { label: 'Admin', email: 'admin@tiket.test' },
]

export default function Login() {
  const { user, login } = useAuth()
  const { state } = useLocation()
  const [editing, setEditing] = useState(false)

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showDemo, setShowDemo] = useState(import.meta.env.DEV)

  // Di situs live, tombol akun demo hanya ada jika backend sudah membatasi akun itu (DEMO_MODE)
  useEffect(() => {
    if (import.meta.env.DEV) return
    const controller = new AbortController()
    api
      .get('/demo', { signal: controller.signal })
      .then((res) => setShowDemo(res.data.data.enabled))
      .catch(() => {}) // tanpa tombol, login biasa tetap bisa dipakai
    return () => controller.abort()
  }, [])

  if (user) {
    const destination = state?.from ?? (user.role === 'admin' ? '/admin' : '/')
    return <Navigate to={destination} state={state?.from?.state} replace />
  }

  function handleChange(e) {
    // Abaikan isian otomatis sebelum pengguna mulai berinteraksi dengan formulir.
    if (!editing && e.target !== document.activeElement) return
    const { name, value } = e.target
    setMessage('')
    setErrors((current) => ({ ...current, [name]: undefined }))
    setForm((current) => ({ ...current, [name]: value }))
  }

  function chooseDemo(email) {
    setEditing(true)
    setMessage('')
    setErrors({})
    setForm({ email, password: 'password' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setMessage('')

    try {
      await login(form.email, form.password)
    } catch (error) {
      const fields = getFieldErrors(error)
      setErrors(fields)
      if (!fields.email && !fields.password) setMessage(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={<>Selamat <em className="text-accent">datang</em></>}
      subtitle={state?.from?.state?.ticketSelection
        ? 'Masuk untuk melanjutkan pemesanan. Pilihan tiket Anda tersimpan.'
        : 'Masuk untuk memesan tiket dan melihat koleksi Anda.'}
      footer={
        <>
          Belum punya akun?{' '}
          <Link to="/register" state={state} className="text-link">
            Daftar sekarang
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        onFocusCapture={() => setEditing(true)}
        onPointerDownCapture={() => setEditing(true)}
        className="space-y-4"
      >
        {message ? <Alert type="error">{message}</Alert> : <Alert type="success">{state?.notice}</Alert>}

        <AuthField
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoComplete="off"
          placeholder="nama@email.com"
          required
        />
        <AuthField
          label="Kata sandi"
          name="password"
          type="password"
          autoComplete="off"
          readOnly={!editing}
          error={errors.password}
          value={form.password}
          onChange={handleChange}
          placeholder="••••••••"
          required
        />
        <p className="text-right text-sm">
          <Link to="/lupa-kata-sandi" state={{ email: form.email }} className="text-link">Lupa kata sandi?</Link>
        </p>

        <button type="submit" disabled={submitting} className="btn btn-primary mt-1 min-h-12 w-full rounded-full">
          Masuk {submitting ? <Spinner /> : <ArrowRight className="size-4" />}
        </button>
      </form>

      {showDemo && (
        <div className="mt-6 border-t border-rule pt-5">
          <p className="text-center font-ui text-xs font-semibold text-muted">
            {import.meta.env.DEV ? 'Akun pengembangan' : 'Coba akun demo: pilih salah satu, lalu tekan Masuk'}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {demoAccounts.map(({ label, email }) => (
              <button
                key={email}
                type="button"
                disabled={submitting}
                onClick={() => chooseDemo(email)}
                className="btn btn-secondary"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthCard>
  )
}

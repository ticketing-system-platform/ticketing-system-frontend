import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import AuthField from '../components/AuthField'
import { Spinner } from '../components/Loading'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../lib/api'

const brokenLink = 'Tautan tidak lengkap. Buka kembali tautan dari email, atau minta tautan baru.'

export default function ResetPassword() {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  // Token berada setelah tanda # supaya tidak ikut terkirim ke server web
  const link = new URLSearchParams(useLocation().hash.slice(1))
  const token = link.get('token')
  const email = link.get('email')

  const [form, setForm] = useState({ password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setMessage('')
    setErrors((current) => ({ ...current, [name]: undefined }))
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setMessage('')

    try {
      const notice = await resetPassword({ ...form, token, email })
      navigate('/login', { replace: true, state: { notice } })
    } catch (error) {
      const fields = getFieldErrors(error)
      setErrors(fields)
      if (!fields.password) setMessage(fields.token?.[0] ?? getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={<>Kata sandi <em className="text-accent">baru</em></>}
      subtitle={token && email
        ? <>Untuk akun <span className="text-ink wrap-anywhere">{email}</span>. Semua perangkat akan keluar setelah kata sandi diganti.</>
        : 'Tautan ini hanya bisa dibuka dari email.'}
      footer={<Link to="/lupa-kata-sandi" state={{ email }} className="text-link">Minta tautan baru</Link>}
    >
      {!token || !email ? <Alert type="error">{brokenLink}</Alert> : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {message && <Alert type="error">{message}</Alert>}
          <AuthField
            label="Kata sandi baru"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            placeholder="Minimal 8 karakter"
            required
          />
          <AuthField
            label="Konfirmasi kata sandi baru"
            name="password_confirmation"
            type="password"
            value={form.password_confirmation}
            onChange={handleChange}
            error={errors.password_confirmation}
            placeholder="Ketik ulang kata sandi"
            required
          />
          <button type="submit" disabled={submitting} className="btn btn-primary mt-1 min-h-12 w-full rounded-full">
            Simpan kata sandi {submitting ? <Spinner /> : <ArrowRight className="size-4" />}
          </button>
        </form>
      )}
    </AuthCard>
  )
}

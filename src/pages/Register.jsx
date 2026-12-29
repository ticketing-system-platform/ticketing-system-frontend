import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import Alert from '../components/Alert'
import AuthField from '../components/AuthField'
import AuthCard from '../components/AuthCard'
import { Spinner } from '../components/Loading'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../lib/api'

export default function Register() {
  const { user, register } = useAuth()
  const { state } = useLocation()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={state?.from ?? '/'} state={state?.from?.state} replace />

  function handleChange(e) {
    const { name, value } = e.target
    setMessage('')
    setErrors((current) => ({ ...current, [name]: undefined }))
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setMessage('')
    setErrors({})

    try {
      await register(form)
    } catch (error) {
      const fields = getFieldErrors(error)
      setErrors(fields)
      if (!Object.keys(fields).length) setMessage(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={<>Buat akun <em className="text-accent">baru</em></>}
      subtitle="Daftar untuk menyimpan pesanan dan e-tiket Anda."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link to="/login" state={state} className="text-link">
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && <Alert type="error">{message}</Alert>}
        <AuthField
          label="Nama lengkap"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="Nama sesuai identitas"
        />
        <AuthField
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="nama@email.com"
        />
        <AuthField
          label="Kata sandi"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          placeholder="Minimal 8 karakter"
        />
        <AuthField
          label="Konfirmasi kata sandi"
          name="password_confirmation"
          type="password"
          value={form.password_confirmation}
          onChange={handleChange}
          error={errors.password_confirmation}
          placeholder="Ketik ulang kata sandi"
        />

        <button type="submit" disabled={submitting} className="btn btn-primary mt-1 min-h-12 w-full rounded-full">
          Daftar {submitting ? <Spinner /> : <ArrowRight className="size-4" />}
        </button>
      </form>
    </AuthCard>
  )
}

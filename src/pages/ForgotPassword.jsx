import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import AuthField from '../components/AuthField'
import { Spinner } from '../components/Loading'
import api, { getErrorMessage, getFieldErrors } from '../lib/api'

export default function ForgotPassword() {
  const { state } = useLocation()
  const [email, setEmail] = useState(state?.email ?? '')
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setFeedback(null)

    try {
      const res = await api.post('/forgot-password', { email })
      setFeedback({ type: 'success', message: res.data.message })
    } catch (error) {
      const fields = getFieldErrors(error)
      setErrors(fields)
      if (!fields.email) setFeedback({ type: 'error', message: getErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={<>Lupa kata <em className="text-accent">sandi</em></>}
      subtitle="Masukkan email akun Anda. Kami kirimkan tautan untuk membuat kata sandi baru."
      footer={<Link to="/login" className="text-link">Kembali ke halaman masuk</Link>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {feedback && <Alert type={feedback.type}>{feedback.message}</Alert>}
        <AuthField
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setErrors({})
            setFeedback(null)
          }}
          error={errors.email}
          placeholder="nama@email.com"
          required
        />
        <button type="submit" disabled={submitting} className="btn btn-primary mt-1 min-h-12 w-full rounded-full">
          Kirim tautan {submitting ? <Spinner /> : <ArrowRight className="size-4" />}
        </button>
      </form>
    </AuthCard>
  )
}

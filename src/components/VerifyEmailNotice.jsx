import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../lib/api'
import Alert from './Alert'
import { Spinner } from './Loading'

// Pengingat saja: akun yang belum terverifikasi tetap bisa membeli tiket.
export default function VerifyEmailNotice() {
  const { user, resendVerification } = useAuth()
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState(null)

  async function resend() {
    setSending(true)
    setFeedback(null)
    try {
      setFeedback({ type: 'success', message: await resendVerification() })
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error) })
    } finally {
      setSending(false)
    }
  }

  if (user.email_verified !== false) return null

  return (
    <div className="mx-auto w-full max-w-[calc(66rem+2*var(--spacing-gutter))] px-gutter pt-6">
      <Alert type={feedback?.type ?? 'warning'}>
        {feedback?.message ?? <>E-tiket dikirim ke <strong>{user.email}</strong>, tetapi alamat ini belum diverifikasi.</>}{' '}
        {feedback?.type !== 'success' && (
          <button type="button" className="text-link inline-flex items-center gap-2" disabled={sending} onClick={resend}>
            Kirim email verifikasi {sending && <Spinner />}
          </button>
        )}
      </Alert>
    </div>
  )
}

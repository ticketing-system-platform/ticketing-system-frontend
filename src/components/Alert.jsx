import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { useEffect, useRef } from 'react'

const styles = {
  error: { box: 'text-negative', Icon: CircleAlert },
  success: { box: 'text-positive', Icon: CircleCheck },
  info: { box: 'text-accent', Icon: Info },
  warning: { box: 'text-warning', Icon: CircleAlert },
}

// Kotak pesan. Contoh: <Alert type="error">Email salah</Alert>
// reveal: gulir ke pesan ini saat muncul, untuk halaman panjang yang tombolnya jauh di bawah
export default function Alert({ type = 'info', reveal = false, children }) {
  const notice = useRef(null)
  useEffect(() => {
    if (reveal) notice.current?.scrollIntoView({ block: 'nearest' })
  }, [reveal])

  if (!children) return null
  const { box, Icon } = styles[type] || styles.info

  return (
    <div ref={notice} role={type === 'error' ? 'alert' : 'status'} className={`notice scroll-my-6 ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  )
}

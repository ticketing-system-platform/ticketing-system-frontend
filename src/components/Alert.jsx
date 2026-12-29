import { CircleAlert, CircleCheck, Info } from 'lucide-react'

const styles = {
  error: { box: 'text-negative', Icon: CircleAlert },
  success: { box: 'text-positive', Icon: CircleCheck },
  info: { box: 'text-accent', Icon: Info },
  warning: { box: 'text-warning', Icon: CircleAlert },
}

// Kotak pesan. Contoh: <Alert type="error">Email salah</Alert>
export default function Alert({ type = 'info', children }) {
  if (!children) return null
  const { box, Icon } = styles[type] || styles.info

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`notice ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  )
}

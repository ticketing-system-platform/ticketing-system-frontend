import { Inbox } from 'lucide-react'

// Tampilan ketika data kosong
export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 rounded-panel bg-tint p-4 text-accent">
        <Icon className="size-7" />
      </div>
      <h3 className="font-ui text-lg font-bold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

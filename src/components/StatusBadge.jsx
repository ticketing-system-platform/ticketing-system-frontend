// Label status dengan warna. Warna selalu ditemani teks, tidak hanya warna saja.
const statuses = {
  pending: { label: 'Menunggu Bayar', className: 'text-warning' },
  paid: { label: 'Lunas', className: 'text-positive' },
  expired: { label: 'Kedaluwarsa', className: 'text-muted' },
  failed: { label: 'Gagal', className: 'text-negative' },
  refunded: { label: 'Dana Dikembalikan', className: 'text-muted' },
  needs_refund: { label: 'Perlu Refund', className: 'text-negative' },
  published: { label: 'Tayang', className: 'text-positive' },
  draft: { label: 'Draft', className: 'text-muted' },
}

export default function StatusBadge({ status }) {
  const { label, className } = statuses[status] ?? { label: status, className: 'text-muted' }

  return (
    <span className={`badge ${className}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}

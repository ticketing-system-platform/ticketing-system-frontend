import { ChevronLeft, ChevronRight, Receipt, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import EmptyState from '../../components/EmptyState'
import PageLoader from '../../components/Loading'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import api from '../../lib/api'
import { formatRupiah, formatShortDateTime } from '../../lib/format'

const tabs = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'paid', label: 'Lunas' },
  { value: 'expired', label: 'Kedaluwarsa' },
  { value: 'failed', label: 'Gagal' },
  { value: 'needs_refund', label: 'Perlu refund' },
  { value: 'refunded', label: 'Dikembalikan' },
]

export default function Orders() {
  const { user } = useAuth()
  const [error, setError] = useState(false)
  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState(null) // info pagination dari Laravel
  const [loading, setLoading] = useState(true)

  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/admin/orders', { params: { status, search, page }, signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return
        setError(false)
        setOrders(res.data.data)
        setMeta(res.data.meta)
      })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [status, search, page])

  function changeStatus(value) {
    setStatus(value)
    setPage(1) // kembali ke halaman 1 setiap filter berubah
  }

  function handleSearch(e) {
    e.preventDefault()
    setSearch(keyword)
    setPage(1)
  }

  if (loading) return <PageLoader />

  return (
    <>
      <PageHeader
        title="Transaksi"
        description="Semua order yang masuk beserta status pembayarannya."
      />

      {error && <p role="alert" className="notice mb-4 text-negative">Transaksi gagal diperbarui. Periksa koneksi Anda.</p>}
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1 rounded-xl bg-subtle p-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              aria-pressed={status === tab.value}
              onClick={() => changeStatus(tab.value)}
              className={`min-h-11 shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                status === tab.value
                  ? 'bg-accent text-on-accent shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative min-w-0 flex-1 xl:w-64">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              aria-label="Cari transaksi"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={user.is_demo ? 'Kode order / nama' : 'Kode order / nama / email'}
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Cari
          </button>
        </form>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Tidak ada transaksi"
          description="Coba ubah filter atau kata kunci."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-canvas text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Tiket</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {orders.map((order) => (
                  <tr key={order.id} className="align-top hover:bg-subtle/65">
                    <td data-label="Order" className="px-5 py-3 whitespace-nowrap">
                      <p className="font-mono font-medium text-ink">{order.order_code}</p>
                      <p className="text-xs text-muted">
                        {formatShortDateTime(order.created_at)}
                      </p>
                    </td>
                    <td data-label="Customer" className="px-5 py-3">
                      <p className="font-medium text-ink">{order.user.name}</p>
                      <p className="text-xs text-muted">{order.user.email}</p>
                    </td>
                    <td data-label="Tiket" className="px-5 py-3">
                      {order.items.map((item) => (
                        <p key={item.id} className="text-muted">
                          {item.qty}× {item.ticket_type.name}{' '}
                          <span className="text-xs text-muted">
                            · {item.ticket_type.event.title}
                          </span>
                        </p>
                      ))}
                    </td>
                    <td data-label="Total" className="px-5 py-3 text-right font-semibold whitespace-nowrap text-ink tabular-nums">
                      {formatRupiah(order.total)}
                    </td>
                    <td data-label="Status" className="px-5 py-3">
                      <StatusBadge status={order.status} />
                      {order.needs_refund && <div className="mt-2"><StatusBadge status="needs_refund" /></div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule px-5 py-3 text-sm">
            <p className="text-muted">
              {meta.from}–{meta.to} dari {meta.total} order
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="btn btn-secondary px-2.5 py-1.5"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-2 py-1.5 text-muted">
                {meta.current_page} / {meta.last_page}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= meta.last_page}
                className="btn btn-secondary px-2.5 py-1.5"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

import { Html5Qrcode } from 'html5-qrcode'
import { Camera, CameraOff, CircleCheck, CircleX, Keyboard, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeader from '../../components/PageHeader'
import api from '../../lib/api'
import { formatShortDateTime } from '../../lib/format'

// Tampilan hasil scan
const resultStyles = {
  success: { box: 'border-positive/40 bg-positive/10', text: 'text-positive', Icon: CircleCheck },
  used: { box: 'border-warning/40 bg-warning/10', text: 'text-warning', Icon: TriangleAlert },
  error: { box: 'border-negative/35 bg-negative/10', text: 'text-negative', Icon: CircleX },
}

// Tiket dianggap masih di depan kamera jika terbaca lagi dalam waktu ini (milidetik)
const STILL_VISIBLE = 1500

// Konser dengan jadwal terdekat dari sekarang menjadi pilihan awal
function byNearest(events) {
  const distance = (event) => Math.abs(Date.parse(event.start_at) - Date.now())
  return events
    .filter((event) => event.status === 'published' || event.tickets_sold > 0)
    .sort((a, b) => distance(a) - distance(b))
}

export default function Scanner() {
  const scannerRef = useRef(null) // instance Html5Qrcode
  const busyRef = useRef(false) // cegah 1 QR terkirim berkali-kali
  const seenRef = useRef(null) // tiket terakhir dari kamera: { code, at }
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [events, setEvents] = useState([])
  const [eventsError, setEventsError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Konser yang dijaga disimpan di URL agar tidak berubah saat halaman dimuat ulang
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('event_id')
  const listed = events.some((event) => String(event.id) === requested)
  // Konser yang tidak ada di daftar diganti, supaya yang dikirim selalu sama dengan yang tampil
  const eventId = requested && (listed || !events.length) ? requested : String(events[0]?.id ?? '')
  const eventIdRef = useRef(eventId) // dibaca kamera, yang memakai fungsi saat kamera dinyalakan
  useEffect(() => {
    eventIdRef.current = eventId
  }, [eventId])

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/admin/events', { signal: controller.signal })
      .then((res) => setEvents(byNearest(res.data.data)))
      .catch(() => {
        if (!controller.signal.aborted) setEventsError(true)
      })
    return () => controller.abort()
  }, [attempt])

  function selectEvent(e) {
    eventIdRef.current = e.target.value // langsung berlaku untuk pindaian berikutnya
    seenRef.current = null
    setSearchParams({ event_id: e.target.value }, { replace: true })
    setResult(null)
  }

  // Kamera membaca QR yang sama berkali-kali per detik. Selama masih terlihat, tiket tidak
  // diperiksa ulang supaya "berhasil" tidak tertimpa "sudah dipakai". Setelah hilang sejenak,
  // tiket diperiksa lagi, sehingga salinan QR milik orang berikutnya tetap ditolak.
  function handleScan(code) {
    const now = Date.now()
    if (seenRef.current?.code === code && now - seenRef.current.at < STILL_VISIBLE) {
      seenRef.current.at = now
      return
    }
    if (busyRef.current) return
    seenRef.current = { code, at: now }
    checkin(code)
  }

  // Kirim kode tiket ke backend
  async function checkin(code) {
    if (busyRef.current) return
    busyRef.current = true

    try {
      const res = await api.post('/admin/checkin', { code, event_id: eventIdRef.current })
      showResult({ type: 'success', message: res.data.message, ticket: res.data.data, code })
    } catch (error) {
      const data = error.response?.data
      // Server belum memutuskan apa pun, jadi kamera boleh mencoba tiket ini lagi
      if (!(error.response?.status < 500)) seenRef.current = null
      showResult({
        // 422 + data tiket = tiket sudah pernah dipakai
        type: data?.data ? 'used' : 'error',
        message: data?.message ?? 'Gagal menghubungi server.',
        ticket: data?.data,
        code,
      })
    } finally {
      // Jeda 2,5 detik sebelum bisa scan lagi
      setTimeout(() => (busyRef.current = false), 2500)
    }
  }

  function showResult(newResult) {
    setResult(newResult)
    setHistory((prev) => [{ ...newResult, time: new Date() }, ...prev].slice(0, 8))
  }

  async function startCamera() {
    setCameraError('')
    try {
      const scanner = new Html5Qrcode('reader') // 'reader' = id elemen tempat video
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: 'environment' }, // kamera belakang (di HP)
        {
          fps: 10,
          qrbox: (width, height) => {
            const side = Math.min(240, Math.floor(Math.min(width, height) * 0.8))
            return { width: side, height: side }
          },
        },
        handleScan, // dipanggil setiap kali QR terbaca
        () => {}, // dipanggil tiap frame yang tidak berisi QR, diabaikan
      )
      setCameraOn(true)
    } catch {
      setCameraError('Kamera tidak bisa dibuka. Izinkan akses kamera atau gunakan input manual.')
    }
  }

  async function stopCamera() {
    const scanner = scannerRef.current
    if (scanner?.isScanning) await scanner.stop()
    scanner?.clear()
    scannerRef.current = null
    setCameraOn(false)
  }

  // Matikan kamera saat meninggalkan halaman
  useEffect(() => {
    return () => {
      const scanner = scannerRef.current
      if (scanner?.isScanning) scanner.stop().then(() => scanner.clear())
    }
  }, [])

  function handleManualSubmit(e) {
    e.preventDefault()
    if (!manualCode.trim()) return
    checkin(manualCode.trim().toUpperCase())
    setManualCode('')
  }

  const style = result ? resultStyles[result.type] : null
  const ResultIcon = style?.Icon

  return (
    <>
      <PageHeader
        title="Scan Check-in"
        description="Arahkan kamera ke QR code pada tiket pengunjung."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6 wrap-anywhere">
          <div className="card p-4">
            <label htmlFor="event" className="label">Konser yang dijaga</label>
            <select id="event" value={eventId} onChange={selectEvent} disabled={!events.length} className="input truncate">
              {!events.length && <option value={eventId}>{eventsError ? 'Gagal dimuat' : 'Memuat konser...'}</option>}
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} · {formatShortDateTime(event.start_at)}
                </option>
              ))}
            </select>
            {eventsError ? (
              <p role="alert" className="mt-2 text-xs text-negative">
                Daftar konser gagal dimuat.
                <button type="button" className="text-link ml-2" onClick={() => {
                  setEventsError(false)
                  setAttempt((value) => value + 1)
                }}>Coba lagi</button>
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted">Tiket untuk konser lain akan ditolak.</p>
            )}
          </div>

          {/* Area kamera */}
          <div className="card overflow-hidden">
            <div className="relative aspect-[4/3] bg-midnight">
              <div id="reader" className="h-full w-full [&_video]:h-full! [&_video]:object-cover" />
              {!cameraOn && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted">
                  <CameraOff className="size-10" />
                  <p className="text-sm">Kamera belum aktif</p>
                </div>
              )}
            </div>
            <div className="p-4">
              {cameraOn ? (
                <button onClick={stopCamera} className="btn btn-secondary w-full">
                  <CameraOff className="size-4" /> Matikan Kamera
                </button>
              ) : (
                <button onClick={startCamera} disabled={!eventId} className="btn btn-primary w-full">
                  <Camera className="size-4" /> Nyalakan Kamera
                </button>
              )}
              {cameraError && <p className="mt-2 text-xs text-negative">{cameraError}</p>}
            </div>
          </div>

          {/* Input manual (jika kamera tidak tersedia) */}
          <form onSubmit={handleManualSubmit} className="card p-4">
            <label htmlFor="code" className="label flex items-center gap-2">
              <Keyboard className="size-4" /> Input kode manual
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="code"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="TKT-XXXXXXXXXX"
                className="input min-w-0 flex-1 font-mono uppercase"
              />
              <button type="submit" disabled={!eventId} className="btn btn-primary">
                Cek
              </button>
            </div>
          </form>
        </div>

        <div className="min-w-0 space-y-6 wrap-anywhere">
          {/* Hasil scan terakhir */}
          {result ? (
            <div role="status" className={`rounded-2xl border p-5 motion-safe:animate-enter ${style.box}`}>
              <div className={`flex items-center gap-3 ${style.text}`}>
                <ResultIcon className="size-8 shrink-0" />
                <p className="text-lg font-bold">{result.message}</p>
              </div>
              {result.ticket ? (
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="col-span-2">
                    <dt className="text-muted">Event</dt>
                    <dd className="font-semibold text-ink">{result.ticket.event.title}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Pemegang tiket</dt>
                    <dd className="font-semibold text-ink">{result.ticket.holder_name}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Jenis tiket</dt>
                    <dd className="font-semibold text-ink">{result.ticket.ticket_type}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Kode</dt>
                    <dd className="font-mono font-semibold text-ink">{result.ticket.code}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Waktu check-in</dt>
                    <dd className="font-semibold text-ink">
                      {formatShortDateTime(result.ticket.checked_in_at)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 font-mono text-sm text-muted">Kode: {result.code}</p>
              )}
            </div>
          ) : (
            <div className="card flex flex-col items-center justify-center px-6 py-16 text-center text-muted">
              <Camera className="mb-3 size-8 text-muted" />
              <p className="text-sm">Hasil scan akan tampil di sini.</p>
            </div>
          )}

          {/* Riwayat scan sesi ini */}
          {history.length > 0 && (
            <div className="card">
              <h2 className="border-b border-rule px-5 py-3 text-sm font-semibold text-ink">
                Riwayat scan
              </h2>
              <ul className="divide-y divide-rule">
                {history.map((item, index) => {
                  const { Icon, text } = resultStyles[item.type]
                  return (
                    <li key={index} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <Icon className={`size-4 shrink-0 ${text}`} />
                      <span className="font-mono text-ink">{item.code}</span>
                      <span className="ml-auto text-xs text-muted">
                        {item.time.toLocaleTimeString('id-ID')}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

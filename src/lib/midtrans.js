// Memuat script Snap Midtrans satu kali saja, lalu membuka popup pembayaran.
let snapPromise = null

function loadSnap() {
  if (typeof window.snap?.pay === 'function') return Promise.resolve(window.snap)

  if (!snapPromise) {
    // Hindari permintaan ke snap.js/ jika alamat tersalin dengan pemisah di akhir.
    const url = import.meta.env.VITE_MIDTRANS_SNAP_URL?.trim().replace(/[\\/]+$/, '')
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY
    if (!url || !clientKey) throw new Error('Konfigurasi Midtrans Snap belum lengkap.')

    snapPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = url
      script.setAttribute('data-client-key', clientKey)
      const failed = () => {
        script.remove()
        snapPromise = null
        reject(new Error('Gagal memuat Midtrans Snap. Periksa koneksi internet.'))
      }
      script.onload = () => {
        if (typeof window.snap?.pay !== 'function') return failed()
        resolve(window.snap)
      }
      script.onerror = failed
      document.body.appendChild(script)
    })
  }

  return snapPromise
}

export async function payWithSnap(snapToken, callbacks = {}) {
  const snap = await loadSnap()

  const cleanCallbacks = Object.fromEntries(
    Object.entries(callbacks).filter(([, fn]) => typeof fn === 'function'),
  )
  snap.pay(snapToken, cleanCallbacks)
}

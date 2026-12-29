// Kumpulan fungsi bantu untuk menampilkan angka & tanggal dalam format Indonesia

// 150000 -> "Rp 150.000"
export function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value ?? 0)
}

// "2026-10-28T12:00:00Z" -> "Rabu, 28 Oktober 2026 pukul 19.00 WIB"
export function formatDateTime(iso) {
  const schedule = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  })
  return schedule.format(new Date(iso)) + ' WIB'
}

// "2026-10-28T12:00:00Z" -> "28 Okt 2026, 19.00 WIB"
export function formatShortDateTime(iso) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso)) + ' WIB'
}

// Nilai untuk <input type="datetime-local">, contoh: "2026-10-28T19:00".
// Backend membaca isian ini sebagai WIB, jadi zona perangkat admin tidak boleh dipakai.
export function toDateTimeLocal(iso) {
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }).format(new Date(iso)).replace(' ', 'T')
}

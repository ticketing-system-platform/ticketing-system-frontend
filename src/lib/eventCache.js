// Daftar konser terakhir, hanya di memori tab ini. Dipakai agar halaman langsung terisi
// sambil menunggu data terbaru. Jangan dipakai untuk harga atau kuota saat membeli.
let events = null

export function cacheEvents(list) {
  events = list
}

export function cachedEvents() {
  return events
}

export function cachedEvent(slug) {
  return events?.find((event) => event.slug === slug)
}

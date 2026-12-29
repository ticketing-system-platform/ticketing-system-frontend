// API belum memiliki kolom genre. Tampilkan acara lain tanpa menebak dari lokasinya.
const genres = [
  ['Jazz', /\bjazz\b/i],
  ['Blues', /\bblues\b/i],
  ['Orkestra', /\b(orkestra|orchestra|simfoni|symphony)\b/i],
  ['Keroncong', /\b(keroncong|kroncong)\b/i],
  ['Opera', /\bopera\b/i],
  ['Soul', /\bsoul\b/i],
  ['Klasik', /\b(klasik|classical|sonata|resital|piano|violin|biola)\b/i],
]

export function genreOf(title) {
  return genres.find(([, pattern]) => pattern.test(title))?.[0] ?? 'Lainnya'
}

function normalize(text) {
  return text.toLowerCase()
    .replace(/\borchestra\b/g, 'orkestra')
    .replace(/\bviolin\b/g, 'biola')
    .replace(/\bsymphony\b/g, 'simfoni')
    .replace(/\bclassical\b/g, 'klasik')
    .replace(/\bkroncong\b/g, 'keroncong')
}

// Harga awal hanya berasal dari kategori yang masih bisa dipilih.
export function ticketOffer(event) {
  const types = event.ticket_types ?? []
  const available = types.filter((type) => type.remaining > 0)
  if (!available.length) {
    return { price: null, status: types.length ? 'Tiket habis' : 'Tiket belum tersedia' }
  }
  return { price: Math.min(...available.map((type) => type.price)), status: 'Mulai dari' }
}

export function concertCatalog(events, { search, genre, order }) {
  const items = events.map((event) => ({
    event,
    genre: genreOf(event.title),
    offer: ticketOffer(event),
  }))
  const choices = [...new Set(items.map((item) => item.genre))]
  const terms = normalize(search).split(/\s+/).filter(Boolean)
  const results = items.filter((item) => {
    if (genre && item.genre.toLowerCase() !== genre) return false
    const text = normalize(`${item.event.title} ${item.event.venue} ${item.genre}`)
    return terms.every((term) => text.includes(term))
  })

  // API mengirim acara sesuai tanggal. Urutan harga tetap menempatkan tiket habis di akhir.
  if (order === 'termurah' || order === 'termahal') {
    results.sort(({ offer: a }, { offer: b }) => {
      if (a.price === null || b.price === null) return Number(a.price === null) - Number(b.price === null)
      return order === 'termurah' ? a.price - b.price : b.price - a.price
    })
  }
  return { choices, results }
}

// Fotografi dekoratif dari direktori publik yang sama dengan poster konser.
export function concertPhoto(name) {
  const api = new URL((import.meta.env.VITE_API_URL || '/api').replace(/\/?$/, '/'), window.location.origin)
  return new URL('../images/concerts/' + name + '.webp', api).href
}

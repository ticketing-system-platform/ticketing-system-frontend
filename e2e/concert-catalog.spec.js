import { expect, test } from '@playwright/test'
import { mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

test.describe('Katalog konser', () => {
  test('genre, urutan harga, dan pencarian dapat dibagikan tanpa mengambil ulang daftar', async ({ page }) => {
    const requests = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/events' && request.method() === 'GET') {
        requests.push(request.url())
      }
    })
    await page.goto('/')
    const catalog = page.locator('#konser')
    const cards = catalog.locator('a[href^="/events/"]')
    await expect(cards).toHaveCount(56)
    const initial = requests.length
    const sort = catalog.getByRole('combobox', { name: 'Urutkan konser' })
    await sort.selectOption('termurah')
    await expect(cards.first()).toContainText('Mahakarya Keroncong Nusantara')
    await sort.selectOption('termahal')
    await expect(cards.first()).toContainText('Orkestra Malam Tahun Baru')
    const jazz = catalog.getByRole('button', { name: 'Jazz' })
    await jazz.focus()
    await jazz.press('Enter')
    await expect(jazz).toBeFocused()
    await expect(jazz).toHaveAttribute('aria-pressed', 'true')
    await expect(cards).toHaveCount(8)
    const input = catalog.getByRole('textbox')
    await input.fill('Mulia')
    await input.press('Enter')
    await expect(page).toHaveURL(/search=Mulia&genre=jazz&urut=termahal#konser$/)
    expect(requests.length).toBe(initial)
    await page.reload()
    await expect(input).toHaveValue('Mulia')
    await expect(sort).toHaveValue('termahal')
    await expect(cards).toHaveCount(1)
    await expect(cards).toHaveAttribute('href', '/events/midnight-jazz-royale')
    await catalog.getByRole('button', { name: 'Blues' }).click()
    await expect(catalog.getByText('Konser tidak ditemukan')).toBeVisible()
    await catalog.getByRole('link', { name: 'Hapus filter' }).click()
    await expect(cards).toHaveCount(56)
    await expect(input).toHaveValue('')
    await expect(sort).toHaveValue('')
  })

  test('setiap genre memuat delapan pertunjukan dengan foto berbeda', async ({ page }) => {
    await page.goto('/')
    const catalog = page.locator('#konser')
    const photos = new Set()
    for (const genre of ['Jazz', 'Blues', 'Orkestra', 'Keroncong', 'Opera', 'Soul', 'Klasik']) {
      await catalog.getByRole('button', { name: genre, exact: true }).click()
      const cards = catalog.locator('.concert-card')
      await expect(cards.locator('.eyebrow')).toHaveText(Array(8).fill(genre))
      const sources = await cards.locator('img').evaluateAll((images) => images.map((image) => image.src))
      expect(sources).toHaveLength(8)
      sources.forEach((src) => photos.add(src))
    }
    expect(photos.size).toBe(56)
  })

  test('padanan orkestra dan biola serta genre ponsel', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto('/')
    const catalog = page.locator('#konser')
    const input = catalog.getByRole('textbox')
    for (const [term, title] of [
      ['orkestra', 'Imperial Symphony Orchestra'],
      ['BIOLA', 'Grand Piano & Violin Gala'],
      ['simfoni jakarta', 'Imperial Symphony Orchestra'],
    ]) {
      await input.fill(term)
      await input.press('Enter')
      await expect(catalog.getByRole('heading', { level: 1 })).toHaveText(`Hasil pencarian "${term}"`)
      await expect(catalog.getByRole('heading', { level: 3, name: title })).toBeVisible()
    }
    await catalog.getByRole('link', { name: 'Semua konser' }).click()
    await expect(catalog.getByRole('heading', { level: 2 })).toHaveText('Jadwal Konser')
    await catalog.getByLabel('Genre konser', { exact: true }).filter({ visible: true }).selectOption('keroncong')
    await expect(catalog.locator('h3')).toHaveCount(8)
    await expect(catalog.locator('h3').first()).toHaveText('Mahakarya Keroncong Nusantara')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await catalog.getByRole('link', { name: /Mahakarya Keroncong/ }).click()
    await expect(page).toHaveURL(/\/events\/mahakarya-keroncong-nusantara$/)
  })

  test('harga dari kuota tersisa, tiket habis, dan foto bermasalah', async ({ page }) => {
    const base = { venue: 'Solo', start_at: '2027-01-16T13:00:00Z', min_price: 100000 }
    const sold = { price: 100000, remaining: 0 }
    const data = [
      { ...base, id: 1, title: 'Jazz A', slug: 'a', banner_url: '/hilang.webp',
        ticket_types: [sold, { price: 500000, remaining: 2 }] },
      { ...base, id: 2, title: 'Blues B', slug: 'b', ticket_types: [sold] },
      { ...base, id: 3, title: 'Resital C', slug: 'c', ticket_types: [] },
      { ...base, id: 4, title: 'Musik D', slug: 'd', ticket_types: [{ price: 250000, remaining: 1 }] },
    ]
    await page.route('**/hilang.webp', (route) => route.fulfill({ status: 404 }))
    await page.route('**/api/events**', (route) => route.fulfill({ json: { data } }))
    await page.goto('/')
    const cards = page.locator('#konser a[href^="/events/"]')
    await expect(cards).toHaveCount(4)
    await expect(cards.first()).toContainText(/Rp\s*500\.000/)
    await expect(cards.first().locator('img')).toHaveCount(0)
    await expect(cards.nth(1)).toContainText('Tiket habis')
    await expect(cards.nth(1)).not.toContainText('Mulai dari')
    await expect(cards.nth(2)).toContainText('Tiket belum tersedia')
    await page.getByLabel('Urutkan konser').selectOption('termurah')
    await expect(cards.first()).toContainText('Musik D')
    await expect(cards.nth(1)).toContainText('Jazz A')
    await page.getByLabel('Urutkan konser').selectOption('termahal')
    await expect(cards.first()).toContainText('Jazz A')
    await expect(cards.nth(1)).toContainText('Musik D')
  })

  test('isi kedua kartu tetap terlihat saat hasilnya dua konser', async ({ page }) => {
    await page.goto('/?search=Grand+Ballroom')
    const cards = page.locator('#konser .concert-card')
    await expect(cards).toHaveCount(2)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 640, 768, 1024, 1366, 1920]) {
      await page.setViewportSize({ width, height: 850 })
      for (const card of await cards.all()) {
        const box = await card.boundingBox()
        const price = await card.locator('.concert-footer').boundingBox()
        expect(price.y + price.height).toBeLessThanOrEqual(box.y + box.height)
      }
    }
  })
})

import { expect, test } from '@playwright/test'

// Seluruh API disimulasikan, jadi tes ini tidak membaca atau mengubah basis data.
const show = {
  id: 7, slug: 'konser-uji', title: 'Konser Uji', venue: 'Jakarta', status: 'published', on_sale: true,
  description: 'Konser uji', start_at: '2027-02-06T12:30:00Z', banner_url: null, banner_thumb_url: null,
  ticket_types: [{ id: 2, name: 'Reguler', price: 750000, remaining: 5 }],
}
const card = '#konser a[href="/events/konser-uji"]'

// Jawaban API ditahan sampai tes melepasnya
function hold() {
  let release
  const released = new Promise((resolve) => { release = resolve })
  return { released, release }
}

test('detail langsung tampil dari katalog, sedangkan harga menunggu server', async ({ page }) => {
  const detail = hold()
  await page.route('**/api/events', (route) => route.fulfill({ json: { data: [show] } }))
  await page.route('**/api/events/konser-uji', async (route) => {
    await detail.released
    const [type] = show.ticket_types
    await route.fulfill({ json: { data: { ...show, ticket_types: [{ ...type, price: 900000 }] } } })
  })
  await page.goto('/')
  await page.locator(card).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Konser Uji')
  await expect(page.getByText('Memuat harga dan sisa tiket...')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tambah tiket Reguler' })).toHaveCount(0)

  detail.release()
  await expect(page.locator('.ticket-option')).toContainText(/Rp\s*900\.000/)
})

test('kembali ke katalog tidak menunggu server dan data barunya tetap diambil', async ({ page }) => {
  let title = show.title
  let gate = null
  await page.route('**/api/events', async (route) => {
    await gate?.released
    await route.fulfill({ json: { data: [{ ...show, title }] } })
  })
  await page.route('**/api/events/konser-uji', (route) => route.fulfill({ json: { data: show } }))
  await page.goto('/')
  await page.locator(card).click()
  await expect(page.locator('.ticket-option')).toBeVisible()

  gate = hold()
  title = 'Konser Uji Baru'
  await page.goBack()
  await expect(page.locator(card)).toContainText('Konser Uji')
  gate.release()
  await expect(page.locator(card)).toContainText('Konser Uji Baru')
})

test('detail yang gagal dimuat tidak memakai harga lama', async ({ page }) => {
  await page.route('**/api/events', (route) => route.fulfill({ json: { data: [show] } }))
  await page.route('**/api/events/konser-uji', (route) => route.fulfill({ status: 500, json: {} }))
  await page.goto('/')
  await page.locator(card).click()
  await expect(page.getByText('Detail konser gagal dimuat')).toBeVisible()
  await expect(page.locator('.ticket-option')).toHaveCount(0)
})

test('kartu memakai foto kecil dan kembali ke foto asli jika gagal', async ({ page }) => {
  const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')
  const event = { ...show, banner_url: '/uji/asli.gif', banner_thumb_url: '/uji/kecil.gif' }
  let broken = false
  await page.route('**/api/events', (route) => route.fulfill({ json: { data: [event] } }))
  await page.route('**/uji/*.gif', (route) => broken && route.request().url().endsWith('kecil.gif')
    ? route.fulfill({ status: 404 })
    : route.fulfill({ contentType: 'image/gif', body: pixel }))
  await page.goto('/')
  await expect(page.locator(card + ' img')).toHaveAttribute('src', '/uji/kecil.gif')
  broken = true
  await page.reload()
  await expect(page.locator(card + ' img')).toHaveAttribute('src', '/uji/asli.gif')
})

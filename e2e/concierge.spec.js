import { expect, test } from '@playwright/test'
import { login, mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

test.describe('Asisten konser', () => {
  test('anggaran rombongan, tanggal WIB dan jumlah tiket mengikuti kategori yang tersedia', async ({ page }) => {
    const response = page.waitForResponse((res) => res.url().endsWith('/api/events') && res.ok())
    await page.goto('/asisten')
    const { data } = await (await response).json()
    const jazz = data.find((event) => event.slug === 'midnight-jazz-royale')
    await page.getByLabel('Anggaran total').fill('2000000')
    await page.getByLabel('Kota atau tempat').fill('Jakarta')
    await page.getByLabel('Genre musik').selectOption('Jazz')
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(jazz.start_at))
    await page.getByLabel('Tanggal konser').fill(date)
    await expect(page.locator('article')).toContainText(/Rp\s*1\.500\.000/)
    await page.getByLabel('Kategori tiket').selectOption('VIP')
    await expect(page.getByText('Belum ada tiket yang cocok')).toBeVisible()
    await page.getByLabel('Anggaran total').fill('3000000')
    await page.getByRole('link', { name: 'Pilih tiket' }).click()
    await expect(page.locator('.ticket-summary')).toContainText(/2 tiket.*Rp\s*3\.000\.000/)
  })

  test('pengingat pembayaran, konser terdekat dan kuota favorit', async ({ page }) => {
    const show = { id: 1, title: 'Pertunjukan Jazz', start_at: new Date(Date.now() + 86400000).toISOString(),
      slug: 'pertunjukan-jazz', venue: 'Jakarta', ticket_types: [{ id: 3, price: 500000, remaining: 3 }] }
    const orders = [
      { order_code: 'SIMULASI-10', status: 'pending', total: 1000000, expires_at: new Date(Date.now() + 900000).toISOString() },
      { order_code: 'SIMULASI-11', status: 'paid', items: [{ ticket_type: { event: show } }] },
    ]
    await page.route('**/api/orders', (route) => route.fulfill({ json: { data: orders } }))
    await page.route('**/api/events', (route) => route.fulfill({ json: { data: [show] } }))
    await page.route('**/api/login', (route) => route.fulfill({
      json: { token: 'uji', data: { id: 23, name: 'Uji', role: 'customer', favorites: [1], reminders_enabled: true } },
    }))
    await login(page, 'uji@example.test')
    await page.locator('main summary').click()
    await expect(page.getByRole('link', { name: /Sisa waktu pembayaran/ })).toHaveAttribute('href', '/orders/SIMULASI-10')
    await expect(page.getByRole('link', { name: /Siapkan e-tiket/ })).toHaveAttribute('href', '/my-tickets')
    await expect(page.getByRole('link', { name: /Tersisa 3 tiket/ })).toHaveAttribute('href', '/events/pertunjukan-jazz')
  })
})

test.describe('Panel konser', () => {
  test('sidebar, menu ponsel, informasi transaksi dan umpan balik scanner', async ({ page }) => {
    await login(page, 'admin@tiket.test', process.env.E2E_ADMIN_PASSWORD ?? 'password')
    await page.getByRole('button', { name: 'Ciutkan sidebar' }).click()
    await expect(page.getByRole('button', { name: 'Perluas sidebar' })).toHaveAttribute('aria-expanded', 'false')
    await page.getByLabel('Aktivitas admin').click()
    await expect(page.getByRole('link', { name: 'Lihat transaksi' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 360, height: 810 })
    await page.getByRole('button', { name: 'Menu admin' }).click()
    await page.getByRole('link', { name: 'Scan Check-in' }).click()
    await page.route('**/api/admin/checkin', (route) => route.fulfill({
      status: 422, json: { message: 'Tiket tidak ditemukan.' },
    }))
    await page.locator('#code').fill('DEMO')
    await page.getByRole('button', { name: 'Cek', exact: true }).click()
    await expect(page.getByRole('status')).toContainText('Tiket tidak ditemukan.')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })
})

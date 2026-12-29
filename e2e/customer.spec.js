import { expect, test } from '@playwright/test'
import { login, mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

test.describe('Akses akun', () => {
  test('kata sandi dapat dilihat sementara dan setiap kolom tetap independen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    for (const path of ['/login', '/register']) {
      await page.goto(path)
      const password = page.locator('#password')
      await password.click()
      await password.fill('contoh-uji')
      await page.getByRole('button', { name: 'Tampilkan kata sandi', exact: true }).click()
      await expect(password).toHaveAttribute('type', 'text')
      if (path === '/register') {
        await expect(page.locator('#password_confirmation')).toHaveAttribute('type', 'password')
      }
      await page.getByRole('button', { name: 'Sembunyikan kata sandi' }).click()
      await expect(password).toHaveAttribute('type', 'password')
      await expect(password).toHaveValue('contoh-uji')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    }
  })

  test('hero tetap di tengah untuk tamu dan pengguna yang masuk', async ({ page }) => {
    await page.goto('/')
    for (const signedIn of [false, true]) {
      if (signedIn) {
        await login(page, 'budi@tiket.test')
        await expect(page).toHaveURL('/')
      }
      await expect(page.locator('.stage-title')).toBeVisible()
      for (const width of [360, 768, 1366]) {
        await page.setViewportSize({ width, height: 800 })
        for (const selector of ['.stage-photo', '.stage-copy', '.stage-controls']) {
          const rect = await page.locator(selector).boundingBox()
          expect(Math.abs(rect.x + rect.width / 2 - width / 2)).toBeLessThan(1)
        }
        await expect(page.locator('.stage-title')).toHaveCSS('text-align', 'center')
      }
    }
  })
})

const event = {
  id: 4, slug: 'konser-uji', title: 'Konser Uji', venue: 'Jakarta', status: 'published',
  start_at: '2027-02-06T12:30:00Z', banner_url: null,
}
const item = { id: 2, qty: 1, subtotal: 750000, ticket_type: { name: 'Reguler', event } }
const order = {
  id: 11, order_code: 'SIMULASI-01', items: [item], total: 750000, status: 'pending',
  snap_token: 'simulasi', created_at: '2026-12-29T09:00:00Z',
  expires_at: '2099-12-29T09:30:00Z',
}

test('Snap Sandbox memakai URL resmi dan mencoba ulang tanpa membuat pesanan kedua', async ({ page }) => {
  const urls = []
  let checkouts = 0
  await page.route('**/api/login', (route) => route.fulfill({
    json: { token: 'simulasi', data: { id: 123, name: 'Uji Snap', role: 'customer' } },
  }))
  await page.route('**/api/checkout', (route) => {
    checkouts++
    return route.fulfill({ status: 201, json: { data: order } })
  })
  await page.route('**/api/orders/SIMULASI-01', (route) => route.fulfill({ json: { data: order } }))
  await page.route('https://*.midtrans.com/**', (route) => {
    urls.push(route.request().url())
    return route.fulfill({
      contentType: 'application/javascript',
      body: urls.length === 1 ? '' : 'window.snap = { pay(token) { window.testToken = token } }',
    })
  })

  await login(page, 'snap@example.test')
  await page.locator('.stage-cta').click()
  await page.getByRole('button', { name: 'Tambah tiket Reguler' }).click()
  await page.getByRole('button', { name: 'Beli Tiket' }).click()
  const pay = page.getByRole('button', { name: 'Bayar Sekarang' })
  await pay.click()
  await expect(page.getByRole('alert')).toContainText('Pesanan tersimpan')
  await pay.click()
  await expect.poll(() => page.evaluate(() => window.testToken)).toBe(order.snap_token)
  expect(urls).toEqual(Array(2).fill('https://app.sandbox.midtrans.com/snap/snap.js'))
  expect(checkouts).toBe(1)
})

test.describe('Pesanan pelanggan', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await login(page, 'budi@tiket.test')
    await expect(page).toHaveURL('/')
  })

  test('pengubahan tiket, percobaan ulang Snap dan konfirmasi server memakai satu pesanan', async ({ page }) => {
    let requests = 0
    let paid = false
    await page.route('**/api/checkout', (route) => {
      requests++
      return route.fulfill({ status: 201, json: { data: order } })
    })
    await page.route('**/api/orders/SIMULASI-01', (route) => route.fulfill({
      json: { data: { ...order, status: paid ? 'paid' : 'pending' } },
    }))
    await page.evaluate(() => { window.snap = { pay: () => { throw new Error('Uji gangguan Snap') } } })
    // Panggung berganti otomatis, jadi konser dipilih dari katalog
    await page.locator('#konser a[href="/events/midnight-jazz-royale"]').click()
    await page.getByRole('button', { name: 'Tambah tiket Reguler' }).click()
    const buy = page.getByRole('button', { name: 'Beli Tiket' })
    await buy.click()
    await page.getByRole('link', { name: 'Ubah tiket' }).click()
    await expect(page.locator('.ticket-summary')).toContainText(/1 tiket.*Rp\s*750\.000/)
    await buy.click()
    const pay = page.getByRole('button', { name: 'Bayar Sekarang' })
    await pay.click()
    await expect(page).toHaveURL(/orders\/SIMULASI-01$/)
    await expect(page.getByRole('alert')).toContainText('Pesanan tersimpan')
    await page.evaluate(() => {
      window.snap.pay = (token, callbacks) => {
        window.testToken = token
        callbacks.onSuccess()
      }
    })
    await pay.click()
    expect(await page.evaluate(() => window.testToken)).toBe('simulasi')
    await expect(page.getByRole('heading', { name: 'Menunggu Pembayaran' })).toBeVisible()
    paid = true
    await expect(page.getByRole('heading', { name: 'Pembayaran Berhasil' })).toBeVisible()
    expect(requests).toBe(1)
  })

  test('gangguan jaringan berbeda dari riwayat kosong, lalu filter dan tenggat bekerja', async ({ page }) => {
    let error = true
    const data = [{ ...order, expires_at: '2020-01-01T00:00:00Z' },
      { ...order, status: 'paid', id: 12, order_code: 'SIMULASI-02' }]
    await page.route('**/api/orders', (route) => error
      ? route.fulfill({ status: 500, json: {} })
      : route.fulfill({ json: { data } }))
    await page.route('**/api/orders/SIMULASI-01', (route) => route.fulfill({ json: { data: data[0] } }))
    await page.goto('/orders')
    await expect(page.getByRole('alert')).toContainText('Data gagal dimuat')
    await expect(page.getByText('Belum ada pesanan')).toHaveCount(0)
    error = false
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await page.getByRole('button', { name: /Menunggu 1/ }).click()
    await expect(page.locator('main a.card')).toHaveCount(1)
    await page.locator('main a.card').click()
    await expect(page.getByText(/Batas bayar telah lewat/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Bayar Sekarang' })).toHaveCount(0)
  })

  test('kode QR, fokus dialog, filter check-in dan daftar tiket kosong', async ({ page }) => {
    const ticket = { id: 1, code: 'DEMO-001', ticket_type: 'VIP', order_code: order.order_code, holder_name: 'Contoh', event }
    let data = [ticket, { ...ticket, id: 2, code: 'DEMO-002', checked_in_at: event.start_at }]
    await page.route('**/api/my-tickets', (route) => route.fulfill({ json: { data } }))
    await page.goto('/my-tickets')
    const show = page.getByTitle('Perbesar QR')
    await show.click()
    await expect(page.getByRole('dialog')).toContainText(ticket.code)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(show).toBeFocused()
    await page.getByRole('button', { name: /Sudah check-in/ }).click()
    await expect(show).toHaveCount(0)
    await expect(page.locator('article')).toContainText('DEMO-002')
    data = []
    await page.reload()
    await expect(page.getByText('Belum ada tiket')).toBeVisible()
    await page.getByRole('link', { name: 'Jelajahi konser' }).click()
    await expect(page).toHaveURL(/#konser$/)
  })
})

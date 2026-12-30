import { expect, test } from '@playwright/test'

// Seluruh API disimulasikan, jadi tes ini tidak membaca atau mengubah basis data.
const show = {
  id: 7, slug: 'konser-uji', title: 'Konser Uji', venue: 'Jakarta', status: 'published', on_sale: true,
  description: 'Konser uji', start_at: '2027-02-06T12:30:00Z', banner_url: null,
  ticket_types: [{ id: 2, name: 'Reguler', price: 750000, remaining: 5 }], tickets_sold: 1, tickets_quota: 6,
}
const order = {
  id: 11, order_code: 'SIMULASI-01', total: 750000, status: 'expired', user: { name: 'Uji', email: 'uji@example.test' },
  items: [{ id: 2, qty: 1, subtotal: 750000, ticket_type: { name: 'Reguler', event: show } }],
  created_at: '2026-12-29T09:00:00Z', expires_at: '2026-12-29T09:30:00Z',
}
const stats = {
  revenue: 0, paid_orders: 0, pending_orders: 0, refunds_needed: 1, tickets_issued: 0, tickets_checked_in: 0,
  events: [], recent_orders: [],
}

async function openAs(page, role, responses = {}) {
  await page.addInitScript(() => localStorage.setItem('token', 'token-uji'))
  const replies = {
    '/me': { data: { id: 1, name: 'Uji', email: 'uji@example.test', role, favorites: [], genres: [] } },
    '/events': { data: [show] },
    '/orders': { data: [order] },
    '/admin/stats': { data: stats },
    ...responses,
  }
  await page.route(/\/api\//, (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '')
    const reply = replies[path]
    const result = typeof reply === 'function' ? reply(route.request()) : reply
    if (!result) return route.fulfill({ status: 404, json: { message: 'Tidak disimulasikan: ' + path } })
    return route.fulfill(result.status ? result : { json: result })
  })
}

// Pengganti kamera: tes memanggil fungsi pembaca QR secara langsung lewat window.scan
async function fakeCamera(page) {
  await page.route(/\/deps\/html5-qrcode\.js/, (route) => route.fulfill({
    contentType: 'application/javascript',
    body: `export class Html5Qrcode {
      async start(camera, config, onScan) { window.scan = onScan; this.isScanning = true }
      async stop() { this.isScanning = false }
      clear() {}
    }`,
  }))
}

const token = (page) => page.evaluate(() => localStorage.getItem('token'))

test.describe('Sesi masuk', () => {
  test('gangguan server mempertahankan sesi dan halaman bisa dicoba lagi', async ({ page }) => {
    let down = true
    await openAs(page, 'customer', {
      '/me': () => down
        ? { status: 500, json: {} }
        : { data: { id: 1, name: 'Uji', email: 'uji@example.test', role: 'customer', favorites: [] } },
    })
    await page.goto('/orders')
    await expect(page.getByText('Server belum bisa dihubungi')).toBeVisible()
    await expect(page).toHaveURL('/orders')
    expect(await token(page)).toBe('token-uji')

    down = false
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(page.getByText(order.order_code)).toBeVisible()
  })

  test('token yang ditolak server dihapus dan pengguna diminta masuk', async ({ page }) => {
    await openAs(page, 'customer', { '/me': { status: 401, json: { message: 'Unauthenticated.' } } })
    await page.goto('/orders')
    await expect(page).toHaveURL('/login')
    expect(await token(page)).toBeNull()
  })
})

test.describe('Zona waktu perangkat di luar WIB', () => {
  test.use({ timezoneId: 'Asia/Jayapura' })

  test('jadwal tidak bergeser saat admin menyimpan konser tanpa mengubah waktu', async ({ page }) => {
    let saved
    await openAs(page, 'admin', {
      '/admin/events': { data: [show] },
      '/admin/events/7': (request) => {
        if (request.method() === 'POST') saved = request.postData()
        return { data: show }
      },
    })
    await page.goto('/admin/events/7/edit')
    await expect(page.getByLabel('Waktu mulai (WIB)')).toHaveValue('2027-02-06T19:30')
    await page.getByRole('button', { name: 'Simpan Perubahan' }).click()
    await expect(page.locator('tbody tr')).toContainText('6 Feb 2027, 19.30 WIB')
    expect(saved).toContain('2027-02-06T19:30')
  })
})

test('harga tiket Rp0 tidak bisa disimpan', async ({ page }) => {
  const saved = []
  await openAs(page, 'admin', {
    '/admin/events': { data: [show] },
    '/admin/ticket-types': (request) => {
      if (request.method() === 'POST') saved.push(request.postDataJSON())
      return { data: [] }
    },
  })
  await page.goto('/admin/ticket-types?event_id=7')
  await page.locator('#name').fill('Reguler')
  await page.locator('#quota').fill('10')
  await page.locator('#price').fill('0')
  const add = page.getByRole('button', { name: 'Tambah' })
  await add.click()
  expect(await page.locator('#price').evaluate((input) => input.validity.rangeUnderflow)).toBe(true)
  await page.locator('#price').fill('50000')
  await add.click()
  await expect(page.getByText('Jenis tiket berhasil ditambahkan.')).toBeVisible()
  expect(saved).toEqual([{ name: 'Reguler', price: '50000', quota: '10', event_id: '7' }])
})

test.describe('Scan check-in', () => {
  test('kamera memakai konser yang sedang dipilih, termasuk setelah pilihan diganti', async ({ page }) => {
    const near = { ...show, id: 8, title: 'Konser Terdekat', start_at: new Date(Date.now() + 3600000).toISOString() }
    const draft = { ...near, id: 9, title: 'Draf Tanpa Penjualan', status: 'draft', tickets_sold: 0 }
    const sent = []
    await openAs(page, 'admin', {
      '/admin/events': { data: [show, draft, near] },
      '/admin/checkin': (request) => {
        sent.push(request.postDataJSON())
        return { status: 422, json: { message: 'Tiket ini untuk konser lain: Konser Uji.' } }
      },
    })
    await fakeCamera(page)
    await page.goto('/admin/scanner')
    const gate = page.getByLabel('Konser yang dijaga')
    await expect(gate).toHaveValue('8')
    await expect(gate.locator('option')).toHaveCount(2)
    await page.getByRole('button', { name: 'Nyalakan Kamera' }).click()
    await expect(page.getByRole('button', { name: 'Matikan Kamera' })).toBeVisible()

    // Pindai tepat setelah pilihan diganti, sebelum halaman sempat diperbarui
    await gate.evaluate((select) => {
      select.value = '7'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      window.scan('TKT-UJI')
    })
    await expect(page).toHaveURL(/event_id=7$/)
    await expect(page.getByRole('status')).toContainText('Tiket ini untuk konser lain')
    expect(sent).toEqual([{ code: 'TKT-UJI', event_id: '7' }])

    await page.reload()
    await expect(gate).toHaveValue('7')

    // Konser di URL yang tidak ada di daftar tidak boleh ikut terkirim
    await page.goto('/admin/scanner?event_id=999')
    await expect(gate).toHaveValue('8')
    await page.locator('#code').fill('TKT-UJI')
    await page.getByRole('button', { name: 'Cek', exact: true }).click()
    await expect.poll(() => sent.at(-1)).toEqual({ code: 'TKT-UJI', event_id: '8' })
  })

  test('tiket yang masih di depan kamera tidak diperiksa ulang', async ({ page }) => {
    const sent = []
    let online = true
    await openAs(page, 'admin', {
      '/admin/events': { data: [show] },
      '/admin/checkin': (request) => {
        const { code } = request.postDataJSON()
        const used = sent.includes(code)
        sent.push(code)
        if (!online) return { status: 503, json: {} }
        const ticket = { code, checked_in_at: show.start_at, event: show, holder_name: 'Uji', ticket_type: 'Reguler' }
        return used
          ? { status: 422, json: { message: 'Tiket sudah dipakai.', data: ticket } }
          : { data: ticket, message: 'Check-in berhasil.' }
      },
    })
    await fakeCamera(page)
    await page.clock.install()
    await page.goto('/admin/scanner')
    await page.getByRole('button', { name: 'Nyalakan Kamera' }).click()
    await expect(page.getByRole('button', { name: 'Matikan Kamera' })).toBeVisible()
    const result = page.getByRole('status')
    const hold = async (code, seconds) => {
      for (let step = 0; step < seconds * 2; step++) {
        await page.evaluate((value) => window.scan(value), code)
        await page.clock.runFor(500)
      }
    }

    // Tetap di depan kamera lebih lama dari jeda antar-pindaian
    await hold('TKT-A', 6)
    await expect(result).toContainText('Check-in berhasil.')
    expect(sent).toEqual(['TKT-A'])

    // Tiket lain langsung diperiksa
    await hold('TKT-B', 1)
    await expect.poll(() => sent).toEqual(['TKT-A', 'TKT-B'])

    // Salinan QR yang datang setelah tiketnya hilang dari kamera tetap ditolak
    await page.clock.runFor(3000)
    await hold('TKT-B', 1)
    await expect(result).toContainText('Tiket sudah dipakai.')
    expect(sent).toEqual(['TKT-A', 'TKT-B', 'TKT-B'])

    // Jika server gagal menjawab, tiket yang sama dicoba lagi tanpa perlu dijauhkan
    online = false
    await page.clock.runFor(3000)
    await hold('TKT-C', 1)
    await expect(result).toContainText('Gagal menghubungi server.')
    online = true
    await hold('TKT-C', 4)
    expect(sent.filter((code) => code === 'TKT-C').length).toBeGreaterThan(1)
  })
})

test.describe('Penjualan dan pengembalian dana', () => {
  test('konser yang sudah dimulai tidak bisa dibeli', async ({ page }) => {
    await openAs(page, 'customer', { '/events/konser-uji': { data: { ...show, on_sale: false } } })
    await page.goto('/events/konser-uji')
    await expect(page.getByText('Penjualan tiket sudah ditutup.')).toBeVisible()
    await expect(page.locator('aside button')).toHaveCount(0)
  })

  test('pelanggan melihat pesanan yang dananya dikembalikan', async ({ page }) => {
    const refunded = { ...order, status: 'refunded' }
    await openAs(page, 'customer', { '/orders/SIMULASI-01': { data: refunded }, '/orders': { data: [refunded] } })
    await page.goto('/orders/SIMULASI-01')
    await expect(page.getByRole('heading', { name: 'Dana Dikembalikan' })).toBeVisible()
    await page.goto('/orders')
    await expect(page.locator('main a.card')).toContainText('Dana Dikembalikan')
  })

  test('admin diberi tahu tentang pembayaran yang perlu direfund', async ({ page }) => {
    const statuses = []
    await page.setViewportSize({ width: 360, height: 800 })
    await openAs(page, 'admin', {
      '/admin/orders': (request) => {
        statuses.push(new URL(request.url()).searchParams.get('status'))
        return {
          data: [{ ...order, needs_refund: true }],
          meta: { from: 1, to: 1, total: 1, current_page: 1, last_page: 1 },
        }
      },
    })
    await page.goto('/admin')
    await expect(page.getByRole('alert')).toContainText('1 pembayaran diterima setelah ordernya ditutup')
    await page.getByRole('alert').getByRole('link', { name: 'Lihat transaksi' }).click()
    await page.getByRole('button', { name: 'Perlu refund' }).click()
    await expect(page.locator('tbody tr')).toContainText('Perlu Refund')
    await expect.poll(() => statuses.at(-1)).toBe('needs_refund')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })
})

test.describe('Mode demo', () => {
  const demo = (role) => ({
    '/me': { data: { id: 1, name: 'Akun Demo', email: 'demo@example.test', role, is_demo: true, favorites: [], genres: [] } },
  })
  const refused = { status: 403, json: { message: 'Mode demo: perubahan tidak disimpan.' } }

  test('admin demo melihat alasan perubahannya ditolak, juga dari bawah daftar yang panjang', async ({ page }) => {
    const shows = Array.from({ length: 30 }, (_, index) => ({ ...show, id: index + 1, title: 'Konser ' + (index + 1) }))
    const type = { id: 2, name: 'Reguler', price: 750000, quota: 6, sold: 1, remaining: 5 }
    await openAs(page, 'admin', {
      ...demo('admin'),
      '/admin/events': { data: shows },
      '/admin/events/30': refused,
      '/admin/ticket-types': { data: [type] },
      '/admin/ticket-types/2': refused,
    })
    page.on('dialog', (dialog) => dialog.accept())
    const notice = page.getByRole('alert')

    await page.goto('/admin/events')
    await expect(page.getByText('Email pelanggan disamarkan.')).toBeVisible()
    for (const attempt of ['pertama', 'berikutnya']) {
      await test.step('percobaan ' + attempt, async () => {
        await page.locator('button[title="Hapus"]').last().click()
        await expect(notice).toHaveText(refused.json.message)
        await expect(notice).toBeInViewport()
      })
    }

    await page.goto('/admin/ticket-types?event_id=1')
    await page.locator('button[title="Ubah"]').click()
    await page.getByRole('button', { name: 'Simpan', exact: true }).click()
    await expect(notice).toHaveText(refused.json.message)
  })

  test('nama akun demo terkunci, tetapi preferensi tetap bisa disimpan', async ({ page }) => {
    await openAs(page, 'customer', demo('customer'))
    await page.goto('/profile')
    await expect(page.getByLabel('Nama lengkap')).toBeDisabled()
    await page.getByRole('button', { name: 'Simpan profil' }).click()
    await expect(page.getByText('Profil tersimpan.')).toBeVisible()
  })
})

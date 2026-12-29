import { expect, test } from '@playwright/test'
import { mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

function stage(page) {
  return page.getByRole('region', { name: 'Konser pilihan' })
}

test.describe('Panggung konser', () => {
  test('foto, judul, harga dan tautan tiket mengikuti konser pilihan', async ({ page }) => {
    await page.goto('/')
    const hero = stage(page)
    const title = hero.getByRole('heading', { level: 1 })
    const link = hero.getByRole('link', { name: 'Pilih tiket' })
    await expect(title).toHaveAccessibleName('Midnight Jazz Royale')
    await expect(hero).toContainText('Grand Ballroom Hotel Mulia, Jakarta')
    await expect(hero).toContainText(/Rp\s*750\.000/)
    await expect(hero.locator('img')).toHaveAttribute('fetchpriority', 'high')
    const next = hero.getByRole('button', { name: 'Konser berikutnya' })
    await next.click()
    await expect(title).toHaveAccessibleName('The Golden Blues Night')
    await expect(hero.locator('img')).toHaveAttribute('src', /blues\.webp$/)
    await expect(hero).toContainText(/Rp\s*650\.000/)
    await expect(link).toHaveAttribute('href', '/events/the-golden-blues-night')
    await next.press('ArrowRight')
    await expect(title).toHaveAccessibleName('Imperial Symphony Orchestra')
    await expect(next).toBeFocused()
    await next.press('ArrowLeft')
    await link.click()
    await expect(page).toHaveURL(/\/events\/the-golden-blues-night$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Golden Blues Night')
  })

  test('urutan bisa diputar kembali dan pencarian membuka hasil langsung', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const hero = stage(page)
    await hero.getByRole('button', { name: 'Konser sebelumnya' }).click()
    await expect(hero).toContainText('56 dari 56')
    await expect(hero.getByRole('heading')).toHaveAccessibleName('Orkestra Malam Tahun Baru')
    await expect(hero.locator('img')).toHaveCSS('animation-name', 'none')
    await hero.getByRole('button', { name: 'Konser berikutnya' }).click()
    await expect(hero).toContainText('1 dari 56')
    const input = page.getByRole('textbox', { name: 'Cari konser atau kota' })
    await input.fill('Solo')
    await input.press('Enter')
    await expect(hero).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hasil pencarian "Solo"')
    await expect(page.getByRole('heading', { level: 3, name: 'Mahakarya Keroncong Nusantara' })).toBeVisible()
    await page.getByRole('link', { name: 'Semua konser' }).click()
    await expect(hero).toBeAttached()
    await expect(page.locator('#konser h3')).toHaveCount(56)
    await expect(input).toHaveValue('')
  })

  test('harga mengikuti kuota tersisa dan foto yang gagal dimuat punya pengganti', async ({ page }) => {
    const concert = {
      id: 1, title: 'Konser Uji', slug: 'konser-uji', venue: 'Jakarta',
      start_at: '2027-01-16T13:00:00Z', banner_url: '/foto-hilang.webp', min_price: 100000,
      ticket_types: [{ price: 100000, remaining: 0 }, { price: 500000, remaining: 1 }],
    }
    await page.route('**/foto-hilang.webp', (route) => route.fulfill({ status: 404 }))
    await page.route('**/api/events**', (route) => route.fulfill({ json: { data: [concert] } }))
    await page.goto('/')
    const hero = stage(page)
    await expect(hero.locator('.stage-monogram')).toBeVisible()
    await expect(hero.getByRole('button')).toHaveCount(0)
    await expect(hero).toContainText(/Rp\s*500\.000/)
    concert.ticket_types[1].remaining = 0
    concert.banner_url = null
    await page.reload()
    await expect(hero).toContainText('Tiket habis')
    await expect(hero.getByRole('link', { name: 'Lihat detail' })).toBeVisible()
    await expect(hero).not.toContainText('Mulai dari')
  })

  test('tanpa konser, pencarian tetap bisa digunakan', async ({ page }) => {
    await page.route('**/api/events**', (route) => route.fulfill({ json: { data: [] } }))
    await page.goto('/')
    await expect(page.getByText('Belum ada konser')).toBeVisible()
    await expect(stage(page)).toHaveCount(0)
    await expect(page.getByRole('textbox', { name: 'Cari konser atau kota' })).toBeEnabled()
  })
})

test.describe('Panggung konser di ponsel', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('usapan horizontal mengganti konser dan gulir vertikal tetap berfungsi', async ({ page }) => {
    const session = await page.context().newCDPSession(page)
    const hero = stage(page)
    await page.goto('/')
    await expect(hero).toBeVisible()

    async function swipe(x, y, dx, dy) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let i = 1; i <= 6; i++) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + dx * i / 6, y: y + dy * i / 6 }],
        })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }

    await swipe(320, 175, -240, 3)
    await expect(hero.getByRole('heading')).toHaveAccessibleName('The Golden Blues Night')
    await swipe(60, 175, 228, 8)
    await expect(hero.getByRole('heading')).toHaveAccessibleName('Midnight Jazz Royale')
    await swipe(170, 380, 10, -170)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await expect(hero.getByRole('heading')).toHaveAccessibleName('Midnight Jazz Royale')
  })
})

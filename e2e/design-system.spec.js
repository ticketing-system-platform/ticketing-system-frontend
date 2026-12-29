import { expect, test } from '@playwright/test'
import { mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

test.describe('Sistem desain', () => {
  test('logo navbar dan monogram akun dapat membuka beranda lewat keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    for (const [route, region] of [['/login', 'main'], ['/register', 'navigation']]) {
      await page.goto(route)
      const logo = page.getByRole(region).getByRole('link', { name: 'TiketEvent – Beranda' })
      await expect(logo).toBeVisible()
      await logo.focus()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/\/$/)
    }
  })

  test('katalog dan menu dapat dipakai di layar kecil', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 3, name: 'Midnight Jazz Royale' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    const menu = page.getByRole('button', { name: 'Buka menu' })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await menu.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Tutup menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await expect(page.getByRole('link', { name: 'Masuk' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')

    for (const width of [320, 390, 768, 1366, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })

  test('pengurangan gerak tetap memungkinkan pencarian dengan keyboard', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const input = page.getByRole('textbox', { name: 'Cari konser atau kota' })
    await input.focus()
    await expect(page.getByRole('search')).not.toHaveCSS('box-shadow', 'none')
    await expect(page.getByRole('button', { name: 'Cari' })).toHaveCSS('transition-duration', '0s')
    await input.fill('keroncong')
    await input.press('Enter')
    await expect(page).toHaveURL(/search=keroncong/)
    await expect(page.getByRole('heading', { name: 'Mahakarya Keroncong Nusantara' })).toBeVisible()
  })

  test('tombol jumlah menyebutkan jenis tiket dan bisa dijangkau keyboard', async ({ page }) => {
    await page.goto('/events/midnight-jazz-royale')
    const add = page.getByRole('button', { name: 'Tambah tiket Reguler' })
    const remove = page.getByRole('button', { name: 'Kurangi tiket Reguler' })
    await expect(remove).toBeDisabled()
    await add.focus()
    await page.keyboard.press('Space')
    await expect(remove).toBeEnabled()
    await remove.click()
    await expect(remove).toBeDisabled()
  })
})

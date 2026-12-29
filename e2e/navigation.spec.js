import { expect, test } from '@playwright/test'

test.describe('Navigasi utama', () => {
  test('logo tetap di tengah dan menu dapat ditutup dengan Escape atau klik luar', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Utama' })
    const toggle = nav.getByRole('button', { name: 'Buka menu' })
    const logo = nav.getByRole('link', { name: 'TiketEvent – Beranda' })
    await expect(logo).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    for (const width of [320, 390, 768, 1024, 1366, 1920]) {
      await page.setViewportSize({ width, height: 844 })
      const box = await logo.boundingBox()
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1)
      const register = await nav.getByRole('link', { name: 'Daftar' }).boundingBox()
      expect(register.x).toBeGreaterThan(box.x + box.width)
    }

    await toggle.click()
    await page.keyboard.press('Tab')
    await expect(nav.getByRole('link', { name: 'Jelajahi Event' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
    await toggle.click()
    await page.mouse.click(5, 500)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('tautan katalog, tahun footer, dan tombol kembali ke atas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/login')
    await page.getByRole('button', { name: 'Buka menu' }).click()
    await page.getByRole('link', { name: 'Jelajahi Event' }).click()
    await expect(page).toHaveURL(/\/#konser$/)
    await expect(page.getByRole('heading', { name: 'Jadwal Konser' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Buka menu' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText('© 2027 TiketEvent')
    await expect(page.getByRole('contentinfo')).not.toContainText('Bootcamp')
    await expect(page.getByRole('contentinfo')).not.toContainText('Midtrans')
    await page.getByRole('link', { name: 'Kembali ke atas' }).click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })
})

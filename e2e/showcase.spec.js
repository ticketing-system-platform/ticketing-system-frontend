import { expect, test } from '@playwright/test'
import { mockCatalog } from './helpers'

test.beforeEach(({ page }) => mockCatalog(page))

test.describe('Panggung konser otomatis', () => {
  test('foto, materi, jam, lokasi, dan pilihan tiket sesuai untuk semua konser', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const response = page.waitForResponse((res) => res.url().endsWith('/api/events') && res.ok())
    await page.goto('/')
    const events = (await (await response).json()).data
    const hero = page.getByRole('region', { name: 'Konser pilihan' })
    for (const event of events) {
      await expect(hero.locator('img')).toHaveAttribute('src', event.banner_url)
      await expect(hero.getByRole('heading')).toHaveAccessibleName(event.title)
      await expect(hero).toContainText(event.venue)
      await expect(hero.locator('.stage-summary')).toContainText(event.description.split('. ')[0])
      await expect(hero.locator('time')).toHaveAttribute('datetime', event.start_at)
      await expect(hero.locator('time')).toContainText('WIB')
      await expect(hero.locator('.stage-cta')).toHaveAttribute('href', '/events/' + event.slug)
      await hero.getByRole('button', { name: 'Konser berikutnya' }).click()
    }
    await expect(hero.getByRole('heading')).toHaveAccessibleName(events[0].title)
  })

  test('putar, jeda, lanjutkan di login dan daftar tanpa mengubah isian', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.clock.install()
    await page.goto('/')
    await expect(page.locator('.stage-photo')).toHaveAttribute('src', /jazz.webp$/)
    await expect(page.locator('.stage-title')).toBeInViewport()
    await page.clock.fastForward(7100)
    await expect(page.locator('.stage-photo')).toHaveAttribute('src', /blues.webp$/)
    await page.getByRole('button', { name: 'Jeda pergantian otomatis' }).click()
    await page.clock.fastForward(9000)
    await expect(page.locator('.stage-photo')).toHaveAttribute('src', /blues.webp$/)
    await page.getByRole('link', { name: 'Masuk', exact: true }).click()
    const art = page.locator('.stage-photo-auth')
    await expect(art).toHaveAttribute('src', /blues.webp$/)
    await page.locator('#email').fill('uji@example.test')
    await page.getByRole('button', { name: 'Putar otomatis' }).click()
    await page.waitForTimeout(180)
    await page.clock.fastForward(7100)
    await expect(art).toHaveAttribute('src', /orchestra.webp$/)
    await expect(page.locator('#email')).toHaveValue('uji@example.test')
    await page.getByRole('link', { name: 'Daftar sekarang' }).click()
    await expect(art).toHaveAttribute('src', /orchestra.webp$/)
    await expect(art).toBeInViewport()
    await page.waitForTimeout(180)
    await page.clock.fastForward(7100)
    await expect(art).toHaveAttribute('src', /keroncong.webp$/)
  })
})

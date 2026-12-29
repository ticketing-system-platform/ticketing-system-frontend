import { expect, test } from '@playwright/test'
import { ticketCard } from './helpers'

const jazz = '/events/midnight-jazz-royale'

async function signIn(page) {
  await page.locator('#email').fill('budi@tiket.test')
  await page.locator('#password').fill('password')
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
}

test.describe('Formulir masuk', () => {
  test('placeholder awal, input manual dan kembali dari daftar', async ({ page }) => {
    await page.goto('/login')
    const email = page.locator('#email')
    const password = page.locator('#password')
    await expect(email).toHaveAttribute('placeholder', 'nama@email.com')
    await expect(password).toHaveAttribute('placeholder', '••••••••')
    await expect(password).toHaveAttribute('type', 'password')
    await expect(page.locator('form')).toHaveAttribute('autocomplete', 'off')
    for (const field of [email, password]) {
      await expect(field).toHaveValue('')
      await expect(field).toHaveAttribute('autocomplete', 'off')
    }

    // Simulasikan pengisian tanpa fokus sebelum ada tindakan pengguna.
    await page.locator('form input').evaluateAll((inputs) => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      for (const input of inputs) {
        setValue.call(input, input.type === 'email' ? 'contoh@example.test' : 'contoh')
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
    })
    await expect(email).toHaveValue('')
    await expect(password).toHaveValue('')
    await password.click()
    await expect(password).toBeEditable()
    await password.fill('contoh')
    await email.fill('contoh@example.test')
    await expect(password).toHaveValue('contoh')
    await page.getByRole('link', { name: 'Daftar sekarang' }).click()
    await page.getByRole('main').getByRole('link', { name: 'Masuk' }).click()
    await expect(email).toHaveValue('')
    await expect(password).toHaveValue('')
  })
})

test.describe('Detail konser', () => {
  test('pilihan beberapa kategori tetap ada setelah masuk hingga ringkasan', async ({ page }) => {
    await page.goto(jazz)
    await page.getByRole('button', { name: 'Tambah tiket Reguler' }).click()
    await page.getByRole('button', { name: 'Tambah tiket VIP', exact: true }).click()
    const total = page.locator('aside [role="status"]').last()
    await expect(total).toContainText(/2 tiket.*Rp\s*2\.250\.000/)
    await page.getByRole('button', { name: 'Masuk untuk Membeli' }).click()
    await expect(page.locator('#email')).toHaveValue('')
    await expect(page.locator('#password')).toHaveValue('')
    await signIn(page)
    await expect(page).toHaveURL(new RegExp(jazz + '$'))
    await expect(page.getByText('Pilihan tiket Anda sudah dipulihkan.')).toBeVisible()
    await expect(total).toContainText(/2 tiket.*Rp\s*2\.250\.000/)
    await page.getByRole('button', { name: 'Beli Tiket' }).click()
    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByText('Total bayar').locator('..')).toContainText(/Rp\s*2\.250\.000/)
    await expect(page.getByText('Tiket yang dipesan')).toBeVisible()
  })

  test('harga dan sisa kuota diperiksa kembali setelah masuk', async ({ page }) => {
    let updated = false
    await page.route('**/api' + jazz, async (route) => {
      if (!updated || route.request().method() !== 'GET') return route.continue()
      const response = await route.fetch()
      const json = await response.json()
      const regular = json.data.ticket_types.find((type) => type.name === 'Reguler')
      regular.remaining = 1
      regular.price = 810000
      json.data.ticket_types.find((type) => type.name === 'VIP').remaining = 0
      await route.fulfill({ response, json })
    })
    await page.goto(jazz)
    const add = page.getByRole('button', { name: 'Tambah tiket Reguler' })
    await add.click()
    await add.click()
    await page.getByRole('button', { name: 'Tambah tiket VIP', exact: true }).click()
    await page.getByRole('button', { name: 'Masuk untuk Membeli' }).click()
    updated = true
    await signIn(page)
    await expect(page.getByText(/Harga atau kuota berubah/)).toBeVisible()
    await expect(ticketCard(page, 'VIP')).toContainText('Habis')
    await expect(add).toBeDisabled()
    await expect(page.locator('.ticket-summary')).toContainText(/1 tiket.*Rp\s*810\.000/)
    await page.getByRole('button', { name: 'Kurangi tiket Reguler' }).click()
    await expect(page.getByRole('button', { name: 'Beli Tiket' })).toBeDisabled()
  })

  test('tiket habis dan kategori kosong tidak dapat dibeli', async ({ page }) => {
    const concert = {
      id: 12, title: 'Konser uji', venue: 'Solo', start_at: '2027-01-16T13:00:00Z',
      description: 'Konser uji', ticket_types: [{ id: 1, name: 'Royal', price: 3500000, remaining: 0 }],
    }
    await page.route('**/api/events/konser-uji', (route) => route.fulfill({ json: { data: concert } }))
    await page.goto('/events/konser-uji')
    await expect(page.getByText('Semua tiket sudah habis.')).toBeVisible()
    await expect(page.locator('aside button')).toHaveCount(0)
    concert.ticket_types = []
    await page.reload()
    await expect(page.getByText('Tiket belum tersedia.')).toBeVisible()
    await expect(page.locator('aside button')).toHaveCount(0)
  })

  test('kembali ke katalog mempertahankan filter dan urutan', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/?genre=jazz&urut=termurah#konser')
    await page.locator(`#konser a[href="${jazz}"]`).click()
    await expect(page).toHaveURL(new RegExp(jazz + '$'))
    await page.getByRole('link', { name: 'Kembali ke jadwal konser' }).click()
    await expect(page).toHaveURL(/genre=jazz&urut=termurah#konser$/)
    await expect(page.getByRole('combobox', { name: 'Genre konser' })).toHaveValue('jazz')
    await expect(page.getByRole('combobox', { name: 'Urutkan konser' })).toHaveValue('termurah')
  })
})

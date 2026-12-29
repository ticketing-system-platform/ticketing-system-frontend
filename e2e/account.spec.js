import { expect, test } from '@playwright/test'
import { concerts } from './helpers'

// Seluruh API disimulasikan, jadi tes ini tidak membaca atau mengubah basis data.
const customer = {
  id: 23, name: 'Uji', email: 'uji@example.test', role: 'customer',
  favorites: [], genres: [], reminders_enabled: true, email_verified: false,
}

async function mockApi(page, replies) {
  const calls = []
  await page.route(/\/api\//, (route) => {
    const request = route.request()
    const { pathname, search } = new URL(request.url())
    const path = pathname.replace('/api', '')
    if (request.method() === 'POST') calls.push({ path: path + search, body: request.postDataJSON() })
    const known = { '/events': { data: concerts }, '/orders': { data: [] }, ...replies }
    const reply = typeof known[path] === 'function' ? known[path]() : known[path]
    if (!reply) return route.fulfill({ status: 404, json: { message: 'Tidak disimulasikan: ' + path } })
    return route.fulfill(reply.status ? reply : { json: reply })
  })
  return calls
}

const signedIn = (page) => page.addInitScript(() => localStorage.setItem('token', 'token-uji'))

test.describe('Lupa kata sandi', () => {
  test('tautan diminta dari halaman masuk dengan email yang sudah diketik', async ({ page }) => {
    let limited = true
    const calls = await mockApi(page, {
      '/forgot-password': () => limited
        ? { status: 429, json: { message: 'Terlalu banyak percobaan. Coba lagi dalam 40 detik.' } }
        : { message: 'Jika email itu terdaftar, tautan segera kami kirim.' },
    })
    await page.goto('/login')
    await page.locator('#email').fill('uji@example.test')
    await page.getByRole('link', { name: 'Lupa kata sandi?' }).click()
    await expect(page).toHaveURL('/lupa-kata-sandi')
    await expect(page.locator('#email')).toHaveValue('uji@example.test')

    const send = page.getByRole('button', { name: 'Kirim tautan' })
    await send.click()
    await expect(page.getByRole('alert')).toContainText('Coba lagi dalam 40 detik')
    limited = false
    await send.click()
    await expect(page.getByRole('status')).toContainText('Jika email itu terdaftar')
    expect(calls.at(-1)).toEqual({ path: '/forgot-password', body: { email: 'uji@example.test' } })
  })

  test('kata sandi baru disimpan, browser ini keluar, lalu pengguna diminta masuk', async ({ page }) => {
    let expired = true
    const calls = await mockApi(page, {
      '/me': { data: customer },
      '/reset-password': () => expired
        ? { status: 422, json: { message: 'x', errors: { token: ['Tautan sudah kedaluwarsa atau tidak berlaku. Minta tautan baru.'] } } }
        : { message: 'Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.' },
    })
    await signedIn(page)
    const requests = []
    page.on('request', (request) => requests.push(request.url()))
    await page.goto('/reset-kata-sandi#token=rahasia-uji&email=a%2Bb%40example.test')
    await expect(page.getByText('a+b@example.test')).toBeVisible()
    await page.locator('#password').fill('sandi-baru-1')
    await page.locator('#password_confirmation').fill('sandi-baru-1')
    const save = page.getByRole('button', { name: 'Simpan kata sandi' })
    await save.click()
    await expect(page.getByRole('alert')).toContainText('Tautan sudah kedaluwarsa')

    expired = false
    await save.click()
    await expect(page).toHaveURL('/login')
    await expect(page.getByRole('status')).toContainText('Kata sandi berhasil diganti')
    expect(calls.at(-1).body).toEqual({
      token: 'rahasia-uji', email: 'a+b@example.test',
      password: 'sandi-baru-1', password_confirmation: 'sandi-baru-1',
    })
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
    // Token tidak pernah ikut di alamat permintaan mana pun
    expect(requests.filter((url) => url.split('#')[0].includes('rahasia-uji'))).toEqual([])
  })

  test('tautan yang terpotong mengarahkan pengguna meminta tautan baru', async ({ page }) => {
    await mockApi(page, {})
    await page.goto('/reset-kata-sandi')
    await expect(page.getByRole('alert')).toContainText('Tautan tidak lengkap')
    await expect(page.locator('#password')).toHaveCount(0)
    await page.getByRole('link', { name: 'Minta tautan baru' }).click()
    await expect(page).toHaveURL('/lupa-kata-sandi')
  })
})

test.describe('Verifikasi email', () => {
  test('pengingat tampil tanpa menghalangi pembelian dan hilang setelah verifikasi', async ({ page }) => {
    let verified = false
    const calls = await mockApi(page, {
      '/me': () => ({ data: { ...customer, email_verified: verified } }),
      '/email/verification-notification': { message: 'Email verifikasi segera dikirim.', email_verified: false },
      '/email/verify/23/abc': () => {
        verified = true
        return { message: 'Email Anda sudah terverifikasi.' }
      },
      ['/events/' + concerts[0].slug]: { data: concerts[0] },
    })
    await signedIn(page)
    const reminder = page.getByText('alamat ini belum diverifikasi')
    await page.goto('/')
    await expect(page.locator('#konser h3').first()).toBeVisible()
    await expect(reminder).toHaveCount(0)

    await page.locator(`#konser a[href="/events/${concerts[0].slug}"]`).click()
    await page.getByRole('button', { name: 'Tambah tiket Reguler' }).click()
    await page.getByRole('button', { name: 'Beli Tiket' }).click()
    await expect(page).toHaveURL('/checkout')
    await expect(reminder).toBeVisible()
    await expect(page.getByRole('button', { name: 'Bayar Sekarang' })).toBeEnabled()
    await page.getByRole('button', { name: 'Kirim email verifikasi' }).click()
    await expect(page.getByText('Email verifikasi segera dikirim.')).toBeVisible()

    await page.goto('/verifikasi-email/23/abc?expires=9&signature=s')
    await expect(page.getByRole('status')).toContainText('Email Anda sudah terverifikasi.')
    expect(calls.at(-1).path).toBe('/email/verify/23/abc?expires=9&signature=s')
    await page.getByRole('link', { name: 'Buka profil' }).click()
    await expect(page.getByRole('heading', { name: 'Pengaturan akun' })).toBeVisible()
    await expect(reminder).toHaveCount(0)
  })

  test('tautan ditolak berbeda dari gangguan server', async ({ page }) => {
    let reply = { status: 500, json: {} }
    await mockApi(page, { '/email/verify/23/abc': () => reply })
    await page.goto('/verifikasi-email/23/abc?expires=9&signature=s')
    await expect(page.getByRole('alert')).toContainText('Terjadi kesalahan')
    reply = { status: 403, json: { message: 'Tautan sudah kedaluwarsa atau tidak berlaku. Minta tautan baru.' } }
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(page.getByRole('alert')).toContainText('Tautan sudah kedaluwarsa')
    await expect(page.getByRole('button', { name: 'Coba lagi' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Masuk ke akun' })).toBeVisible()
  })
})

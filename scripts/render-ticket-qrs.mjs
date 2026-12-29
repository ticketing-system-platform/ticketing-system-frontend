// Satu proses untuk satu email. Kode tiket hanya melintasi stdin dan stdout lokal.
import { readFileSync } from 'node:fs'
import qrcode from 'qrcode-generator'

const codes = JSON.parse(readFileSync(0, 'utf8'))
const images = codes.map(code => {
  const qr = qrcode(0, 'M')
  qr.addData(code)
  qr.make()
  // Pertahankan batas putih empat modul pada setiap sisi.
  return qr.createDataURL(10, 40).split(',')[1]
})
process.stdout.write(JSON.stringify(images))

import { mkdirSync } from 'node:fs'
mkdirSync('samples', { recursive: true })
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const base = process.env.TEST_URL || 'http://localhost:3000'
const p = await browser.newPage({ viewport: { width: 1366, height: 960 } })
p.setDefaultTimeout(5500)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
const click = (name) => p.getByText(name, { exact: true }).first().click()
const menu = async (name) => {
  await p.getByLabel('Menu akaun').click()
  await p.locator('.menuLinks button').getByText(name, { exact: true }).click()
}
try {
  await p.goto(base)
  await p.waitForSelector('.hero')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  assert.ok(await p.evaluate(async () => !!(await caches.match('/index.html'))))
  for (const width of [1366, 1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 })
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + width,
    )
    assert.ok(await p.locator('.search input').evaluate((el) => el.clientWidth >= 130), 'input ' + width)
    if (width === 1366 || width === 390) await p.screenshot({ path: 'samples/' + width + '.png' })
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await p.getByLabel('Mod cerah').click()
  await p.reload()
  await p.getByLabel('Mod gelap').click()
  await p.getByLabel('Cari kedai atau servis').fill('Kingsman')
  await click('Cari')
  await click('Kingsman Barbershop')
  await p.locator('.choice').first().click()
  await p.locator('.choice').first().click()
  const date = new Date(Date.now() + 32 * 3600000).toISOString().slice(0, 10)
  await p.locator('input[type=date]').fill(date)
  await click('09:00')
  await click('Teruskan')
  await click('Sahkan tempahan')
  await p.waitForSelector('.Menunggu')
  console.log('PWA, responsive, search and booking passed')
  await menu('Pemilik kedai')
  await p.waitForSelector('.business')
  assert.equal(await p.locator('.mobile').count(), 0)
  await p.getByLabel('Togol sidebar').click()
  await p.locator('aside').getByText('Tempahan', { exact: true }).click()
  await click('Sahkan')
  await p.waitForSelector('.Disahkan')
  await menu('Pelanggan')
  await p.locator('nav.mobile a[href="#tempahan"]').click()
  await click('Batal')
  await click('Ya, batalkan')
  await p.waitForSelector('.Dibatalkan')
  console.log('Owner confirmation and customer cancellation passed')
  await p.setViewportSize({ width: 1200, height: 850 })
  await menu('Super Admin')
  await click('Tetapan sistem')
  await p.locator('input[type=file]').setInputFiles('public/icon-192.png')
  await p.waitForSelector('.qr')
  await click('Simpan tetapan')
  await p.getByText('Tetapan disimpan').waitFor()
  await menu('Pemilik kedai')
  await click('Bil & pelan')
  await click('Aktifkan Studio Pro')
  await p.locator('input[type=file]').setInputFiles('public/icon-512.png')
  await click('Hantar permohonan')
  await p.waitForSelector('dialog', { state: 'detached' })
  await menu('Super Admin')
  await click('Permohonan Pro')
  await click('Lihat resit')
  await click('Lulus & buka Pro')
  await p.waitForSelector('dialog', { state: 'detached' })
  await menu('Pemilik kedai')
  await click('Bil & pelan')
  await p.getByText('Kingsman Barbershop · Studio Pro').waitFor()
  console.log('QR upload, proof of payment and approval passed')
  await p.context().setOffline(true)
  await p.reload()
  await p.getByText('Cuba lagi', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Offline and JS checks passed')
} catch (e) {
  console.error(errors, await p.locator('body').innerText())
  throw e
} finally {
  await browser.close()
}

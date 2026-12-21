import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const p = await b.newPage({ permissions: ['notifications'] })
p.setDefaultTimeout(6000)
const click = (t) => p.getByText(t, { exact: true }).first().click()
const consent = () => p.locator('.consent input').check()
try {
  await p.goto(process.env.TEST_URL || 'http://localhost:3000')
  await p.waitForSelector('.hero')
  const session = await p.context().newCDPSession(p)
  let registrationId
  session.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
    registrationId = registrations[0]?.registrationId
  })
  await session.send('ServiceWorker.enable')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.waitForTimeout(500)
  await session.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(p.url()).origin,
    registrationId,
    data: JSON.stringify({ title: 'Ujian', body: 'Notifikasi latar belakang' }),
  })
  await p.waitForFunction(async () =>
    (await (await navigator.serviceWorker.ready).getNotifications()).some((n) => n.title === 'Ujian'),
  )
  console.log('Service worker delivered simulated push')
  await p.getByLabel('Menu akaun').click()
  await click('Log keluar')
  await p.getByText('Log masuk', { exact: true }).first().click()
  await p.locator('.menuLinks button').first().click()
  const login = p.locator('dialog .primary')
  await login.click()
  assert(await login.isVisible())
  await consent()
  await login.click()
  await p.waitForSelector('input[name=name]')
  await p.fill('input[name=name]', 'Alya')
  await p.fill('input[name=phone]', '0123456789')
  await click('Daftar profil')
  assert(await p.locator('.consent input').isVisible())
  await consent()
  await click('Daftar profil')
  await p.waitForSelector('.hero')
  await click('Rakan Niaga')
  await click('Daftar kedai')
  await p.fill('input[name=name]', 'Alya Studio')
  await p.fill('input[name=city]', 'Klang')
  await p.fill('input[name=address]', '1 Jalan Klang')
  await p.locator('form .primary').click()
  await consent()
  await p.locator('form .primary').click()
  await p.waitForSelector('aside')
  await click('Servis')
  await click('Tambah servis')
  await p.fill('input[name=name]', 'Potongan')
  await p.fill('input[name=price]', '32.50')
  await click('Simpan')
  await p.waitForSelector('dialog', { state: 'detached' })
  await click('Staf & jadual')
  await click('Tambah staf')
  await p.fill('input[name=name]', 'Alya')
  await click('Simpan')
  await p.waitForSelector('dialog', { state: 'detached' })
  await click('Portal pelanggan')
  await p.fill('input[name=q]', 'Potongan')
  await click('Cari')
  await click('Alya Studio')
  assert((await p.locator('.choice').count()) === 1)
  console.log('Consent gates, new profile, tenant, staff and service passed')
} catch (e) {
  console.error(await p.locator('body').innerText())
  throw e
} finally {
  await b.close()
}

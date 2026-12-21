import 'dotenv/config'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as push from 'web-push'
import { z } from 'zod'
import { transaction, type Store } from './database.js'
import { handle, Problem, check, type Actor } from './actions.js'
import type { Notice } from '../shared.js'
const env = process.env
const demo = env.DEMO === 'true'
const firebase = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  appId: env.FIREBASE_APP_ID,
}
if (!demo) {
  if (Object.values(firebase).some((x) => !x) || !env.SUPER_ADMIN_EMAIL)
    throw Error('Sila tetapkan .env atau gunakan npm run demo')
  initializeApp({
    projectId: firebase.projectId,
    ...(env.FIREBASE_SERVICE_ACCOUNT_JSON
      ? { credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON)) }
      : {}),
  })
}
let { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env
if (demo && !publicKey) {
  mkdirSync('.data', { recursive: true })
  if (!existsSync('.data/vapid'))
    writeFileSync('.data/vapid', JSON.stringify(push.generateVAPIDKeys()), { mode: 0o600 })
  ;({ publicKey, privateKey } = JSON.parse(readFileSync('.data/vapid', 'utf8')))
}
if (publicKey && privateKey)
  push.setVapidDetails(env.VAPID_SUBJECT || 'mailto:demo@example.com', publicKey, privateKey)
else publicKey = ''
const app = express()
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", 'https://apis.google.com', 'https://www.gstatic.com'],
        'frame-src': [
          "'self'",
          'https://*.firebaseapp.com',
          'https://accounts.google.com',
          ...(demo ? [] : ['https://' + firebase.authDomain]),
        ],
        'connect-src': [
          "'self'",
          'https://*.googleapis.com',
          'https://*.firebaseapp.com',
          'https://accounts.google.com',
          'https://*.google.com',
          'https://*.firebase.com',
        ],
        'upgrade-insecure-requests': null,
      },
    },
  }),
)
app.use(
  '/api',
  rateLimit({ windowMs: 60000, limit: 300 }),
  express.json({ limit: '1mb' }),
  (_, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  },
)
app.get('/api/config', (_, res) => res.json({ demo, publicKey, firebase: demo ? null : firebase }))
async function deliver(space: string, message: Pick<Notice, 'uid' | 'title' | 'body'>, target?: string) {
  if (!publicKey) return false
  const { result } = await transaction(space, (db) => db.list('push', 'uid', message.uid))
  const sent = await Promise.all(
    result
      .filter((s) => !target || target === s.id)
      .map(async (s) => {
        try {
          await push.sendNotification(
            s.subscription,
            JSON.stringify({ title: message.title, body: message.body }),
            { TTL: 86400, timeout: 10000 },
          )
          return true
        } catch (e) {
          if ([404, 410].includes((e as { statusCode: number }).statusCode))
            await transaction(space, async (db) => db.set('push', s.id, null))
          return false
        }
      }),
  )
  return sent.includes(true)
}
async function subscription(db: Store, uid: string, action: string, body: unknown) {
  check(uid && publicKey && (await db.get('users', uid)))
  const sub = z
    .object({
      endpoint: z.url().max(3000),
      keys: z.object({ auth: z.string().max(120), p256dh: z.string().max(180) }),
    })
    .parse(body)
  const url = new URL(sub.endpoint)
  check(
    url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)$/.test(
        url.hostname,
      ),
    'Penyedia push tidak disokong.',
  )
  const id = createHash('sha256').update(sub.endpoint).digest('hex')
  const entry = await db.get('push', id)
  if (action === 'push/register') {
    db.set('push', id, { uid, id, subscription: sub })
    return true
  }
  if (entry?.uid !== uid) return false
  if (action === 'push/remove') db.set('push', id, null)
  return action === 'push/test' ? id : true
}
app.post('/api/*path', async (req, res) => {
  try {
    check(req.is('application/json') && req.body && typeof req.body === 'object')
    const action = req.path.slice(5)
    let actor: Actor = { uid: '', email: '' }
    const space = demo ? req.get('X-Demo') || '' : ''
    if (demo) {
      check(/^[a-f0-9-]{36}$/.test(space))
      const role = req.get('X-Role') || ''
      if (['guest', 'owner0', 'admin', 'new'].includes(role))
        actor = { uid: role, email: role + '@example.com' }
    } else if (req.get('authorization')) {
      const token = await getAuth()
        .verifyIdToken(req.get('authorization')!.replace(/^Bearer /, ''), true)
        .catch(() => null)
      check(
        token?.email_verified && token.email && token.firebase.sign_in_provider === 'google.com',
        'Sila log masuk semula.',
      )
      actor = { uid: token.uid, email: token.email.toLowerCase() }
    }
    const { result, events } = await transaction<unknown>(space, (db) =>
      action.startsWith('push/')
        ? subscription(db, actor.uid, action, req.body)
        : handle(db, { ...actor, rootEmail: env.SUPER_ADMIN_EMAIL }, action, req.body),
    )
    if (action === 'push/test') {
      check(
        typeof result === 'string' &&
          (await deliver(
            space,
            { uid: actor.uid, title: 'BookingKita', body: 'Notifikasi ujian berjaya diterima.' },
            result,
          )),
        'Push gagal dihantar. Semak langganan anda.',
      )
      res.json(true)
      return
    }
    await Promise.all(events.map((event) => deliver(space, event))).catch(() => console.error('Push gagal'))
    res.json(result ?? true)
  } catch (e) {
    if (res.headersSent) return
    if (e instanceof z.ZodError)
      res.status(400).json({ error: 'Sila semak input, waktu operasi dan format fail.' })
    else if (e instanceof Problem) res.status(403).json({ error: e.message })
    else {
      console.error(e)
      res.status(500).json({ error: 'Permintaan gagal. Cuba lagi.' })
    }
  }
})
app.use(express.static('dist'))
app.get('/{*path}', (req, res) => {
  res.sendFile(resolve('dist/index.html'))
})
export default app
if (!env.VERCEL)
  app.listen(Number(env.PORT || 3000), '0.0.0.0', () =>
    console.log('BookingKita', demo ? 'demo' : 'Firebase'),
  )

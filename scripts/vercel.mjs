import { execFileSync } from 'node:child_process'
const live = process.env.DEMO === 'false'
if (live) {
  for (const key of [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_API_KEY',
    'FIREBASE_AUTH_DOMAIN',
    'FIREBASE_APP_ID',
    'FIREBASE_SERVICE_ACCOUNT_JSON',
    'SUPER_ADMIN_EMAIL',
  ]) {
    if (!process.env[key]) throw new Error('Missing ' + key)
  }
}
execFileSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_BROWSER_DEMO: String(!live) },
})

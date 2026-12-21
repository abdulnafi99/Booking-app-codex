import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
const paths = readdirSync('dist', { recursive: true })
  .filter((p) => p !== 'sw-push.js' && statSync('dist/' + p).isFile())
  .map((p) => '/' + p)
writeFileSync(
  'dist/sw-push.js',
  readFileSync('public/sw-push.js', 'utf8')
    .replace('VERSION', Date.now())
    .replace('/*FILES*/[]', JSON.stringify(paths)),
)

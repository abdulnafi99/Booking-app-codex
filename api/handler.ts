import type { IncomingMessage, ServerResponse } from 'node:http'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (process.env.DEMO !== 'false') {
    res.statusCode = 404
    return res.end()
  }
  const { default: app } = await import('../server/index.js')
  const url = new URL(req.url || '/', 'https://localhost')
  const path = url.pathname === '/api/handler' ? url.searchParams.get('route') : url.pathname.slice(5)
  if (!path || !/^[a-z]+(\/[a-z]+)?$/.test(path)) {
    res.statusCode = 404
    return res.end()
  }
  req.url = '/api/' + path
  return app(req, res)
}

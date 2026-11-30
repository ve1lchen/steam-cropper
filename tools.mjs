import { createServer } from 'node:http'
import { cp, readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'

const root = resolve('public')
if (process.argv[2] === 'build') {
  await cp(root, 'dist', { recursive: true })
  console.log('Готово: dist/')
} else {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      const file = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
      if (!file.startsWith(root + sep) || req.method !== 'GET') throw Error()
      const data = await readFile(file)
      res.writeHead(200, { 'Content-Type': (types[extname(file)] || 'application/octet-stream') + '; charset=utf-8' })
      res.end(data)
    } catch { res.writeHead(404).end() }
  }).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))
}

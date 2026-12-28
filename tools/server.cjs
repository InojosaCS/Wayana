// Optional single-origin server for the same simulation used by the public game.
// It accepts only numeric aggregates. Player names, locations and saves stay local.
const { createServer } = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { evaluateMandate } = require('../game/scenario.js')
function valid(input) {
  const values = (numbers, count, max) =>
    Array.isArray(numbers) &&
    numbers.length === count &&
    numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= max)
  const p = input?.pol
  return (
    values(input?.s, 6, 100) &&
    values(input?.built, 5, 16) &&
    p &&
    values([p.risk, p.reach], 2, 100) &&
    [p.rafael, p.mariela].every((n) => Number.isInteger(n) && Math.abs(n) < 500)
  )
}
const { validSnapshot, advise } = require('./advisor.cjs')
function gameServer(source, tutor = advise, directory = null) {
  const localPage = (html) =>
    html.replace(/<html lang="(es|en)">/, '<html lang="$1" data-scenarios="local">')
  const page = localPage(source)
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const end = (code, body = '') => {
      res.writeHead(code)
      res.end(body)
    }
    const file = req.url.split('?')[0]
    if (req.method === 'GET' && (file === '/' || file === '/index.html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return end(200, page)
    }
    if (directory && req.method === 'GET') {
      const ext = path.extname(file)
      const mime = {
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.jpg': 'image/jpeg',
        '.txt': 'text/plain; charset=utf-8',
        '.xml': 'application/xml',
        '.webp': 'image/webp',
        '.woff2': 'font/woff2',
        '.mp3': 'audio/mpeg',
        '.html': 'text/html',
      }
      if (!/^\/(?:(?:assets|images|en|guia|guide)\/)*[a-zA-Z0-9_-]*[.]?[a-zA-Z0-9]*$/.test(file))
        return end(404)
      const full = path.join(directory, file.endsWith('/') ? file + 'index.html' : file)
      if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return end(404)
      res.setHeader('Content-Type', mime[ext || '.html'] || 'application/octet-stream')
      if (file === '/en/' || file === '/en/index.html')
        return end(200, localPage(fs.readFileSync(full, 'utf8')))
      return end(200, fs.readFileSync(full))
    }
    const advisor = req.url === '/api/advisor'
    if (
      advisor &&
      (req.headers.host !== '127.0.0.1:' + req.socket.localPort ||
        req.headers.origin !== 'http://' + req.headers.host)
    )
      return end(403)
    if (!advisor && req.url !== '/api/scenarios') return end(404)
    if (req.method !== 'POST') return end(405)
    if (req.headers['content-type'] !== 'application/json') return end(415)
    try {
      let body = ''
      for await (const chunk of req) {
        if (chunk.length + body.length > 2048) return end(413)
        body += chunk
      }
      const input = JSON.parse(body)
      if (advisor) {
        if (!validSnapshot(input)) return end(422)
        res.setHeader('Content-Type', 'application/json')
        try {
          return end(200, JSON.stringify({ text: await tutor(input) }))
        } catch {
          return end(503)
        }
      }
      if (!valid(input)) return end(422)
      res.setHeader('Content-Type', 'application/json')
      end(200, JSON.stringify(evaluateMandate(input)))
    } catch {
      end(400)
    }
  })
}
if (require.main === module) {
  const port = Number(process.env.PORT || 7330)
  const page = fs.readFileSync(path.resolve(__dirname, '../dist/index.html'), 'utf8')
  gameServer(page, advise, path.resolve(__dirname, '../dist')).listen(port, '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + port + '/')
  )
}
module.exports = { gameServer }

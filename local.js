import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import api from './api/ws.js'
const html = readFileSync(new URL('./public/index.html', import.meta.url))
const server = createServer((req, res) => {
  if (req.url.split('?')[0] !== '/') {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-cache' })
  res.end(html)
})
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/api/ws') return socket.destroy()
  api.emit('upgrade', req, socket, head)
})
const port = Number(process.env.PORT || 3000)
server.listen(port, () => console.log('Santra • http://localhost:' + port))

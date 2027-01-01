import http from 'node:http'
import { createHash, randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import Redis from 'ioredis'
const server = http.createServer((req, res) => {
  res.writeHead(426)
  res.end('WebSocket required')
})
// The host owns the simulation. The gateway binds IDs to private reconnection keys.
// Redis only relays live packets across separate instances, no durable game history.
const wss = new WebSocketServer({ server, maxPayload: 1024 * 1024, perMessageDeflate: false })
const url = process.env.REDIS_URL || process.env.KV_URL
const rooms = new Map(),
  instance = randomUUID()
const hash = (v) => createHash('sha256').update(v).digest('hex')
const prefix = 'santra:' + hash(process.env.VERCEL_URL || 'local').slice(0, 12) + ':'
const opts = { maxRetriesPerRequest: 1, connectTimeout: 4500, retryStrategy: (n) => Math.min(5000, 500 * n) }
let pub, sub
function deliver(code, payload) {
  const bucket = rooms.get(code)
  if (!bucket) return
  const toHost = payload[0] === 'i'
  for (const ws of bucket)
    if (ws.host === toHost && ws.readyState === 1 && ws.bufferedAmount < 1000000) ws.send(payload)
}
function setup() {
  if (pub || !url) return
  pub = new Redis(url, opts)
  sub = new Redis(url, opts)
  for (const c of [pub, sub]) c.on('error', () => console.warn('Redis bağlantısı kesildi.'))
  sub.on('message', (key, data) => {
    if (!data.startsWith(instance)) deliver(key.slice(prefix.length), data.slice(instance.length))
  })
}
function broadcast(code, msg) {
  deliver(code, msg)
  if (pub) pub.publish(prefix + code, instance + msg).catch(() => {})
}
wss.on('connection', (ws, req) => {
  ws.on('error', () => {})
  if (req.headers.origin) {
    let host
    try {
      host = new URL(req.headers.origin).host
    } catch {}
    if (!host || (host !== req.headers.host && host !== req.headers['x-forwarded-host']))
      return ws.close(1008)
  }
  const timer = setTimeout(() => {
    if (!ws.code) ws.close(1008)
  }, 8500)
  let quota = 60,
    stamp = Date.now(),
    opening = false
  ws.on('message', async (data) => {
    const now = Date.now()
    quota = Math.min(65, quota + (now - stamp) * 0.045) - 1
    stamp = now
    if (quota < 0 || (!ws.host && data.length > 1100)) return ws.close(1008)
    let value
    try {
      value = JSON.parse(data.toString())
    } catch {
      return ws.close(1008)
    }
    if (!value || typeof value !== 'object') return
    if (!ws.code) {
      if (opening) return
      opening = true
      if (typeof value.key !== 'string' || !/^[a-f0-9]{32}$/.test(value.key)) return ws.close(1008)
      const digest = hash(value.key)
      const code = value.create === true ? digest.slice(0, 8).toUpperCase() : value.code
      if (typeof code !== 'string' || !/^[0-9A-F]{8}$/.test(code)) return ws.close(1008)
      ws.host = value.create === true
      ws.uid = digest.slice(10, 26)
      setup()
      if (!rooms.has(code)) rooms.set(code, new Set())
      ws.code = code
      rooms.get(code).add(ws)
      try {
        if (sub) await sub.subscribe(prefix + code)
      } catch {
        return ws.close(1011, 'Redis')
      }
      if (ws.readyState === 1) ws.send('o' + JSON.stringify([code, ws.uid, !!url]))
      return
    }
    if (ws.host) broadcast(ws.code, 's' + data.toString())
    else broadcast(ws.code, 'i' + JSON.stringify([ws.uid, value]))
  })
  ws.on('close', () => {
    clearTimeout(timer)
    const code = ws.code,
      room = rooms.get(code)
    if (!room) return
    room.delete(ws)
    if (!room.size) {
      rooms.delete(code)
      if (sub) sub.unsubscribe(prefix + code).catch(() => {})
    }
  })
})
export default server

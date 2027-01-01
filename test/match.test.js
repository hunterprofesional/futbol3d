import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, Z, X, neutral, R, shotVector, integrateFreeBall } from '../src/match.js'

const user = { id: 'player', t: 0, name: 'Oyuncu', num: 10 }
function game(size = 7) {
  const s = new Match({ size, minutes: 3, side: 0, skill: 1 }, [user])
  s.lock = 0
  s.intro = false
  return s
}
const run = (s, n = 1) => {
  for (let i = 0; i < n; i++) s.step(1 / 60)
}
test('Oyuncular botların yerini alabilir ve kadro büyüyebilir', () => {
  const s = game(7)
  for (let i = 0; i < 48; i++) s.join({ id: 'u' + i, t: i % 2, name: 'P' + i })
  assert.equal(s.players.length, 51)
  assert.equal(s.players.filter((p) => p.gk && p.bot).length, 2)
  assert.equal(s.players.filter((p) => !p.bot).length, 49)
  run(s, 60)
  for (let i = 0; i < 48; i++) s.leave('u' + i)
  assert.equal(s.players.length, 14)
  assert.equal(s.players.filter((p) => p.gk && p.bot).length, 2)
})
test('Depar, stamina ve pas', () => {
  let s = game(),
    p = s.owner
  s.inputs[p.id] = { ...neutral(), x: 1, sprint: true }
  run(s, 45)
  assert.ok(p.x > 4 && p.energy < 1)
  s.inputs[p.id].act = 'pass'
  run(s)
  assert.equal(s.stats[0][1], 1)
  assert.ok(Math.hypot(s.b.vx, s.b.vz) > 9)
})
test('Gol çizgisi, gol sonrası santra ve karşı kalede gol', () => {
  let s = game()
  for (const dir of [-1, 1]) {
    s.lock = 0
    s.owner = null
    s.pickup = 1
    Object.assign(s.b, { x: 1, y: 1, z: dir * Z, vz: dir * 15 })
    run(s)
    assert.equal(s.score[dir < 0 ? 0 : 1], 1)
    run(s, 170)
    assert.equal(s.owner.t, dir < 0 ? 1 : 0)
    assert.equal(s.b.z, 0)
  }
})
test('Direğin üzerinden giden top aut, savunma son dokunursa korner', () => {
  for (const t of [0, 1]) {
    const s = game()
    s.owner = null
    s.last = t
    s.pickup = 1
    Object.assign(s.b, { x: 1, y: 3.4, z: -Z, vz: -16 })
    run(s)
    assert.equal(s.score[0], 0)
    assert.equal(s.notice, t ? 'KORNER' : 'AUT')
    assert.equal(s.owner.gk, !t)
  }
})
test('Taç ve ofsayt doğru takıma veriliyor', () => {
  const s = game()
  s.owner = null
  s.last = 0
  s.pickup = 0.03
  Object.assign(s.b, { x: X + 0.5, z: 0, vx: 2 })
  run(s)
  assert.equal(s.notice, 'TAÇ')
  assert.equal(s.owner.t, 1)
  const p = s.players.find((p) => p.t === 0 && !p.gk && p.bot)
  s.lock = 0
  s.pickup = 0
  s.flagged = new Set([p.id])
  s.owner = null
  Object.assign(s.b, { x: p.x, y: R, z: p.z, vx: 0, vz: 0 })
  run(s)
  assert.equal(s.notice, 'OFSAYT')
  assert.equal(s.owner.t, 1)
})
test('Yakın mesafeden güçlü şut gol olabilir, orta noktaya yavaş şut kurtarılabilir', () => {
  const s = game(2)
  s.owner.z = -Z + 13
  s.kick(s.owner, 'shot', 0.9, 0, -1)
  run(s, 55)
  assert.equal(s.score[0], 1)
  const t = game(2)
  t.owner = null
  Object.assign(t.b, { x: 0, z: -Z + 3, y: R, vz: -9 })
  run(t, 20)
  assert.ok(t.owner?.gk)
  assert.equal(t.stats[1][2], 1)
})
test('Tüm başlangıç kadroları ile maç tamamlanır', () => {
  for (const size of [2, 5, 7, 11]) {
    const s = game(size)
    s.owner.bot = true
    run(s, 60 * 350)
    assert.ok(s.done)
    assert.equal(s.time, 0)
    for (const p of s.players) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z))
    assert.equal(s.players.filter((p) => p.gk).length, 2)
  }
})

function friends(a = 1, b = 1, skill = 1) {
  const members = Array.from({ length: a + b }, (_, i) => ({
    id: 'P' + i,
    name: 'P' + i,
    t: i < a ? 0 : 1,
    num: i + 2,
  }))
  const m = new Match({ size: 11, minutes: 3, online: true, skill, side: 0 }, members)
  m.lock = 0
  m.intro = false
  return m
}
function checkTeam(m, a, b) {
  assert.deepEqual(
    [0, 1].map((t) => m.players.filter((p) => p.t === t && !p.bot).length),
    [a, b],
  )
  assert.equal(m.players.length, a + b + 2)
  assert.equal(m.players.filter((p) => p.bot).length, 2)
  assert.equal(m.players.filter((p) => p.gk && p.bot).length, 2)
}
test('Özel maçta yalnızca katılanlar ve iki kaleci var', () => {
  for (const [a, b] of [
    [1, 5],
    [4, 4],
    [7, 1],
    [1, 1],
    [19, 28],
  ]) {
    const m = friends(a, b)
    checkTeam(m, a, b)
    m.join({ id: 'extra', name: 'Son', t: 1 })
    checkTeam(m, a, b + 1)
    m.leave('P0')
    checkTeam(m, a - 1, b + 1)
    run(m, 100)
  }
})
test('Yön bırakıldığında oyuncu durur ve bot veya rakip iterek yürütemez', () => {
  const m = friends(),
    p = m.owner,
    other = m.players.find((q) => q.id === 'P1')
  m.inputs[p.id] = { ...neutral(), sprint: true, z: -1 }
  run(m, 30)
  const pose = [p.x, p.z, p.yaw]
  m.inputs[p.id] = neutral()
  other.x = p.x
  other.z = p.z - 1.3
  m.inputs[other.id] = { ...neutral(), z: 1 }
  run(m, 90)
  assert.deepEqual([p.x, p.z, p.yaw], pose)
  assert.equal(p.vx, 0)
  assert.equal(p.vz, 0)
  const f = game(),
    u = f.owner
  run(f, 120)
  assert.deepEqual([u.x, u.z], [0, 0.72])
})
test('Çalım kendi kendine hareket oluşturmaz. Yön ve top kontrolü gerekir', () => {
  const m = friends(),
    p = m.owner
  m.inputs[p.id] = { ...neutral(), act: 'cut' }
  run(m, 3)
  assert.equal(p.cut, 0)
  assert.equal(p.x, 0)
  m.inputs[p.id] = { ...neutral(), x: 1, act: 'cut' }
  run(m, 7)
  assert.ok(p.cut > 0 && p.x > 0)
  const x = p.x
  m.inputs[p.id] = neutral()
  run(m, 60)
  assert.equal(p.x, x)
})
test('Kaleci seviyesi takım ayarından etkilenmez, sert ve yumuşak şutlar farklı sonuç verir', () => {
  for (const online of [false, true]) {
    const result = []
    for (const skill of [0, 1, 2]) {
      let goals = 0,
        saved = 0
      for (let range of [9, 13, 17, 21])
        for (let power of [0.2, 0.5, 0.85, 1])
          for (let side of [-0.37, 0, 0.37]) {
            let m = online ? friends(1, 1, skill) : game(2)
            m.cfg.skill = skill
            const p = m.owner
            p.z = -Z + range
            const g = m.players.find((q) => q.gk && q.t === 1)
            g.z = -Z + Math.max(1, range * 0.1)
            m.kick(p, 'shot', power, side, -1)
            for (let i = 0; i < 105 && !m.goal && !m.lock && !m.stats[1][2]; i++) m.step(1 / 60)
            goals += m.score[0]
            saved += m.stats[1][2]
          }
      assert.ok(goals >= 8 && saved >= 12)
      result.push([goals, saved])
    }
    assert.deepEqual(result[1], result[0])
    assert.deepEqual(result[1], result[2])
  }
})
test('Top boşta sekerek yavaşlar ve sonunda durur', () => {
  const m = friends()
  m.owner = null
  Object.assign(m.b, { x: 8, y: 1.1, z: 0, vx: 5, vy: 2, vz: 0 })
  let bounced = false
  for (let i = 0; i < 360; i++) {
    const last = m.b.vy
    run(m)
    if (last < 0 && m.b.vy > 0) bounced = true
  }
  assert.ok(bounced)
  assert.equal(m.b.y, R)
  assert.equal(m.b.vx, 0)
})
test('Şut göstergesi topun ilk saniyesindeki serbest uçuşla uyuşur', () => {
  for (const ax of [-0.32, 0, 0.32])
    for (const power of [0.2, 0.85, 1]) {
      const m = friends(),
        p = m.owner
      m.players.find((q) => q.id === 'P1').x = 22
      const v = shotVector(p, power, ax, -Math.sqrt(1 - ax * ax))
      const b = {
        x: p.x + v.dx * 0.84,
        z: p.z + v.dz * 0.84,
        y: 0.19,
        vx: v.dx * v.speed,
        vz: v.dz * v.speed,
        vy: v.loft,
        spin: v.spin,
      }
      m.kick(p, 'shot', power, ax, -Math.sqrt(1 - ax * ax))
      for (let i = 0; i < 60; i++) {
        integrateFreeBall(b, 1 / 60)
        run(m)
        assert.ok(Math.hypot(m.b.x - b.x, m.b.z - b.z, m.b.y - b.y) < 0.0001)
      }
    }
})

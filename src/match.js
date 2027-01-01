import { cleanProfile } from './teams.js'
export const X = 34,
  Z = 52.5,
  GOAL = 3.66,
  BAR = 2.44,
  R = 0.114
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const attack = (t) => (t ? 1 : -1)
const names =
  'Arda Efe Ege Ali Kerem Emir Can Ozan Eren Ata Kaan Berk Bora Emre Mete Onur Umut Ömer Orhan Cem Murat Selim'.split(
    ' ',
  )
const ball = () => ({ x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 })
export const neutral = () => ({ x: 0, z: 0, dx: 0, dz: 0, sprint: false, act: '', power: 0 })
// Coordinates are in metres, all timers are in seconds.
export function shotVector(p, power, dx, dz, skill = 1) {
  const d = attack(p.t)
  let spin = 0,
    loft,
    speed
  const range = Z - d * p.z

  if (p.bot || dz * d > 0.2) {
    let aim
    if (p.bot) {
      const spread = [4.85, 4.25, 3.85][skill]
      aim = (Math.random() < 0.5 ? -1 : 1) * (0.58 + Math.random() * (spread - 0.58))
    } else {
      // The camera and lateral keys select a side. A straight, soft shot stays central.
      const across = clamp(dx * d * 2.7, -1, 1)
      aim = 3.26 * across * d + clamp(p.x * 0.11, -0.7, 0.7)
      if (Math.abs(across) < 0.06 && power > 0.48)
        aim = (p.x < 0 ? -1 : 1) * 3.15 * clamp((power - 0.48) / 0.4, 0, 1)
      aim = clamp(aim, -3.45, 3.45)
    }
    const distance = Math.hypot(aim - p.x, range)
    const bend = clamp((aim - p.x) * 0.028, -0.31, 0.31)
    spin = d * bend * (0.62 + 0.38 * power)
    dx = aim - p.x + bend * distance * distance * 0.0125
    dz = d * (range + 0.14)
  }
  speed = 16.6 + 15.5 * power
  const flight = clamp(
    (Math.max(1, Math.hypot(dx, dz) - 0.72) / speed) * (1 + 0.0068 * Math.hypot(dx, dz)),
    0.18,
    1.6,
  )
  loft = clamp(
    (0.12 + (1.62 - 0.21 * clamp((range - 14) / 13, 0, 1)) * power * power) / Math.max(0.34, flight) +
      4.905 * flight,
    1.55,
    10.1,
  )

  const unit = Math.hypot(dx, dz) || 1
  return { dx: dx / unit, dz: dz / unit, speed, loft, spin }
}
export function integrateFreeBall(b, dt) {
  const onGrass = b.y <= R + 0.001 && b.vy === 0,
    speed = Math.hypot(b.vx, b.vz)
  const decel = onGrass ? 2.15 + speed * 0.155 : 0.013 * speed * speed
  const damp = Math.max(0, 1 - (dt * decel) / Math.max(speed, 0.001))
  const turn = b.spin * dt * (onGrass ? 0.22 : 1),
    c = Math.cos(turn),
    s = Math.sin(turn)
  const vx = b.vx,
    vz = b.vz
  b.x += vx * dt
  b.z += vz * dt
  b.vx = (vx * c - vz * s) * damp
  b.vz = (vz * c + vx * s) * damp
  b.spin *= Math.exp(-dt * (onGrass ? 2.1 : 0.68))
  if (!onGrass) {
    b.y += b.vy * dt - 4.905 * dt * dt
    b.vy -= 9.81 * dt
    if (b.y < R) {
      b.y = R
      b.vy = Math.abs(b.vy) * 0.54
      b.vx *= 0.93
      b.vz *= 0.93
      if (b.vy < 0.83) b.vy = 0
    }
  }
}
export class Match {
  constructor(cfg, members) {
    this.online = cfg.online === true
    this.cfg = this.online ? { ...cfg, skill: 1 } : cfg
    this.keeperLevel = 1
    this.players = []
    this.score = [0, 0]
    this.b = ball()
    this.time = cfg.minutes * 60
    this.clock = 0
    this.inputs = {}
    this.stats = [
      [0, 0, 0],
      [0, 0, 0],
    ]
    this.event = 0
    this.evt = ''
    this.notice = ''
    this.nt = 0
    this.goal = 0
    this.last = 0
    this.grace = 0
    this.owner = null
    this.intro = false
    this.lock = 0
    this.pickup = 0
    this.tick = 0
    for (let t = 0; t < 2; t++) {
      this.add({ id: 'k' + t, t, name: 'Kaleci', num: 1 }, true, true)
      for (const p of members) if (p.t === t) this.add(p)
      if (!this.online) this.fill(t)
    }
    this.restart(0, 'SANTRA')
    this.lock = 3.5
    this.nt = 3.5
    this.grace = 2.2
    this.intro = true
  }
  add(m, bot = false, gk = false) {
    const p = {
      ...cleanProfile(m),
      id: m.id,
      t: m.t,
      bot,
      gk,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      yaw: m.t ? Math.PI : 0,
      energy: 1,
      kick: 0,
      dive: 0,
      lunge: 0,
      cool: 0,
      hold: 0,
      think: 0,
      tx: 0,
      tz: 0,
      stride: 0,
      cut: 0,
      cutCooldown: 0,
      still: false,
    }
    this.players.push(p)
    return p
  }
  fill(t) {
    const list = this.players.filter((p) => p.t === t)
    const club = this.cfg.clubs?.[t]?.logo ?? t * 2
    while (list.length < this.cfg.size) {
      let i = 1
      while (list.some((p) => p.id === 'b' + t + '-' + i)) i++
      let num = i + 1
      while (list.some((p) => p.num === num)) num++
      list.push(
        this.add(
          {
            id: 'b' + t + '-' + i,
            t,
            name: names[(i + club * 5) % names.length],
            num,
            hair: (i + club) % 4,
            skin: (i + 2 * club) % 5,
          },
          true,
        ),
      )
    }
  }
  join(m) {
    if (this.players.some((p) => p.id === m.id)) return
    const bot = !this.online && this.players.find((p) => p.bot && !p.gk && p.t === m.t)
    if (bot) {
      Object.assign(bot, cleanProfile(m), { id: m.id, bot: false })
      return
    }
    const p = this.add(m)
    this.positions(m.t)
    p.x = p.hx
    p.z = p.hz
  }
  leave(id) {
    const p = this.players.find((p) => p.id === id)
    if (!p || p.gk) return
    delete this.inputs[id]
    if (this.online || this.players.filter((q) => q.t === p.t).length > this.cfg.size) {
      this.players.splice(this.players.indexOf(p), 1)
      if (this.owner === p) this.owner = null
      if (this.target === p) this.target = null
      this.positions(p.t)
    } else {
      p.bot = true
      p.name = 'Yedek'
      p.id = 'sub' + this.tick + '-' + id
    }
  }
  positions(t) {
    let list = this.players.filter((p) => p.t === t && !p.gk),
      n = list.length,
      k = 0
    if (!n) return
    list[0].hx = 0
    list[0].hz = -attack(t) * 2
    const backs = Math.round((n - 1) * 0.43),
      mid = Math.ceil((n - 1 - backs) * 0.6)
    for (const [cnt, z, w] of [
      [n - 1 - backs - mid, 8, 21],
      [mid, 21, 24],
      [backs, 36, 20],
    ]) {
      for (let i = 0; i < cnt; i++) {
        const p = list[++k]
        p.hx = cnt === 1 ? (z === 8 ? 13 : -12) : ((i - (cnt - 1) / 2) * 2 * w) / Math.max(cnt, 2)
        p.hz = -attack(t) * (z + (i % 2) * 2)
      }
    }
  }
  alert(txt, d = 1.5) {
    this.notice = txt
    this.nt = d
  }
  sound(type) {
    this.evt = type
    this.event++
  }
  restart(t, txt) {
    this.b = ball()
    for (let a = 0; a < 2; a++) {
      this.positions(a)
      for (const p of this.players.filter((q) => q.t === a)) {
        p.x = p.gk ? 0 : p.hx
        p.z = p.gk ? -attack(a) * (Z - 2) : p.hz
        if (a !== t && Math.abs(p.z) < 10 && Math.abs(p.x) < 10) p.z = -attack(a) * 10
        p.yaw = a ? Math.PI : 0
        p.vx =
          p.vz =
          p.kick =
          p.cool =
          p.lunge =
          p.dive =
          p.think =
          p.stumble =
          p.cut =
          p.cutCooldown =
          p.stride =
            0
      }
    }
    const p = this.players.find((p) => !p.gk && p.t === t)
    if (!p) {
      this.owner = null
      return
    }
    p.z = -attack(t) * 0.72
    this.possess(p)
    this.lock = 1.55
    this.grace = 1.4
    this.alert(txt, 1.55)
    this.sound('whistle')
  }
  possess(p) {
    this.exempt = false
    this.flagged = null
    this.target = null
    this.owner = p
    this.last = p.t
    this.lastName = p.name
    p.hold = 0
    p.think = 0
    this.grace = 0.66
    p.control = 0
    Object.assign(this.b, { y: R, vy: 0, vx: 0, vz: 0, spin: 0 })
  }
  dead(t, x, z, label, gk = false) {
    const b = (this.b = ball())
    b.x = x
    b.z = z
    const p = this.players.filter((p) => p.t === t && p.gk === gk).sort((a, c) => dist(a, b) - dist(c, b))[0]
    if (!p) {
      this.owner = null
      return
    }
    const angle = Math.atan2(x, z - attack(t) * 18)
    p.x = x + Math.sin(angle) * 0.66
    p.z = z + Math.cos(angle) * 0.66
    p.yaw = angle
    p.vx = p.vz = 0
    for (const q of this.players)
      if (q.bot && q.t !== t && dist(q, p) < 5) {
        q.z *= 0.8
        q.x *= 0.8
      }
    this.possess(p)
    this.exempt = ['KORNER', 'TAÇ', 'AUT'].includes(label)
    this.grace = 1.25
    this.lock = 0.78
    this.alert(label, 1.3)
    this.sound('whistle')
  }
  kick(p, type, power = 0.6, ax = 0, az = 0) {
    const b = this.b,
      d = attack(p.t)
    let dx = ax,
      dz = az,
      mag = Math.hypot(dx, dz),
      speed = 15,
      loft = 1.2
    if (mag < 0.1) {
      dx = -Math.sin(p.yaw)
      dz = -Math.cos(p.yaw)
    } else {
      dx /= mag
      dz /= mag
    }
    if (type === 'shot') {
      this.stats[p.t][0]++
      const v = shotVector(p, power, dx, dz, this.cfg.skill)
      dx = v.dx
      dz = v.dz
      loft = v.loft
      speed = v.speed
      b.spin = v.spin
    } else {
      let best = -Infinity,
        target = null
      // Freeze the offside line at contact. Only the receiver can trigger a restart.
      const line = this.players
        .filter((q) => q.t !== p.t)
        .map((q) => d * q.z)
        .sort((a, b) => b - a)[1]
      const limit = Math.max(0, d * b.z, line ?? Z)
      this.flagged = new Set(
        this.exempt
          ? []
          : this.players.filter((q) => q !== p && q.t === p.t && q.z * d > limit + 0.12).map((q) => q.id),
      )
      for (const q of this.players)
        if (q !== p && q.t === p.t && !q.gk) {
          const r = dist(q, p)
          if (r < 1 || (p.bot && this.flagged.has(q.id))) continue
          const dot = ((q.x - p.x) * dx + (q.z - p.z) * dz) / r
          const score =
            dot * 27 - r * 0.32 + (q.z - p.z) * d * 0.33 + (q.call > 0 ? 42 : 0) + (p.bot && !q.bot ? 5 : 0)
          if (score > best && (dot > -0.2 || p.bot)) {
            target = q
            best = score
          }
        }
      let range = 18
      if (target) {
        range = dist(target, p)
        let lead = clamp(range / 22, 0.15, 1.38)
        dx = target.x + target.vx * lead - p.x
        dz = target.z + target.vz * lead - p.z
        target.call = 0
        this.target = target
      }
      speed = clamp(8 + range * 0.49, 9, 27)
      loft = clamp(0.28 + range * 0.016, 0.32, 1.2)
      b.spin = clamp((p.vx * dz - p.vz * dx) * 0.00015, -0.05, 0.05)
      if (type === 'lob') {
        loft = clamp((range / speed) * 5.6, 4.5, 10.5)
        speed *= 0.94
      }
      this.stats[p.t][1]++
    }
    mag = Math.hypot(dx, dz) || 1
    dx /= mag
    dz /= mag
    p.yaw = Math.atan2(-dx, -dz)
    p.kick = 0.34
    p.cool = 0.34
    this.owner = null
    b.x = p.x + dx * 0.84
    b.z = p.z + dz * 0.84
    b.y = 0.19
    b.vx = dx * speed
    b.vz = dz * speed
    b.vy = loft
    const goalie = this.players.find((q) => q.gk && q.t !== p.t)
    if (goalie) goalie.reaction = 0.155
    this.pickup = 0.09
    this.last = p.t
    this.lastName = p.name
    this.sound(type === 'shot' ? 'shoot' : 'kick')
  }
  ai(p) {
    const d = attack(p.t),
      b = this.b,
      o = this.owner,
      r = dist(p, b),
      own = o && p.t === o.t,
      depth = Z - p.z * d
    const skill = this.cfg.skill,
      rival = p.t !== this.cfg.side
    let x = p.x,
      z = p.z,
      run = false
    if (p.gk) {
      if (o === p) {
        p.yaw = p.t ? Math.PI : 0
        if (p.hold > 1.25) this.kick(p, 'lob', 0.5, 0, d)
        return neutral()
      }
      const close = Z + b.z * d
      let arrival = b.vz * d < -0.1 ? (p.z - b.z) / b.vz : -1
      const rush = close < 13 && Math.abs(b.x) < 10 && !own
      z = -d * (Z - (rush ? clamp(close * 0.42, 1, 4.6) : clamp(close * 0.086, 1, 4.4)))
      x = clamp((b.x * 16) / (close + 15), -3.12, 3.12)
      if (!o && arrival > 0 && arrival < 0.7 && !(p.reaction > 0)) {
        const tx = b.x + arrival * b.vx - 0.38 * b.vz * b.spin * arrival * arrival
        x = clamp(tx, -3.85, 3.85)
        if (arrival < 0.24 && Math.abs(tx - p.x) > 0.51 && p.cool <= 0 && Math.abs(tx) < 5) {
          p.dive = Math.sign(tx - p.x) * 0.65
          p.cool = 0.72
        }
      }
      if (p.reaction > 0) {
        x = p.x
        z = p.z
      }
      if (!o && close < 15 && Math.abs(b.x) < 13 && Math.hypot(b.vx, b.vz) < 7) {
        x = b.x
        z = b.z
      }
      run = true
    } else if (o === p) {
      const nearest = this.players
        .filter((q) => q.t !== p.t && !q.gk)
        .reduce((a, q) => (!a || dist(q, p) < dist(a, p) ? q : a), null)
      const danger = nearest && dist(nearest, p) < 3.15
      const called = this.players.find((q) => q.t === p.t && q.call > 0 && q !== p)
      if (this.exempt && p.hold > 0.46) {
        this.kick(p, 'lob', 0.5, -p.x, d * 16)
        return neutral()
      }
      if (p.hold > 0.19 && ((depth < 21 && Math.abs(p.x) < 16) || (depth < 27 && danger))) {
        this.kick(p, 'shot', 0.48 + Math.random() * 0.45)
        return neutral()
      }
      if ((p.hold > 0.35 && called) || (p.hold > 0.58 && danger) || (p.hold > 3.3 && depth > 20)) {
        const candidate = this.players.some((q) => q !== p && q.t === p.t && !q.gk)
        if (candidate) {
          this.kick(p, Math.random() < 0.21 ? 'lob' : 'pass', 0.55, -p.x, d * 24)
          return neutral()
        }
      }
      x = p.x * 0.58 + Math.sin(this.clock * 1.65 + p.num) * 3
      z = d * Z
      if (danger) x += nearest.x > p.x ? -9 : 9
      run = true
    } else {
      const chaser = this.chase[p.t] === p
      if (!o && this.target === p) {
        x = b.x + b.vx * 0.22
        z = b.z + b.vz * 0.22
        run = true
      } else if (!own && chaser && (!this.target || this.target.t !== p.t)) {
        let lead = clamp(r / 18, 0.04, 0.85)
        x = b.x + (o ? o.vx : b.vx) * lead
        z = b.z + (o ? o.vz : b.vz) * lead
        run = true
        if (
          o &&
          p.cool <= 0 &&
          r < 1.44 &&
          this.grace <= 0 &&
          Math.random() < 0.045 + (rival ? skill : 1) * 0.03
        )
          this.tackle(p)
      } else {
        let offset = own || (!o && this.last === p.t) ? 26 : 6
        z = clamp(p.hz + b.z * 0.54 + d * offset, -Z + 4, Z - 4)
        x = clamp(p.hx + b.x * 0.36, -X + 2, X - 2)
        if (own && Math.abs(x - o.x) < 4.4 && Math.abs(z - o.z) < 8)
          x = clamp(x + (p.num % 2 ? 8 : -8), -X + 2, X - 2)
        if (!own && r < 10 && Math.abs(p.hz) > 24) {
          x = b.x * 0.88
          z = b.z - d * 1.5
        }
        run = Math.abs(z - p.z) > 10
      }
    }
    let dx = x - p.x,
      dz = z - p.z,
      m = Math.hypot(dx, dz)
    return { x: dx / Math.max(m, 0.75), z: dz / Math.max(m, 0.75), sprint: run }
  }
  tackle(p) {
    const o = this.owner
    if (p.cool > 0 || o === p || p.gk) return
    p.cool = 0.86
    p.lunge = 0.28
    if (o && o.t !== p.t && dist(p, this.b) < (p.bot ? 1.72 : 2.45) && this.grace <= 0 && !o.gk) {
      o.stumble = 0.65
      o.cool = 0.8
      o.kick = 0.25
      this.possess(p)
      this.grace = 0.82
      this.sound('kick')
    }
  }
  step(dt) {
    if (this.done) return
    this.tick++
    this.nt -= dt
    if (this.goal > 0) {
      const b = this.b,
        dir = this.conceded === 1 ? -1 : 1
      this.goal -= dt
      b.y += b.vy * dt
      b.vy -= 9.81 * dt
      b.z += b.vz * dt
      b.x += b.vx * dt
      if (b.y < R) {
        b.y = R
        b.vy = Math.abs(b.vy) * 0.4
      }
      if (b.y > BAR - R) {
        b.y = BAR - R
        b.vy = -Math.abs(b.vy) * 0.35
      }
      if (Math.abs(b.x) > GOAL - R) {
        b.x = Math.sign(b.x) * (GOAL - R)
        b.vx *= -0.32
      }
      const net = Z + 2.33 - 0.49 * b.y
      if (dir * b.z > net) {
        b.z = dir * net
        b.vz = -dir * Math.abs(b.vz) * 0.18
      }
      b.vx *= 0.963
      b.vz *= 0.953
      for (const q of this.players) {
        q.vx = q.vz = 0
        q.kick = Math.max(0, q.kick - dt)
        q.dive = 0
      }
      if (this.goal <= 0) this.restart(this.conceded, 'SANTRA')
      return
    }
    if (this.lock > 0) {
      this.lock -= dt
      if (this.lock <= 0 && this.intro) {
        this.intro = false
        this.sound('whistle')
      }
      return
    }
    this.time = Math.max(0, this.time - dt)
    this.clock += dt
    this.grace -= dt
    this.pickup -= dt
    if (!this.time) {
      this.done = true
      this.sound('end')
      return
    }
    const b = this.b
    this.chase = [null, null]
    for (const p of this.players)
      if (!p.gk && p.bot && (!this.chase[p.t] || dist(p, b) < dist(this.chase[p.t], b))) this.chase[p.t] = p
    for (const p of this.players) {
      p.cut = Math.max(0, p.cut - dt)
      p.cutCooldown = Math.max(0, p.cutCooldown - dt)
      p.stumble = Math.max(0, (p.stumble || 0) - dt)
      p.reaction = (p.reaction || 0) - dt
      p.cool -= dt
      p.kick = Math.max(0, p.kick - dt)
      p.lunge = Math.max(0, p.lunge - dt)
      p.call = Math.max(0, (p.call || 0) - dt)
      p.dive = Math.sign(p.dive) * Math.max(0, Math.abs(p.dive) - dt)
      if (this.owner === p) {
        p.hold += dt
        if (this.exempt && p.hold > 2.4) this.exempt = false
      }
      const input = p.bot ? this.ai(p) : this.inputs[p.id] || neutral()
      let x = input.x || 0,
        z = input.z || 0,
        mag = Math.hypot(x, z)
      p.still = !p.bot && mag < 0.065
      if (p.still) {
        p.vx = p.vz = x = z = 0
        mag = 0
        p.cut = 0
      }
      if (!p.bot && input.act) {
        let a = input.act
        input.act = ''
        if (a === 'cut') {
          if (this.owner === p && mag > 0.1 && p.cutCooldown <= 0 && p.energy > 0.17) {
            p.cut = 0.38
            p.cutCooldown = 1.15
            p.energy -= 0.115
            this.grace = Math.max(this.grace, 0.26)
          }
        } else if (a === 'pass' && this.owner !== p) {
          p.call = 2
          this.alert(p.name + ' pas istiyor', 0.9)
        } else if (a === 'tackle') this.tackle(p)
        else if (this.owner === p) this.kick(p, a, clamp(input.power || 0.4, 0.08, 1), input.dx, input.dz)
      }
      const running = input.sprint && p.energy > 0.045 && mag > 0.2
      let speed = running ? 8.65 : 5.78
      if (p.bot && p !== this.owner && this.owner && p.t !== this.owner.t && dist(p, b) < 9) speed *= 0.87
      if (p.bot) speed *= p.t === this.cfg.side ? 0.95 : [0.82, 0.97, 1.065][this.cfg.skill]
      if (p === this.owner) speed *= p.bot ? 0.974 : 0.962
      if (p.gk) speed = p.dive ? 6.15 : 4.75
      if (p.lunge) speed *= 1.32
      if (p.stumble) speed *= 0.2
      p.energy = clamp(p.energy + dt * (running ? -0.082 : 0.065), 0, 1)
      if (p.cut > 0) speed *= 1 + 0.39 * Math.sin((p.cut / 0.38) * Math.PI)
      const reverse = p.vx * x + p.vz * z < 0
      const a = Math.min(1, dt * (p.gk ? 13 : p.bot ? 8 : reverse ? 29 : 16))
      p.vx += ((x * speed) / Math.max(1, mag) - p.vx) * a
      p.vz += ((z * speed) / Math.max(1, mag) - p.vz) * a
      p.stride = (p.stride + Math.hypot(p.vx, p.vz) * dt) % 1000
      p.x += p.vx * dt
      p.z += p.vz * dt
      if (p.kick < 0.2) {
        if (p.bot && (p.gk || mag < 0.05) && this.owner !== p) p.yaw = Math.atan2(p.x - b.x, p.z - b.z)
        else if (mag > 0.05) p.yaw = Math.atan2(-x, -z)
      }
    }
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i]
      for (let j = i + 1; j < this.players.length; j++) {
        const q = this.players[j]
        const spacing = p.bot && q.bot && p.t === q.t ? 2.15 : p.t === q.t ? 1.52 : 0.86
        if (Math.abs(p.x - q.x) > spacing || Math.abs(p.z - q.z) > spacing) continue
        let r = dist(q, p) || 0.001
        if (r < spacing) {
          // Prevent collisions from walking a stationary human across the pitch.
          if (p.still && q.still) continue
          const w = p.still ? 0 : q.still ? 1 : 0.5,
            push = spacing - r
          const dx = ((q.x - p.x) / r || (q.z === p.z ? 1 : 0)) * push,
            dz = ((q.z - p.z) / r) * push
          p.x -= w * dx
          p.z -= w * dz
          q.x += (1 - w) * dx
          q.z += (1 - w) * dz
        }
      }
      p.x = clamp(p.x, -X - 0.1, X + 0.1)
      p.z = clamp(p.z, -Z - 0.1, Z + 0.1)
    }
    if (this.owner) {
      const p = this.owner,
        pace = Math.min(1, Math.hypot(p.vx, p.vz) / 8.5)
      const stroke = p.stride * 2.75
      const cut = p.cut > 0 ? Math.sin((p.cut / 0.38) * Math.PI) : 0
      const lead = p.gk ? 0.31 : 0.69 + pace * (0.37 + 0.22 * Math.sin(stroke)) - 0.16 * cut
      const foot = p.gk ? 0 : 0.26 + pace * 0.14 * Math.sin(stroke * 0.5) - cut * 0.62
      const x = p.x - Math.sin(p.yaw) * lead + Math.cos(p.yaw) * foot
      const z = p.z - Math.cos(p.yaw) * lead - Math.sin(p.yaw) * foot
      const follow = 1 - Math.exp(-dt * (p.gk ? 32 : 22))
      p.control = (p.control || 0) + dt
      b.x += (x - b.x) * follow
      b.z += (z - b.z) * follow
      b.y += ((p.gk ? 1 : R + 0.071 * pace * Math.max(0, Math.sin(stroke + 0.4))) - b.y) * follow
      if (!p.gk && this.grace <= 0)
        for (const q of this.players)
          if (q.t !== p.t && q.cool < 0.08 && dist(q, b) < (q.gk ? 1.38 : 0.59)) {
            p.cool = 0.85
            p.stumble = 0.65
            this.possess(q)
            this.grace = 0.86
            this.sound(q.gk ? 'save' : 'kick')
            if (q.gk) this.stats[q.t][2]++
            break
          }
    } else {
      integrateFreeBall(b, dt)
      if (
        Math.abs(Math.abs(b.z) - Z) < 0.2 &&
        ((Math.abs(Math.abs(b.x) - GOAL) < 0.16 && b.y <= BAR + 0.1) ||
          (Math.abs(b.y - BAR) < 0.14 && Math.abs(b.x) < GOAL))
      ) {
        b.vz = -Math.sign(b.z) * Math.abs(b.vz) * 0.68
        b.z = Math.sign(b.z) * (Z - 0.21)
        this.sound('post')
      }
      if (this.target && Math.hypot(b.vx, b.vz) < 2) this.target = null
      if (this.pickup <= 0)
        for (const p of this.players) {
          let r = dist(p, b),
            spd = Math.hypot(b.vx, b.vz)
          if (p.gk) {
            let reach = p.dive ? 1.25 : 0.91,
              height = p.dive ? 2.12 : p.reaction <= 0 ? 2.39 : 2.08
            if (r < reach && b.y < height && p.kick === 0 && Math.abs(b.z) < Z) {
              if (spd > 18 && r > 0.78) {
                b.vx = (b.x - p.x >= 0 ? 1 : -1) * (7 + spd * 0.2)
                b.vz = attack(p.t) * 6
                b.vy = 3.6
                this.pickup = 0.24
                this.last = p.t
              } else this.possess(p)
              if (spd > 7) {
                this.stats[p.t][2]++
                this.sound('save')
                this.alert('KURTARIŞ!', 1)
              }
              break
            }
          } else if (
            r < (spd > 19 ? 0.44 : 1.04) &&
            b.y < (spd > 19 ? 1.5 : 1.05) &&
            p.cool <= 0 &&
            Math.abs(b.z) < Z
          ) {
            if (this.flagged?.has(p.id)) {
              this.dead(1 - p.t, p.x, p.z, 'OFSAYT')
              return
            }
            this.possess(p)
            this.sound('touch')
            break
          }
        }
    }
    if (Math.abs(b.z) > Z + R) {
      const attacking = b.z < 0 ? 0 : 1,
        defending = 1 - attacking
      if (Math.abs(b.x) < GOAL && b.y < BAR) {
        this.score[attacking]++
        this.goal = 2.8
        if (this.owner) b.vz = Math.sign(b.z) * 8
        this.conceded = defending
        this.owner = null
        this.alert(this.last === attacking ? this.lastName : 'Kendi kalesine', 2.8)
        this.sound('goal')
      } else if (this.last === defending)
        this.dead(attacking, Math.sign(b.x) * (X - 0.55), Math.sign(b.z) * (Z - 0.55), 'KORNER')
      else this.dead(defending, 0, Math.sign(b.z) * (Z - 5.4), 'AUT', true)
    } else if (Math.abs(b.x) > X + R) this.dead(1 - this.last, Math.sign(b.x) * (X - 0.4), b.z, 'TAÇ')
  }
}

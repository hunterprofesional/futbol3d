import * as T from 'three'
import { arena, makeCanvas, texture, mesh } from './stadium.js'
import { footballer, dispose, football } from './player.js'
import { clamp } from './match.js'

// Keep nearby runners in frame without hiding meshes or steering the player's aim.
export function chaseCamera(cam, controls, focus, me, roster, width, previous, dt) {
  const sx = Math.sin(controls.yaw),
    cz = Math.cos(controls.yaw)
  const distance = controls.zoom * (width < 700 ? 1.13 : 1)
  const shoulder = width < 620 ? 0.96 : 1.58
  let target = 0
  for (const p of roster) {
    if (p.id === me.id) continue
    const dx = p.x - me.x,
      dz = p.z - me.z
    const behind = dx * sx + dz * cz
    if (behind <= 0 || behind >= 7.5) continue
    const offset = Math.abs(dx * cz - dz * sx - (behind * shoulder) / distance)
    // Fade the framing change at the edges so crossing the camera never causes a cut.
    const factor = Math.min(1, behind / 0.85, (7.5 - behind) / 2.7, (3.1 - offset) / 1.8)
    if (factor > target) target = factor
  }
  target = target * target * (3 - 2 * target)
  const amount =
    previous == null
      ? target
      : previous + (target - previous) * (1 - Math.exp(-dt * (target > previous ? 6 : 2.6)))
  const back = distance + amount * clamp(2.9 - 0.18 * distance, 0.5, 2.15)
  const ahead = 3.55 - 2.15 * amount
  cam.position.set(
    focus.x + sx * back + cz * shoulder,
    1.32 + 0.32 * back + controls.pitch + 1.36 * amount,
    focus.z + cz * back - sx * shoulder,
  )
  cam.lookAt(focus.x - sx * ahead, 1.49 - 0.32 * amount, focus.z - cz * ahead)
  cam.fov = width < 700 ? 69 : 62
  return amount
}

export function sceneSetup(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(50, 1, 0.045, 650)
  const stadium = arena(scene),
    players = new Map(),
    ball = football(scene)
  const dot = makeCanvas(128, 128),
    grad = dot.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#000d')
  grad.addColorStop(0.5, '#0007')
  grad.addColorStop(1, '#0000')
  dot.fillStyle = grad
  dot.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({ map: texture(dot), transparent: true, depthWrite: false })
  function shade(w, h) {
    let m = mesh(scene, new T.PlaneGeometry(w, h), shadow)
    m.rotation.x = -Math.PI * 0.5
    return m
  }
  const bshadow = shade(0.56, 0.51),
    mark = mesh(
      scene,
      new T.RingGeometry(0.54, 0.58, 48),
      new T.MeshBasicMaterial({ color: 0xdaff40, side: T.DoubleSide }),
    )
  mark.rotation.x = -Math.PI * 0.5
  let heroKey = '',
    hero,
    menu = true,
    width = 0,
    height = 0,
    quality = 1,
    score = '',
    teams,
    drag = 0,
    smooth = new T.Vector3(),
    first = true,
    chase = null
  const tmp = new T.Vector3(),
    pos = new T.Vector3()
  const view = {
    tour: false,
    mode: 0,
    az: 0,
    tilt: 0,
    yaw: 0,
    zoom: 5.88,
    follow: false,
    heroAngle: 0,
    pitch: 0,
    resize(q = quality) {
      quality = q
      renderer.shadowMap.enabled = q !== 0
      width = innerWidth
      height = innerHeight
      cam.aspect = width / height
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          [0.78, 1.28, 1.75][quality],
          Math.sqrt([920000, 2020000, 3460000][q] / (width * height)),
        ),
      )
      renderer.setSize(width, height, false)
      cam.updateProjectionMatrix()
    },
    show(p, t, all) {
      menu = true
      score = ''
      teams = all
      stadium.theme(all)
      for (const item of players.values()) {
        dispose(item.root)
        item.shadow.geometry.dispose()
        scene.remove(item.shadow)
      }
      players.clear()
      const signature = JSON.stringify([p, t])
      if (heroKey !== signature) {
        if (hero) dispose(hero.root)
        hero = footballer(scene, p, t, true)
        heroKey = signature
      }
      mark.visible = false
      ball.obj.visible = bshadow.visible = false
      stadium.board(...all.map((k) => k.name))
      this.heroAngle = 0
    },
    start(t, side) {
      menu = false
      for (const item of players.values()) {
        dispose(item.root)
        item.shadow.geometry.dispose()
        scene.remove(item.shadow)
      }
      players.clear()
      teams = t
      stadium.theme(t)
      score = ''
      hero.root.visible = false
      this.yaw = side ? Math.PI : 0
      this.pitch = 0
      this.follow = false
      first = true
      chase = null
      mark.visible = ball.obj.visible = bshadow.visible = true
      cam.clearViewOffset()
    },
    project(x, y, z) {
      tmp.set(x, y, z).project(cam)
      return [(tmp.x + 1) * 0.5 * width, (1 - tmp.y) * 0.5 * height, tmp.z < 1 && tmp.z > 0]
    },
    frame(dt, time, state, me) {
      if (innerWidth !== width || innerHeight !== height) this.resize()
      if (this.tour) {
        hero.root.visible = false
        cam.clearViewOffset()
        this.az += dt * (this.mode === 1 ? 0.12 : 0.065)
        const u = this.az
        if (this.mode === 0) {
          cam.position.set(39 * Math.sin(u), 32 + this.tilt * 22, 51 * Math.cos(u))
          cam.lookAt(0, 6, 0)
          cam.fov = width < height ? 88 : 74
        } else if (this.mode === 1) {
          cam.position.set(3 * Math.sin(u), 1.8, 3 * Math.cos(u))
          cam.lookAt(-32 * Math.sin(u), 7 + this.tilt * 19, -32 * Math.cos(u))
          cam.fov = 74
        } else {
          cam.position.set(72 * Math.sin(u), 40 + this.tilt * 11, 80 * Math.cos(u))
          cam.lookAt(0, 3, 0)
          cam.fov = 78
        }
        cam.updateProjectionMatrix()
        stadium.update(time, 0, 0, false)
      } else if (menu) {
        hero.root.visible = true
        const slim = width / height < 0.94,
          angle = -0.55 + 0.025 * Math.sin(time * 0.23)
        hero.animate(
          {
            x: 0,
            z: 0,
            yaw: angle + 0.4 + Math.sin(time * 0.31) * 0.043 + this.heroAngle,
            vx: 0,
            vz: 0,
            dive: 0,
            kick: 0,
          },
          dt,
          time,
        )
        cam.fov = slim ? 56 : 46
        const rad = slim ? 2.06 : 1.63 + 0.016 * Math.cos(time * 0.4)
        cam.position.set(Math.sin(angle) * rad, slim ? 1.25 : 0.953, Math.cos(angle) * rad)
        cam.lookAt(0, slim ? 0.91 : 1.257, 0)
        cam.setViewOffset(
          width,
          height,
          -width * (slim ? 0.15 : 0.245),
          slim ? -height * 0.031 : 0,
          width,
          height,
        )
        stadium.update(time, 0, 0, true)
      } else if (me) {
        const b = state.b,
          s = state.score.join('  :  ')
        if (score !== s) {
          stadium.board(teams[0].name, teams[1].name, s)
          score = s
        }
        const live = new Set()
        for (let p of state.players) {
          live.add(p.id)
          let o = players.get(p.id)
          if (!o) {
            o = footballer(scene, p, teams[p.t])
            o.shadow = shade(1.35, 1.16)
            players.set(p.id, o)
          }
          p.carrying = state.owner?.id === p.id
          p.celebrate = state.goal > 0 && p.t !== state.conceded
          o.animate(p, dt, time)
          o.shadow.position.set(p.x, 0.018, p.z)
        }
        for (let [id, o] of players)
          if (!live.has(id)) {
            dispose(o.root)
            o.shadow.geometry.dispose()
            scene.remove(o.shadow)
            players.delete(id)
          }
        ball.ball.rotation.x += (b.z - ball.obj.position.z) * 8
        ball.ball.rotation.z -= (b.x - ball.obj.position.x) * 8
        ball.obj.scale.setScalar(1.115)
        ball.obj.position.set(b.x, b.y, b.z)
        bshadow.position.set(b.x, 0.014, b.z)
        bshadow.scale.setScalar(clamp(1 - b.y * 0.085, 0.45, 1))
        mark.position.set(me.x, 0.021, me.z)
        let yaw = this.yaw
        if (this.follow && Math.hypot(me.x - b.x, me.z - b.z) > 1.35) {
          let dif = Math.atan2(me.x - b.x, me.z - b.z) - yaw
          yaw += Math.atan2(Math.sin(dif), Math.cos(dif)) * (1 - Math.exp(-dt * 6))
          this.yaw = yaw
        }
        pos.set(me.x, 0, me.z)
        if (first || smooth.distanceTo(pos) > 6) {
          smooth.copy(pos)
          chase = null
        }
        first = false
        smooth.lerp(pos, 1 - Math.exp(-17 * dt))
        chase = chaseCamera(cam, this, smooth, me, state.players, width, chase, dt)
        if (state.intro && state.lock > 0) {
          const a = clamp((state.lock - 0.18) / 3.32, 0, 1),
            p = a * a * (3 - 2 * a),
            d = me.t ? -1 : 1
          cam.position.x += d * p * (32 - 14 * p)
          cam.position.y += p * 26
          cam.position.z += d * p * 35
          // Blend from the current framing so the end of the intro is continuous.
          const ahead = 3.55 - 2.15 * chase * (1 - p)
          cam.lookAt(
            smooth.x - Math.sin(yaw) * ahead,
            1.49 - 0.32 * chase * (1 - p) + 4 * p,
            smooth.z - Math.cos(yaw) * ahead,
          )
          cam.fov += 7 * p
        }
        if (state.goal > 0) {
          const side = state.conceded === 1 ? -1 : 1
          const progress = 2.8 - state.goal
          cam.position.set(-side * (9 - progress), 3.25 + progress * 0.4, side * (44.5 + progress * 0.55))
          cam.lookAt(0, 1.1, side * 52.7)
          cam.fov = 52 - progress * 2
        }
        cam.updateProjectionMatrix()
        stadium.update(time, me.x, me.z, false, quality)
      }
      renderer.render(scene, cam)
    },
  }
  view.resize()
  return view
}

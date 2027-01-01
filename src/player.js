import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeCanvas, texture, mesh, rng, basic } from './stadium.js'
import { ink, upper, skins, hairs, picture } from './teams.js'
import { clamp } from './match.js'
const PI = Math.PI
const lit = (color, map = null) =>
  new T.MeshStandardMaterial({ color, map, roughness: 0.83, side: T.DoubleSide })
const group = (g, x = 0, y = 0, z = 0) => {
  const o = new T.Group()
  g.add(o)
  o.position.set(x, y, z)
  return o
}
function ellipse(g, m, x, y, z, w, h, d, n = 10) {
  return mesh(g, new T.SphereGeometry(1, n, Math.max(5, (n * 0.72) | 0)).scale(w, h, d), m, x, y, z)
}
// Elliptical cross sections from the bottom up. The back is centred on U = .5.
function loft(g, m, rows, n = 16, fold = 0) {
  let pos = [],
    uv = [],
    idx = []
  for (let j = 0; j < rows.length; j++) {
    let [y, w, d, c = 0, off = 0] = rows[j]
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        t = PI * (u * 2 - 1),
        a =
          fold *
          (0.006 * Math.sin(9 * t + y * 13) +
            0.003 * Math.sin(t * 18 - y * 26) +
            0.002 * Math.sin(t * 4 - y * 68))
      pos.push((w + a) * Math.sin(t) + off, y, (d + a) * Math.cos(t) + c)
      uv.push(u, (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]))
      let k = j * (n + 1) + i
      if (j && i) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  }
  let geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  return mesh(g, geom, m)
}
function mergeParts(g) {
  const materials = new Set(g.children.filter((o) => o.isMesh).map((o) => o.material))
  for (const m of materials) {
    let items = g.children.filter((o) => o.material === m)
    if (items.length <= 1) continue
    let geos = items.map((o) => {
      o.updateMatrix()
      g.remove(o)
      return o.geometry.applyMatrix4(o.matrix)
    })
    let merged = mergeGeometries(geos)
    mesh(g, merged, m)
    geos.forEach((v) => v.dispose())
  }
}
function kit(t, p, large) {
  const scale = large ? 1 : 0.375,
    c = makeCanvas(1536 * scale, 1024 * scale),
    random = rng(67)
  c.scale(scale, scale)
  c.fillStyle = t.base
  c.fillRect(0, 0, 1536, 1024)
  c.fillStyle = t.trim
  if (t.style === 2) for (let i = 0; i <= 1536; i += 192) c.fillRect(i - 40, 0, 80, 1024)
  if (t.style === 3)
    for (let dx of [-768, 0, 768]) {
      c.beginPath()
      c.moveTo(dx - 410, 0)
      c.lineTo(dx - 200, 0)
      c.lineTo(dx + 410, 1024)
      c.lineTo(dx + 200, 1024)
      c.fill()
    }
  if (t.style === 4) c.fillRect(768, 0, 768, 1024)
  if (t.style === 1) {
    for (let x of [325, 1175]) c.fillRect(x, 0, 36, 1024)
    for (let i = 0; i < 2; i++) {
      c.beginPath()
      c.moveTo(0, 115 + i * 22)
      c.lineTo(312, 80 + i * 22)
      c.lineTo(600, 0 + i * 22)
      c.lineTo(930, 0 + i * 22)
      c.lineTo(1224, 80 + i * 22)
      c.lineTo(1536, 115 + i * 22)
      c.strokeStyle = t.trim
      c.lineWidth = i ? 6 : 16
      c.stroke()
    }
  }
  if (t.style >= 2) {
    c.fillStyle = t.base
    c.fillRect(445, 106, 646, 764)
  }
  // Knitted chevrons, side seams, and a sewn rear collar.
  for (let i = 0; i < 24; i++) {
    c.lineWidth = 12
    c.strokeStyle = i % 2 ? '#ffffff0b' : '#00000015'
    c.beginPath()
    for (let j = 0; j < 24; j++) c.lineTo(j * 69, 52 * i + (j % 2) * 38)
    c.stroke()
  }
  for (let x of [380, 1156]) {
    c.fillStyle = '#0002'
    c.fillRect(x - 23, 0, 46, 1024)
    c.fillStyle = '#fff2'
    c.fillRect(x - 21, 0, 2, 1024)
  }
  c.fillStyle = t.trim
  c.fillRect(0, 3, 1536, 38)
  c.fillRect(0, 52, 1536, 6)
  c.textAlign = 'center'
  c.fillStyle = ink(t.base) === ink(t.trim) ? ink(t.base) : t.trim
  c.font = '800 108px Barlow'
  c.letterSpacing = '5px'
  c.fillText(upper(p.name), 768, 257, 496)
  c.letterSpacing = '0px'
  c.font = '800 655px Barlow'
  c.lineWidth = 14
  c.strokeStyle = '#0005'
  c.strokeText(p.num, 768, 786, 474)
  c.fillText(p.num, 768, 786, 474)
  c.font = 'italic 900 58px Barlow'
  c.fillText(upper(t.name), 768, 930, 390)
  if (large) {
    c.lineWidth = 2
    c.setLineDash([4, 4])
    c.strokeStyle = '#fff4'
    for (const y of [73, 985]) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(1536, y)
      c.stroke()
    }
    c.setLineDash([])
    for (let y = 70; y < 950; y += 7) {
      c.fillStyle = '#00000023'
      for (let x = 0; x < 1536; x += 8) c.fillRect(x + (y % 2) * 3, y, 2.4, 3.5)
    }
    for (let i = 0; i < 9; i++) {
      const grad = c.createLinearGradient(0, 0, 0, 100)
      grad.addColorStop(0, '#ffffff00')
      grad.addColorStop(0.43, '#ffffff1a')
      grad.addColorStop(0.57, '#0000002c')
      grad.addColorStop(1, '#00000000')
      c.save()
      c.translate(410 + i * 85, 760 + Math.sin(i * 57) * 61)
      c.rotate(i % 2 ? 0.35 : -0.29)
      c.fillStyle = grad
      c.fillRect(0, 0, 120, 100)
      c.restore()
    }
  }
  for (const x of [0, 1536]) {
    c.font = 'italic 900 94px Barlow'
    c.fillText('SANTRA', x, 530)
  }
  c.fillRect(1340, 280, 64, 11)
  c.fillRect(1354, 263, 51, 8)
  if (large) {
    for (let i = 0; i < 48000; i++) {
      c.fillStyle = random() > 0.4 ? '#ffffff11' : '#0002'
      c.fillRect(random() * 1536, random() * 1024, 1.6, 3)
    }
  }
  if (!large) {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 995, 32, 29)
  }
  const map = texture(c),
    im = picture(t)
  im.onload = () => {
    c.drawImage(im, 98, 200, 132, 132)
    map.needsUpdate = true
  }
  return lit(0xffffff, map)
}
// Bind the rigid sections to the existing joint hierarchy. One draw per player,
// including their unique shirt atlas, instead of separate draws for every limb.
function bindKit(root, shirt) {
  root.updateMatrixWorld(true)
  const old = [],
    bones = [],
    parts = [],
    materials = new Set()
  root.traverse((o) => {
    if (o.isMesh) old.push(o)
  })
  for (const item of old) {
    const bone = item.parent
    if (!bones.includes(bone)) bones.push(bone)
    const joint = bones.indexOf(bone),
      geo = item.geometry
    geo.applyMatrix4(item.matrixWorld)
    const n = geo.attributes.position.count
    const indices = new Uint16Array(4 * n),
      weights = new Float32Array(4 * n),
      colors = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) {
      indices[4 * i] = joint
      weights[4 * i] = 1
      item.material.color.toArray(colors, 3 * i)
      if (item.material !== shirt) geo.attributes.uv.setXY(i, 0.007, 0.01)
    }
    geo.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(geo)
    materials.add(item.material)
    bone.remove(item)
  }
  const skinned = new T.SkinnedMesh(mergeGeometries(parts), shirt)
  shirt.vertexColors = true
  skinned.castShadow = true
  skinned.frustumCulled = false
  root.add(skinned)
  skinned.bind(new T.Skeleton(bones))
  for (const part of parts) part.dispose()
  for (const mat of materials) if (mat !== shirt) mat.dispose()
}

export function footballer(scene, person, team, large = false) {
  const p = person,
    t = p.gk
      ? {
          ...team,
          base: p.t ? '#ffac28' : '#0ce9c6',
          trim: ink(team.base) === '#ffffff' ? team.base : '#132339',
          style: 3,
        }
      : team
  const root = group(scene),
    body = group(root),
    torso = group(body, 0, 0.92, 0),
    head = group(torso, 0, 0.61, -0.03)
  const skin = lit(skins[p.skin]),
    hair = lit(hairs[p.hair]),
    fabric = lit(t.base),
    trim = lit(t.trim),
    dark = lit(0x121926),
    boots = lit(p.num % 3 === 0 ? t.trim : p.t ? 0x92f6ff : 0xfaf9f5),
    white = lit(0xf2f3fa)
  const n = large ? 36 : 10
  const top = kit(t, p, large)
  const shape = [
    [-0.043, 0.185, 0.134, 0],
    [-0.02, 0.187, 0.134, 0],
    [0.02, 0.18, 0.125, 0.006],
    [0.055, 0.164, 0.109, 0.006],
    [0.095, 0.162, 0.115, 0.006],
    [0.12, 0.158, 0.109, 0.006],
    [0.16, 0.152, 0.106, 0],
    [0.22, 0.153, 0.108, 0],
    [0.29, 0.17, 0.117, -0.002],
    [0.385, 0.202, 0.133, -0.008],
    [0.444, 0.219, 0.135, -0.01],
    [0.486, 0.23, 0.125, -0.009],
    [0.525, 0.222, 0.112, -0.007],
    [0.55, 0.188, 0.093, -0.013],
    [0.572, 0.125, 0.082, -0.016],
    [0.591, 0.082, 0.073, -0.021],
  ]
  const rows = []
  for (let i = 0; i < shape.length; i++) {
    rows.push(shape[i])
    if (large && i < shape.length - 1) rows.push(shape[i].map((x, k) => (x + shape[i + 1][k]) * 0.5))
  }
  loft(torso, top, rows, large ? 76 : 20, large ? 0.64 : 0.22)
  loft(
    torso,
    skin,
    [
      [0.55, 0.084, 0.071, -0.02],
      [0.623, 0.065, 0.063, -0.032],
      [0.69, 0.071, 0.063, -0.04],
    ],
    n,
  )
  ellipse(body, fabric, 0, 0.865, 0, 0.158, 0.101, 0.1, n)
  // Jaw, temples, nose bridge and cropped hair.
  loft(
    head,
    skin,
    [
      [0.015, 0.027, 0.033, -0.072],
      [0.032, 0.057, 0.064, -0.046],
      [0.069, 0.081, 0.093, -0.018],
      [0.111, 0.085, 0.101, -0.013],
      [0.146, 0.087, 0.102, -0.013],
      [0.185, 0.084, 0.098, -0.008],
      [0.219, 0.067, 0.084, 0],
      [0.245, 0.04, 0.049, 0],
      [0.25, 0.002, 0.003],
    ],
    n,
  )
  loft(
    head,
    hair,
    [
      [0.074, 0.064, 0.064, 0.023],
      [0.09, 0.078, 0.075, 0.02],
      [0.103, 0.083, 0.08, 0.019],
      [0.131, 0.086, 0.085, 0.009],
      [0.165, 0.091, 0.101, -0.006],
      [0.209, 0.092, 0.109, -0.012],
      [0.239, 0.077, 0.096, -0.01],
      [0.261, 0.048, 0.072, -0.016],
      [0.273, 0.002, 0.003],
    ],
    n,
  )
  const random = rng(p.num * 41)
  if (large) {
    for (let i = 0; i < 990; i++) {
      let a = random() * 6.283,
        b = random() * 1.57,
        v = 0.006 + random() * 0.009
      ellipse(
        head,
        hair,
        Math.sin(a) * Math.cos(b) * 0.088,
        0.191 + 0.082 * Math.sin(b) + random() * 0.003,
        Math.cos(a) * Math.cos(b) * 0.103 - 0.014,
        v,
        0.012 + random() * 0.015,
        v * 1.4,
        6,
      ).rotation.x = -0.54
    }
  }
  ellipse(head, skin, 0, 0.092, -0.113, 0.016, 0.026, 0.017, n)
  for (let s of [-1, 1]) {
    ellipse(head, skin, s * 0.086, 0.1, -0.004, 0.016, 0.03, 0.018, n)
    ellipse(head, hair, s * 0.036, 0.134, -0.107, 0.024, 0.004, 0.004)
    ellipse(head, white, s * 0.035, 0.119, -0.105, 0.015, 0.006, 0.005)
    ellipse(head, dark, s * 0.034, 0.119, -0.11, 0.006, 0.006, 0.002)
  }
  ellipse(head, lit(0x803f36), 0, 0.057, -0.109, 0.022, 0.003, 0.004)
  mergeParts(head)
  let limbs = []
  for (let s of [-1, 1]) {
    const arm = group(torso, s * 0.196, 0.475, -0.003),
      elbow = group(arm, 0, -0.298, 0)
    const thigh = group(body, s * 0.09, 0.851, 0),
      calf = group(thigh, 0, -0.401, 0),
      ankle = group(calf, 0, -0.37, 0)
    loft(
      arm,
      skin,
      [
        [-0.339, 0.014, 0.024],
        [-0.307, 0.048, 0.05],
        [-0.26, 0.05, 0.06],
        [-0.204, 0.055, 0.066],
        [-0.146, 0.063, 0.069],
        [-0.09, 0.061, 0.067],
      ],
      n,
    )
    loft(
      arm,
      fabric,
      [
        [-0.176, 0.07, 0.077],
        [-0.1, 0.078, 0.086],
        [-0.014, 0.082, 0.088],
        [0.026, 0.07, 0.079],
        [0.051, 0.046, 0.066, 0, -0.02 * s],
        [0.06, 0.008, 0.015, 0, -0.036 * s],
      ],
      n,
      0,
    )
    loft(
      arm,
      trim,
      [
        [-0.184, 0.073, 0.081],
        [-0.163, 0.075, 0.083],
      ],
      n,
    )
    if (t.style === 1)
      loft(
        arm,
        trim,
        [
          [-0.141, 0.076, 0.084],
          [-0.134, 0.077, 0.085],
        ],
        n,
      )
    if (large) {
      const patch = mesh(arm, new T.CircleGeometry(0.033, 32), basic(0xffffff), s * 0.081, -0.071, 0.01)
      patch.rotation.y = (s * PI) / 2
      const im = picture(t)
      im.onload = () => {
        if (patch.material) {
          patch.material.map = new T.Texture(im)
          patch.material.map.colorSpace = T.SRGBColorSpace
          patch.material.map.needsUpdate = true
          patch.material.needsUpdate = true
        }
      }
    }
    loft(
      elbow,
      skin,
      [
        [-0.255, 0.029, 0.032],
        [-0.196, 0.033, 0.038],
        [-0.105, 0.044, 0.052],
        [-0.055, 0.05, 0.054],
        [-0.005, 0.047, 0.048],
        [0.016, 0.044, 0.046],
        [0.04, 0.023, 0.03],
      ],
      n,
    )
    ellipse(elbow, skin, 0, 0, 0, 0.048, 0.052, 0.05, n)
    const hand = p.gk ? white : skin
    ellipse(elbow, hand, 0, -0.282, 0, 0.027, 0.051, 0.039)
    ellipse(elbow, hand, -s * 0.012, -0.283, -0.036, 0.012, 0.038, 0.014).rotation.x = 0.34
    if (large)
      for (let j = 0; j < 4; j++)
        ellipse(
          elbow,
          hand,
          -s * 0.008,
          -0.327,
          j * 0.016 - 0.024,
          0.01,
          0.034 - j * 0.002,
          0.009,
        ).rotation.z = -s * 0.29
    if (s === -1 || p.gk)
      loft(
        elbow,
        white,
        [
          [-0.259, 0.032, 0.037],
          [-0.228, 0.035, 0.038],
        ],
        n,
      )
    loft(
      thigh,
      skin,
      [
        [-0.429, 0.046, 0.049],
        [-0.4, 0.057, 0.068],
        [-0.35, 0.061, 0.07],
        [-0.26, 0.072, 0.084],
        [-0.18, 0.082, 0.095],
        [-0.04, 0.085, 0.089],
      ],
      n,
    )
    loft(
      thigh,
      fabric,
      [
        [-0.215, 0.089, 0.103],
        [-0.19, 0.093, 0.105],
        [-0.125, 0.095, 0.11],
        [-0.01, 0.099, 0.119],
        [0.07, 0.077, 0.099],
      ],
      n,
      large ? 0.6 : 0,
    )
    loft(
      thigh,
      trim,
      [
        [-0.219, 0.093, 0.107],
        [-0.204, 0.094, 0.107],
      ],
      n,
    )
    loft(
      calf,
      skin,
      [
        [-0.171, 0.053, 0.059],
        [-0.07, 0.053, 0.061, 0.006],
        [0, 0.057, 0.06],
        [0.04, 0.044, 0.042],
      ],
      n,
    )
    loft(
      calf,
      fabric,
      [
        [-0.389, 0.041, 0.043],
        [-0.316, 0.037, 0.041],
        [-0.247, 0.043, 0.05, 0.009],
        [-0.163, 0.054, 0.067, 0.016],
        [-0.102, 0.059, 0.065, 0.009],
      ],
      n,
    )
    loft(
      calf,
      trim,
      [
        [-0.146, 0.058, 0.07, 0.014],
        [-0.119, 0.06, 0.069, 0.01],
      ],
      n,
    )
    ellipse(ankle, boots, 0, -0.022, -0.054, 0.056, 0.053, 0.132, n)
    ellipse(ankle, dark, 0, -0.059, -0.055, 0.056, 0.016, 0.134, n)
    ellipse(ankle, boots, 0, 0.003, -0.016, 0.049, 0.048, 0.074, n)
    if (large) {
      for (let i = 0; i < 5; i++)
        ellipse(ankle, dark, 0, 0.029 - i * 0.003, -0.048 - i * 0.015, 0.036, 0.003, 0.005, 8)
      for (let j of [-1, 1])
        for (let i = 0; i < 4; i++)
          ellipse(ankle, trim, 0.028 * j, -0.075, 0.022 - i * 0.046, 0.008, 0.01, 0.008, 6)
    }
    for (let g of [arm, elbow, thigh, calf, ankle]) mergeParts(g)
    limbs.push({ s, arm, elbow, thigh, calf, ankle })
  }
  if (!large) {
    bindKit(root, top)
    const heightFactor = p.gk ? 1.055 : 1 + Math.sin((p.num + team.logo * 7) * 2.78) * 0.039
    root.scale.set(1 + 0.038 * Math.cos(p.num * 11.2), heightFactor, 1)
  }
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  let phase = 0,
    lastYaw,
    gait = 0,
    tilt = 0
  // A contact interval followed by a curved recovery lets each boot clear the grass.
  function animate(q, dt, time) {
    const speed = Math.hypot(q.vx, q.vz),
      run = clamp((speed - 3) / 5.8, 0, 1)
    const goal = clamp(speed * 0.34, 0, 1)
    gait += (goal - gait) * (1 - Math.exp(-dt * 24))
    const a = large ? 0 : gait
    phase = (phase + dt * (1.19 + Math.min(speed, 9) * 0.125) * a) % 1
    if (lastYaw === undefined) lastYaw = q.yaw
    const diff = Math.atan2(Math.sin(q.yaw - lastYaw), Math.cos(q.yaw - lastYaw))
    tilt += (clamp(diff, -0.85, 0.85) * a - tilt) * (1 - Math.exp(-12 * dt))
    lastYaw += diff * (1 - Math.exp(-dt * 20))
    root.position.set(q.x, 0, q.z)
    root.rotation.y = large ? q.yaw : lastYaw
    const dive = q.dive ? Math.sign(q.dive) * Math.sin((Math.abs(q.dive) * PI) / 0.65) : 0
    const cut = q.cut ? Math.sin((q.cut / 0.38) * PI) : 0
    const stumble = q.stumble ? Math.sin((q.stumble / 0.65) * PI) : 0
    const tackle = q.lunge ? Math.sin((q.lunge / 0.28) * PI) : 0
    const kick = q.kick ? Math.sin((q.kick / 0.34) * PI) : 0
    const idle = Math.sin(time * 2.35 + (p.num || 0))
    const stride = Math.sin(phase * PI * 2)
    const sway = tilt * 0.25 + cut * 0.26
    const crouch = q.gk && !q.carrying ? 0.068 : 0
    const bob =
      a * (0.042 * Math.cos((phase - 0.38) * 4 * PI) - 0.038) -
      0.11 * cut -
      0.16 * tackle -
      0.045 * kick -
      crouch
    body.position.y = bob + Math.abs(dive) * 0.82
    body.rotation.z = dive * (q.t ? 1 : -1) * 1.31
    body.position.x = Math.sin(body.rotation.z) * 0.84
    torso.rotation.x =
      -0.045 -
      a * (0.1 + 0.16 * run) -
      0.32 * tackle -
      0.31 * stumble -
      0.13 * cut -
      crouch * 1.55 +
      0.053 * kick
    torso.rotation.y = stride * 0.21 * a + 0.25 * kick - 0.39 * cut
    torso.rotation.z = sway + stride * 0.05 * a - 0.075 * kick
    torso.scale.x = 1 + 0.009 * idle
    torso.position.y = 0.92 + 0.0035 * idle
    head.rotation.y = large ? 0.66 + 0.14 * Math.sin(time * 0.77) : -0.6 * torso.rotation.y + 0.46 * tilt
    head.rotation.x = large ? 0.098 : 0.14 * a + 0.21 * stumble + 0.08 * cut
    for (const { s, arm, elbow, thigh, calf, ankle } of limbs) {
      const cycle = (phase + (s < 0 ? 0.5 : 0)) % 1,
        plant = 0.4 - 0.11 * run
      const swing = clamp((cycle - plant) / (1 - plant), 0, 1)
      const ground = cycle < plant ? 1 - (2 * cycle) / plant : -Math.cos(swing * PI)
      const lift = Math.sin(PI * swing)
      const strideLength = (0.29 + 0.165 * run) * a
      const reach = ground * strideLength + 0.02
      const ankleY = 0.77 + bob - (0.195 + run * 0.134) * lift * lift * a
      const distance = clamp(Math.hypot(reach, ankleY), 0.18, 0.7695)
      const knee = Math.acos(
        clamp((distance * distance - 0.401 * 0.401 - 0.37 * 0.37) / (2 * 0.401 * 0.37), -1, 1),
      )
      const hip = Math.atan2(reach, ankleY) + Math.atan2(0.37 * Math.sin(knee), 0.401 + 0.37 * Math.cos(knee))
      const shot = s === 1 ? kick : 0
      thigh.rotation.x = hip + shot * 0.95 + (s === 1 ? 0.81 : -0.38) * tackle + s * 0.19 * cut
      thigh.rotation.z =
        s * (0.085 + (large ? 0.058 : 0) + Math.abs(dive) * 0.31 + 0.18 * cut + 0.13 * tackle)
      calf.rotation.x = -knee + shot * 0.28
      ankle.rotation.x = -hip + knee - 0.59 * lift * a - 0.56 * shot
      arm.rotation.x = -0.105 - a * (ground * 0.89 + 0.29) + s * 0.056 - 0.23 * shot + 0.57 * stumble
      arm.rotation.z =
        s *
        (0.194 +
          0.024 * idle +
          a * 0.13 +
          Math.abs(dive) * 2.49 +
          (q.celebrate ? 2.1 : 0) +
          0.48 * cut +
          0.46 * tackle +
          0.37 * kick +
          crouch * 2.4)
      elbow.rotation.x = 0.23 + a * (0.62 + 0.38 * run) + Math.abs(dive) * 0.18 + 0.25 * tackle
      if (q.gk && q.carrying) {
        arm.rotation.x = 0.62
        elbow.rotation.x = 0.49
        arm.rotation.z = -s * 0.2
      }
    }
  }
  return { root, animate }
}
export function dispose(o) {
  o.parent?.remove(o)
  const materials = new Set()
  o.traverse((q) => {
    q.skeleton?.dispose()
    if (q.geometry) q.geometry.dispose()
    if (q.material) materials.add(q.material)
  })
  for (const m of materials) {
    m.map?.dispose()
    m.dispose()
  }
}
// Paint the pentagon and hexagon panels of a truncated icosahedron directly on a sphere.
export function football(g) {
  const obj = group(g),
    ico = new T.IcosahedronGeometry(1, 0),
    pos = ico.attributes.position
  const centers = [],
    vec = new T.Vector3()
  for (let i = 0; i < pos.count; i++) {
    vec.fromBufferAttribute(pos, i)
    if (!centers.some((v) => v.distanceToSquared(vec) < 0.0001)) centers.push(vec.clone())
  }
  for (let i = 0; i < pos.count; i += 3) {
    let center = new T.Vector3()
    for (let k = 0; k < 3; k++) center.add(vec.fromBufferAttribute(pos, i + k))
    centers.push(center.normalize())
  }
  const c = makeCanvas(512, 256),
    im = c.createImageData(512, 256)
  for (let y = 0; y < 256; y++) {
    let lat = ((y + 0.5) * PI) / 256
    for (let x = 0; x < 512; x++) {
      let lon = ((x + 0.5) * PI) / 256
      vec.set(-Math.cos(lon) * Math.sin(lat), Math.cos(lat), Math.sin(lon) * Math.sin(lat))
      let first = -2,
        second = -2,
        chosen = 0
      for (let i = 0; i < centers.length; i++) {
        const dot = centers[i].dot(vec) - (i < 12 ? 0.025 : 0)
        if (dot > first) {
          second = first
          first = dot
          chosen = i
        } else second = Math.max(second, dot)
      }
      const d = first - second,
        color =
          d < 0.004
            ? [58, 79, 107]
            : chosen < 12
              ? d < 0.028
                ? [200, 250, 45]
                : [15, 26, 54]
              : [251, 253, 255]
      im.data.set([...color, 255], 4 * (y * 512 + x))
    }
  }
  c.putImageData(im, 0, 0)
  ico.dispose()
  const material = lit(0xffffff, texture(c))
  material.roughness = 0.49
  const ball = mesh(obj, new T.SphereGeometry(0.114, 32, 24), material)
  ball.castShadow = true
  return { obj, ball }
}

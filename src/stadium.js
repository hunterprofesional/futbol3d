import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { X, Z, GOAL, BAR } from './match.js'
import { upper, picture, ink } from './teams.js'
const pi = Math.PI
export const linecol = 0xe2f0e7
export const makeCanvas = (w, h) => {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function texture(c, repeat = false) {
  let t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export const basic = (color, map = null, extra = {}) =>
  new T.MeshBasicMaterial({ color, map, side: T.DoubleSide, ...extra })
export function mesh(group, geo, material, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(geo, material)
  o.position.set(x, y, z)
  group.add(o)
  return o
}
export function rng(seed = 1881) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
}
export function halo() {
  const c = makeCanvas(256, 256),
    g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (let [s, a] of [
    [0, 1],
    [0.04, 0.98],
    [0.12, 0.56],
    [0.25, 0.23],
    [0.5, 0.075],
    [1, 0],
  ])
    g.addColorStop(s, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  return texture(c)
}
function sky(scene) {
  const c = makeCanvas(1024, 1024),
    r = rng()
  for (let i = 0; i < 12000; i++) {
    let x = r() * 1024,
      y = r() * 1024,
      w = 3 + r() * 50
    c.fillStyle = 'rgba(255,255,255,' + r() * 0.12 + ')'
    c.beginPath()
    c.ellipse(x, y, w, w * 0.4, 0, 0, pi * 2)
    c.fill()
  }
  const n = texture(c, true)
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { cloud: { value: n } },
    vertexShader: `varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vDir; uniform sampler2D cloud;
 void main(){
 vec3 d=normalize(vDir);float y=max(.001,d.y);vec2 p=d.xz*.14/(y+.022);
 float m=texture2D(cloud,p).a*.62+texture2D(cloud,p*2.1+.1).a*.27+texture2D(cloud,p*5.5).a*.11;
 float f=pow(clamp(.49-d.x*.4-d.z*.32,0.,1.),3.);
 vec3 base=mix(vec3(.4,.53,.69)+vec3(.48,.17,.03)*f,vec3(.01,.045,.122),smoothstep(.0,.55,y));
 base=mix(base,vec3(.007,.013,.04),smoothstep(.34,.9,y));
 base+=smoothstep(.43,.69,m)*vec3(.125,.122,.165)*(1.-y);
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`,
  })
  return mesh(scene, new T.SphereGeometry(420, 48, 24), mat)
}
function crowdMap(alt, team) {
  const c = makeCanvas(2048, 1024),
    r = rng(4329 + alt)
  let colors = [
    '#132033',
    '#101726',
    '#17213e',
    '#273448',
    '#48628a',
    '#2151a1',
    '#8393a1',
    '#c5d2e2',
    '#e7eef7',
    '#a52339',
    '#e45039',
    '#eeae43',
    '#475b6e',
    '#13152a',
  ]
  c.fillStyle = '#0d1420'
  c.fillRect(0, 0, 2048, 1024)
  for (let j = 0; j < 32; j++) {
    const y = j * 32
    c.fillStyle = '#202839'
    c.fillRect(0, y + 28, 2048, 3)
    for (let i = 0; i < 128; i++) {
      if (i % 32 >= 28) {
        c.fillStyle = j % 2 ? '#536072' : '#485363'
        c.fillRect(i * 16, y, 17, 32)
        c.fillStyle = '#758396'
        c.fillRect(i * 16, y + 7, 17, 2)
        c.fillRect(i * 16, y + 23, 17, 2)
        continue
      }
      let x = i * 16 + r() * 5,
        Y = y + 8 + r() * 7,
        sec = Math.floor(i / 32)
      if (r() < 0.036) continue
      c.fillStyle = '#0c1424'
      c.fillRect(x - 1, Y - 3, 17, 26)
      let col =
        r() < 0.72
          ? r() < (sec % 2 ? 0.73 : 0.49)
            ? team.base
            : team.trim
          : colors[Math.floor(r() * colors.length)]
      c.fillStyle = col
      c.beginPath()
      c.roundRect(x, Y + 3, 13, 17, 3)
      c.fill()
      if (r() < 0.36) {
        c.fillStyle = '#ffffff72'
        c.fillRect(x + 5, Y + 6, 3, 7)
        c.fillStyle = col
      }
      c.fillRect(x + 2, Y + 2, 10, 3)
      c.fillStyle = '#0005'
      c.fillRect(x, Y + 11, 13, 8)
      c.fillStyle = r() < 0.65 ? '#ca9073' : '#815442'
      c.fillRect(x + 4, Y - 5, 6, 8)
      c.fillStyle = r() < 0.81 ? '#221d1e' : '#b39b70'
      c.fillRect(x + 3, Y - 6, 8, 4)
      if (r() < 0.28) {
        c.strokeStyle = col
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x, Y + 7)
        c.lineTo(x - 3, Y - 4)
        c.moveTo(x + 11, Y + 7)
        c.lineTo(x + 16, Y - 6)
        c.stroke()
        if (r() < 0.5) {
          c.fillStyle = r() < 0.52 ? '#eaebda' : col
          c.fillRect(x - 5, Y - 9, 24, 4)
        }
      }
      if (r() < 0.014) {
        c.fillStyle = '#fff'
        c.shadowBlur = 9
        c.shadowColor = '#fff'
        c.fillRect(x, Y, 4, 4)
        c.shadowBlur = 0
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    let x = 460 + 512 * i
    c.fillStyle = '#101625'
    c.fillRect(x - 25, 500, 102, 117)
    c.fillStyle = '#020512'
    c.fillRect(x - 15, 514, 82, 96)
    c.fillStyle = '#cdeffb'
    c.fillRect(x - 8, 517, 68, 5)
    c.fillStyle = '#08ab85'
    c.fillRect(x + 14, 502, 22, 10)
    for (let y of [0, 618]) {
      c.fillStyle = '#bdced0'
      c.fillRect(x + 14, y, 4, y ? 404 : 500)
    }
  }
  return texture(c, true)
}
function ribbon(txt, fg, bg, sub = false) {
  const c = makeCanvas(1536, 96)
  c.fillStyle = bg
  c.fillRect(0, 0, 1536, 96)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillStyle = fg
  c.font = 'italic 900 72px Barlow'
  for (let x of [215, 982]) c.fillText(txt, x, 45, 385)
  c.font = '800 42px Inter'
  for (let x of [597, 1365]) {
    if (sub) c.fillText('FUTBOL KULÜBÜ', x, 50, 295)
    else
      for (let k = -2; k <= 2; k++) {
        let xx = x + 46 * k
        c.beginPath()
        c.moveTo(xx, 20)
        c.lineTo(xx + 32, 20)
        c.lineTo(xx + 8, 76)
        c.lineTo(xx - 24, 76)
        c.fill()
      }
  }
  for (let j = 0; j < 96; j += 4) {
    c.fillStyle = '#0002'
    c.fillRect(0, j, 1536, 1)
  }
  return texture(c, true)
}
// Closed stadium profile. Each quarter includes the straight side and a curved corner.
function point(t, r, y) {
  t = ((t % 1) + 1) % 1
  const a = Math.floor(t * 4),
    u = t * 4 - a,
    h = 30,
    w = 38,
    rad = 18 + r
  let x, z, l
  if (a === 0 || a === 2) {
    if (u < 0.62) {
      x = -h + (2 * h * u) / 0.62
      z = -w - rad
    } else {
      l = (((u - 0.62) / 0.38) * pi) / 2
      x = h + rad * Math.sin(l)
      z = -w - rad * Math.cos(l)
    }
  } else {
    if (u < 0.62) {
      x = h + rad
      z = -w + (2 * w * u) / 0.62
    } else {
      l = (((u - 0.62) / 0.38) * pi) / 2
      x = h + rad * Math.cos(l)
      z = w + rad * Math.sin(l)
    }
  }
  return a < 2 ? [x, y, z] : [-x, y, -z]
}
function ring(g, r1, y1, r2, y2, mat, repeats = 1) {
  let pos = [],
    uv = [],
    idx = []
  for (let i = 0; i <= 240; i++) {
    let f = i / 240
    pos.push(...point(f, r1, y1), ...point(f, r2, y2))
    uv.push(f * repeats, 0, f * repeats, 1)
    const k = i * 2
    if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  return mesh(g, geo, mat)
}
function lineSet(g, lines, color, opacity = 1) {
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(lines.flat(), 3))
  const l = new T.LineSegments(geo, new T.LineBasicMaterial({ color, opacity, transparent: opacity < 1 }))
  g.add(l)
  return l
}
function stadium(g, shine) {
  const navy = basic(0x0e1829),
    grey = basic(0x435168),
    black = basic(0x070c17)
  let crowds = [basic(0xd5dfff), basic(0xd5dfff)]
  let led = basic(0xffffff, ribbon('SANTRA', '#dcff48', '#102340')),
    blue = basic(0xffffff, ribbon('ARENA', '#fff', '#254fc1'))
  let pale = basic(0xffffff, ribbon('SANTRA', '#10203c', '#c1d6ea'))
  let banners = [led, blue, pale, blue]
  let rails = [],
    steel = [],
    flashes = [],
    random = rng(138)
  let glow = new T.SpriteMaterial({
    map: shine,
    blending: T.AdditiveBlending,
    color: 0xa4ceff,
    opacity: 0.73,
    depthWrite: false,
    transparent: true,
    fog: false,
  })
  for (let tier = 0; tier < 4; tier++) {
    let r = 4 + tier * 19,
      y = 2.9 + tier * 16.9,
      top = y + 13.8
    ring(g, r, 0, r, y - 1.4, black)
    if (tier > 0) {
      ring(g, r - 0.23, y - 3.1, r - 0.23, y - 2.95, grey)
      ring(g, r - 0.22, y - 2.82, r - 0.22, y - 2.02, basic(0x44577b))
      ring(g, r - 0.28, y - 1.88, r - 0.28, y - 1.78, grey)
    }
    ring(g, r - 0.4, y - 1.42, r - 0.4, y - 0.18, banners[tier], 12 + tier * 4)
    ring(g, r - 0.6, y - 0.14, r, y, grey)
    ring(g, r, y, r + 23, top, crowds[tier % 2], 7 + tier * 2)
    ring(g, r + 19, top - 1, r + 23, top, navy)
    ring(g, r + 18.6, top + 0.5, r + 23, top, black)
    ring(g, r + 18.6, top + 0.65, r + 18.65, top + 0.86, grey)
    for (let j = 0; j < 240; j++) {
      let f = j / 240
      if (tier > 0) rails.push(point(f, r - 0.31, y - 2.9), point(f, r - 0.31, y - 1.9))
      rails.push(
        point(f, r, y + 0.45),
        point((j + 1) / 240, r, y + 0.45),
        point(f, r, y),
        point(f, r, y + 0.48),
      )
      for (let k = 0; k < 3; k++) {
        const v = random() * 0.86
        flashes.push(...point((j + random()) / 240, r + v * 23 - 0.38, y + v * 13.8 + 0.44))
      }
    }
  }
  lineSet(g, rails, 0x99b5be, 0.62)
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(flashes, 3))
  let pm = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 } },
    vertexShader: `uniform float t; varying float glow;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 glow=pow(max(0.,sin(t*2.75+position.x*42.+position.z*7.)),86.);gl_PointSize=1.+glow*5.;}`,
    fragmentShader: `varying float glow;void main(){gl_FragColor=vec4(.75,.87,1.,glow*max(0.,1.-length(gl_PointCoord-.5)*2.));}`,
  })
  g.add(new T.Points(geo, pm))
  // Cloth flags in the supporters' sections. One animated mesh for all poleside banners.
  const flagPos = [],
    flagUV = [],
    flagColor = [],
    flagIndex = [],
    poles = []
  for (let i = 0; i < 162; i++) {
    const s = random(),
      u = random() * 0.55 + 0.12,
      k = i % 3
    const a = point(s, 4 + k * 19 + 23 * u, 2.9 + 16.9 * k + 13.8 * u)
    const b = point(s + 0.001, 4 + k * 19 + 23 * u, 2.9 + 16.9 * k + 13.8 * u)
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      dx = (b[0] - a[0]) / len,
      dz = (b[2] - a[2]) / len
    const top = 2.65 + random() * 1.93,
      base = flagPos.length / 3,
      w = top * 1.02
    const owner = k % 2
    poles.push(a, [a[0], a[1] + top, a[2]])
    for (let j = 0; j < 2; j++)
      for (let l = 0; l < 9; l++) {
        const t = l / 8
        flagPos.push(a[0] + dx * t * w, a[1] + top + (j - 1) * w * 0.59, a[2] + dz * t * w)
        flagUV.push(t, j)
        flagColor.push(owner, i % 4 === 0 ? 1 : 0, 1)
        const v = base + l
        if (!j && l < 8) flagIndex.push(v, v + 1, v + 9, v + 1, v + 9, v + 10)
      }
  }
  lineSet(g, poles, 0x9fadc1, 0.9)
  const fg = new T.BufferGeometry()
  fg.setIndex(flagIndex)
  fg.setAttribute('position', new T.Float32BufferAttribute(flagPos, 3))
  fg.setAttribute('uv', new T.Float32BufferAttribute(flagUV, 2))
  fg.setAttribute('color', new T.Float32BufferAttribute(flagColor, 3))
  const flagAtlas = makeCanvas(1024, 300),
    flagTexture = texture(flagAtlas)
  const fm = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { t: pm.uniforms.t, clubs: { value: flagTexture } },
    vertexColors: true,
    vertexShader: `uniform float t;varying float brightness;varying vec2 fuv;
 void main(){vec3 p=position;float q=t*4.6+floor(p.z*.05)*1.6+uv.x*8.5-uv.y*.6;
 p.x+=uv.x*.38*cos(q);p.z+=uv.x*.44*sin(q);p.y+=uv.x*(.27*cos(q+1.)-.32);
 fuv=vec2(uv.x*.488+.006+.5*color.r,uv.y);brightness=.87+.24*cos(q)+.08*sin(q*2.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D clubs;varying float brightness;varying vec2 fuv;
    void main(){gl_FragColor=vec4(texture2D(clubs,fuv).rgb*brightness,1.);
    #include <colorspace_fragment>
    }`,
  })
  mesh(g, fg, fm)

  // Steel cantilever canopy, two concentric lighting tracks and cross-bracing.
  ring(g, 83, 68, 84, 78, navy)
  ring(g, 84, 78, 44, 73, basic(0x17273f))
  ring(g, 44, 73, 44, 75, grey)
  ring(g, 44, 75, 83, 80, navy)
  ring(g, 44, 72.5, 44, 72.85, basic(0xcbedff))
  ring(g, 50, 69, 50, 69.5, grey)
  ring(g, 51, 67, 51, 67.4, basic(0xc1e4ff))
  const c = makeCanvas(768, 112)
  c.fillStyle = '#131f37'
  c.fillRect(0, 0, 768, 112)
  for (let k = 0; k < 30; k++)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#e7f5ff'
      c.fillRect(k * 23 + 5, i * 26 + 6, 18, 20)
    }
  ring(g, 50, 64.5, 51, 67, basic(0xffffff, texture(c, true), { fog: false }), 36)
  for (let j = 0; j < 144; j++) {
    let f = j / 144,
      k = (j + 1) / 144
    steel.push(
      point(f, 44, 73),
      point(f, 82, 77.5),
      point(f, 82, 77.5),
      point(f, 51, 68),
      point(f, 51, 68),
      point(f, 44, 73),
      point(f, 51, 68),
      point(k, 44, 73),
      point(f, 51, 68),
      point(k, 51, 72.5),
      point(f, 51, 68),
      point(k, 51, 68),
    )
    for (let s = 0; s < 5; s++)
      steel.push(point(f, 51 + 6 * s, 68 + s * 1.8), point(f, 51 + 6 * s, 73 + s * 0.69))
    if (j % 4 === 1) {
      const o = new T.Sprite(glow)
      o.position.set(...point(f, 49, 65.6))
      o.scale.set(47, 35, 1)
      g.add(o)
      const lens = new T.Sprite(glow)
      lens.position.copy(o.position)
      lens.scale.set(56, 8, 1)
      g.add(lens)
    }
  }
  lineSet(g, steel, 0x627994)
  // Lower tier floodlights, visible from the player's camera.
  const fixtures = []
  for (let j = 0; j < 20; j++) {
    let f = (j + 0.56) / 20,
      a = point(f, 40, 34.4),
      bb = point(f + 0.001, 40, 34.4)
    const light = mesh(g, new T.PlaneGeometry(11, 1.3), basic(0xffffff, texture(c), { fog: false }), ...a)
    light.rotation.y = Math.atan2(a[2] - bb[2], bb[0] - a[0])
    for (let s = -1; s <= 1; s++) {
      let o = new T.Sprite(glow)
      o.position.set(...point(f + s * 0.006, 39, 34.4))
      o.scale.set(32, 24, 1)
      g.add(o)
    }
    fixtures.push(light)
  }
  // Integrated video boards
  let screen = makeCanvas(1024, 366),
    map = texture(screen),
    screenMat = basic(0xffffff, map, { fog: false })
  for (let s of [-1, 1]) {
    mesh(g, new T.BoxGeometry(24.4, 9.4, 0.75), navy, 0, 47, s * 111)
    let o = mesh(g, new T.PlaneGeometry(23.5, 8.4), screenMat, 0, 47, s * 110.5)
    if (s === 1) o.rotation.y = pi
  }
  function board(home, away, score = '0  :  0') {
    let c = screen
    c.fillStyle = '#071327'
    c.fillRect(0, 0, 1024, 366)
    c.fillStyle = '#dbff44'
    c.fillRect(0, 0, 1024, 9)
    c.fillRect(0, 357, 1024, 9)
    c.font = 'italic 900 64px Barlow'
    c.textAlign = 'center'
    c.fillText('SANTRA   /   ARENA', 512, 88)
    c.fillStyle = 'white'
    c.font = '800 154px Barlow'
    c.fillText(score, 512, 252)
    c.font = '800 58px Barlow'
    c.fillText(upper(home), 165, 220, 282)
    c.fillText(upper(away), 859, 220, 282)
    map.needsUpdate = true
  }
  const fanBanners = []
  for (let side = 0; side < 2; side++) {
    const c = makeCanvas(768, 320),
      tex = texture(c),
      mat = basic(0xffffff, tex)
    fanBanners.push({ c, tex })
    for (let s of [-1, 1]) {
      const z = side ? 1 : -1
      const o = mesh(g, new T.PlaneGeometry(12.5, 6, 36, 5), mat, s * 22, 10.1, z * 68.25)
      o.rotation.order = 'YXZ'
      o.rotation.y = side ? pi : 0
      o.rotation.x = -1.01
      const pos = o.geometry.attributes.position
      for (let j = 0; j < pos.count; j++)
        pos.setZ(j, 0.13 * Math.sin(pos.getX(j) * 4) + 0.085 * Math.sin(pos.getY(j) * 3))
    }
  }
  let prev = '',
    ticket = 0
  function theme(teams) {
    const key = JSON.stringify(teams)
    if (key === prev) return
    const rev = ++ticket
    prev = key
    const c = flagAtlas
    for (let i = 0; i < 2; i++) {
      const club = teams[i],
        offset = i * 512
      const accent = ink(club.base) === ink(club.trim) ? ink(club.base) : club.trim
      const banner = i ? blue : led
      banner.map?.dispose()
      banner.map = ribbon(upper(club.name), accent, club.base)
      banner.needsUpdate = true
      crowds[i].map?.dispose()
      crowds[i].map = crowdMap(i, club)
      crowds[i].needsUpdate = true
      c.fillStyle = club.base
      c.fillRect(offset, 0, 512, 300)
      c.fillStyle = club.trim
      for (let y of [25, 250]) c.fillRect(offset, y, 512, 25)
      c.fillStyle = '#ffffff18'
      for (let x = 0; x < 512; x += 24) c.fillRect(offset + x, 0, 8, 300)
      const { c: bannerCtx, tex } = fanBanners[i]
      bannerCtx.fillStyle = club.base
      bannerCtx.fillRect(0, 0, 768, 320)
      bannerCtx.fillStyle = accent
      bannerCtx.fillRect(0, 6, 768, 12)
      bannerCtx.fillRect(0, 302, 768, 12)
      bannerCtx.font = 'italic 900 101px Barlow'
      bannerCtx.textAlign = 'center'
      bannerCtx.fillText(upper(club.name), 384, 278, 680)
      tex.needsUpdate = true
      const img = picture(club)
      img.onload = () => {
        if (ticket !== rev) return
        c.drawImage(img, offset + 143, 37, 226, 226)
        bannerCtx.drawImage(img, 300, 23, 168, 168)
        flagTexture.needsUpdate = true
        tex.needsUpdate = true
      }
    }
    flagTexture.needsUpdate = true
  }
  return { pm, board, theme }
}
function turf(scene) {
  const c = makeCanvas(2048, 3072),
    r = rng(144)
  c.fillStyle = '#277941'
  c.fillRect(0, 0, 2048, 3072)
  c.save()
  c.translate(1024, 1536)
  c.scale(25, 25)
  for (let i = -10; i < 10; i++) {
    c.fillStyle = i % 2 ? '#4caa4d' : '#338b40'
    c.fillRect(-40, i * 5.25, 80, 5.26)
  }
  for (let i = 0; i < 15; i++) {
    c.fillStyle = '#002c1c0b'
    c.fillRect(-40 + i * 5.5, -63, 2.75, 126)
  }
  c.strokeStyle = '#e7f5e6'
  c.fillStyle = '#f0fff2'
  c.lineWidth = 0.14
  const line = (x, y, a, b) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  const circle = (x, y, r, fill = false, start = 0, end = 2 * pi) => {
    c.beginPath()
    c.arc(x, y, r, start, end)
    fill ? c.fill() : c.stroke()
  }
  c.strokeRect(-X, -Z, X * 2, Z * 2)
  line(-X, 0, X, 0)
  circle(0, 0, 9.15)
  circle(0, 0, 0.19, true)
  for (let s of [-1, 1]) {
    c.save()
    c.scale(1, s)
    c.strokeRect(-20.16, -Z, 40.32, 16.5)
    c.strokeRect(-9.16, -Z, 18.32, 5.5)
    circle(0, -Z + 11, 0.17, true)
    circle(0, -Z + 11, 9.15, false, 0.645, pi - 0.645)
    circle(-X, -Z, 1, false, 0, pi / 2)
    circle(X, -Z, 1, false, pi / 2, pi)
    c.restore()
  }
  c.restore()
  for (let j = 0; j < 260; j++) {
    const x = r() * 2048,
      y = r() * 3072,
      rad = 10 + 85 * r()
    const m = c.createRadialGradient(x, y, 0, x, y, rad)
    m.addColorStop(0, r() < 0.5 ? '#72ac2d27' : '#09341120')
    m.addColorStop(1, '#00000000')
    c.fillStyle = m
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  const im = c.getImageData(0, 0, 2048, 3072)
  for (let i = 0; i < im.data.length; i += 4) {
    let v = (r() - 0.53) * 24
    im.data[i] += v
    im.data[i + 1] += v
    im.data[i + 2] += v * 0.65
  }
  c.putImageData(im, 0, 0)
  const grass = makeCanvas(512, 512)
  grass.fillStyle = '#c7ccbd'
  grass.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 80000; i++) {
    const x = r() * 512,
      y = r() * 512
    grass.strokeStyle = r() < 0.49 ? '#fcfff8ae' : '#46604374'
    grass.lineWidth = r() * 1.3 + 0.5
    grass.beginPath()
    grass.moveTo(x, y)
    grass.lineTo(x + 5 * r() - 2.5, y - 1 - 7 * r())
    grass.stroke()
  }
  let dt = texture(grass, true),
    mat = new T.MeshLambertMaterial({ map: texture(c) })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.micro = { value: dt }
    shader.fragmentShader =
      'uniform sampler2D micro;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
   vec3 grain=texture2D(micro,vMapUv*vec2(38.,57.)).rgb;
   diffuseColor.rgb*=mix(vec3(.93),grain*1.72,1.-smoothstep(4.,38.,length(vViewPosition)));
   vec2 p=(vMapUv-.5)*vec2(81.92,122.88);
   float lightPool=.78+.24*smoothstep(-.3,1.,cos(p.x*.092)*cos(p.y*.071))+.09*cos(p.x*.26)*sin(p.y*.18);
   diffuseColor.rgb*=(lightPool+.04*sin(p.y*3.)*sin(p.x*1.8));
   diffuseColor.rgb*=mix(vec3(.81,.86,1.),vec3(1.13,1.09,.96),smoothstep(-2.,9.,p.y+.54*p.x));
   diffuseColor.rgb+=vec3(.014,.028,.009)*smoothstep(.45,.8,grain.g);
  `,
      )
  }
  let ground = mesh(scene, new T.PlaneGeometry(81.92, 122.88), mat)
  ground.rotation.x = -pi / 2
  ground.receiveShadow = true
  const apron = mesh(scene, new T.PlaneGeometry(180, 200), basic(0x182735), 0, -0.035, 0)
  apron.rotation.x = -pi / 2
}
function fittings(g) {
  const white = new T.MeshStandardMaterial({ color: 0xffffff }),
    line = [],
    poles = [],
    boards = []
  for (let s of [1, -1]) {
    const z = s * Z
    for (let x of [-GOAL, GOAL]) {
      poles.push(new T.CylinderGeometry(0.064, 0.064, BAR, 12).translate(x, BAR / 2, z))
      line.push([x, BAR, z], [x, BAR, z + s * 1.1], [x, BAR, z + s * 1.1], [x, 0, z + s * 2.35])
      for (let i = 0; i <= 17; i++) {
        let y = (i / 17) * BAR
        line.push([x, y, z], [x, y, z + s * (2.35 - y * 0.51)])
      }
      for (let a = 0.15; a < 2.35; a += 0.15)
        line.push([x, 0, z + s * a], [x, Math.min(BAR, (2.35 - a) / 0.51), z + s * a])
    }
    poles.push(new T.CylinderGeometry(0.068, 0.068, GOAL * 2 + 0.11, 12).rotateZ(pi / 2).translate(0, BAR, z))
    for (let i = 0; i <= 49; i++) {
      const x = -GOAL + (i * 2 * GOAL) / 49
      line.push([x, BAR, z], [x, BAR, z + s * 1.1], [x, BAR, z + s * 1.1], [x, 0, z + s * 2.35])
    }
    for (let i = 0; i <= 17; i++) {
      let y = (i / 17) * BAR
      line.push([-GOAL, y, z + s * (2.35 - y * 0.51)], [GOAL, y, z + s * (2.35 - y * 0.51)])
    }
    for (let k = 0; k < 8; k++) line.push([-GOAL, BAR, z + s * 0.14 * k], [GOAL, BAR, z + s * 0.14 * k])
    for (let a of [-1, 1]) {
      poles.push(new T.CylinderGeometry(0.025, 0.025, 1.6, 6).translate(a * X, 0.8, z))
      mesh(g, new T.PlaneGeometry(0.48, 0.32), basic(0xe8ff38), a * X + 0.22, 1.44, z)
    }
    const t = ribbon('SANTRA', '#efff54', '#0a203d')
    t.repeat.x = 4
    const t2 = ribbon('SANTRA', '#fff', '#17275c')
    t2.repeat.x = 6
    mesh(g, new T.PlaneGeometry(78, 1.13), basic(0xffffff, t), 0, 0.6, s * 56.8).rotation.y = s > 0 ? pi : 0
    mesh(g, new T.PlaneGeometry(113, 1.13), basic(0xffffff, t2), s * 38.8, 0.6, 0).rotation.y = (-s * pi) / 2
  }
  lineSet(g, line, 0xe6f7ff, 0.65)
  let post = mesh(g, mergeGeometries(poles), white)
  post.castShadow = true
}
// Touchline furniture is grouped by material so static props add very few draws.
function touchline(g) {
  const batches = new Map()
  function add(color, geo, x, y, z) {
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color).push(geo.translate(x, y, z))
  }
  const box = (col, w, h, d, x, y, z) => add(col, new T.BoxGeometry(w, h, d), x, y, z)
  const dark = 0x0c1622,
    steel = 0x536478,
    silver = 0xafc0c7
  for (let s of [-1, 1]) {
    let z = s * 12
    box(steel, 3.6, 0.23, 12.8, 42.65, 0.115, z)
    box(0x213450, 0.19, 2.7, 12.8, 44.4, 1.38, z)
    box(dark, 4.25, 0.23, 13, 42.38, 2.76, z)
    box(0xdfff50, 0.12, 0.19, 12.96, 40.23, 2.67, z)
    box(0xdfefff, 0.25, 0.055, 11, 40.88, 2.6, z)
    for (let a of [-1, 1]) {
      box(steel, 0.16, 2.7, 0.15, 40.36, 1.38, z + a * 6.2)
      box(0x344d6a, 3.7, 1.05, 0.18, 42.59, 0.72, z + a * 6.2)
    }
    for (let k = 0; k < 15; k++) {
      const zp = z + (k - 7) * 0.78
      for (let i = 0; i < 2; i++) {
        const x = 41.63 + i * 1.45
        box(dark, 0.55, 0.6, 0.66, x, 0.56 + 0.25 * i, zp)
        box(s === 1 ? 0x304eb3 : 0xbb2a40, 0.18, 0.92, 0.63, x + 0.27, 1.19 + i * 0.25, zp)
        box(0x93a1af, 0.18, 0.09, 0.36, x + 0.16, 1.48 + i * 0.25, zp)
      }
    }
    for (let i = 0; i < 11; i++) {
      const zp = (i - 5) * 9.3,
        x = s * 39.7
      // Stewards and field cameras
      add(0x152139, new T.CylinderGeometry(0.18, 0.135, 0.81, 7), x, 0.44, zp)
      add(0xfda731, new T.CylinderGeometry(0.23, 0.17, 0.54, 7), x, 1.09, zp)
      add(silver, new T.CylinderGeometry(0.225, 0.21, 0.083, 7), x, 1.17, zp)
      add(0xac7155, new T.SphereGeometry(0.138, 7, 5), x, 1.5, zp)
      if (i % 3 === 0) {
        box(steel, 0.14, 1.3, 0.14, x, 0.65, zp + 1.22)
        box(dark, 0.72, 0.44, 0.46, x, 1.4, zp + 1.22)
        box(0x1f2d3c, 0.62, 0.26, 0.29, x - 0.51 * s, 1.42, zp + 1.22)
      }
    }
    // Entry tunnel behind the goal.
    box(0x0b1524, 6.8, 3.1, 1.4, 0, 1.55, s * 59.65)
    box(0x030714, 5, 2.6, 1.45, 0, 1.3, s * 59.46)
    box(0xcdedff, 4.6, 0.09, 0.15, 0, 2.48, s * 58.7)
    for (const a of [-1, 1]) {
      box(0x496082, 0.21, 0.95, 2.2, 2.7 * a, 0.48, s * 57.9)
      box(silver, 0.2, 0.085, 2.2, 2.7 * a, 0.98, s * 57.9)
    }
  }
  for (const [col, list] of batches) {
    mesh(g, mergeGeometries(list), new T.MeshLambertMaterial({ color: col }))
    for (const geo of list) geo.dispose()
  }
}

export function arena(scene) {
  const shine = halo(),
    dome = sky(scene)
  scene.fog = new T.FogExp2(0x6c8fba, 0.0057)
  const hemi = new T.HemisphereLight(0xf2f6ff, 0xa6b7bd, 1.65)
  scene.add(hemi)
  const sun = new T.DirectionalLight(0xffeee3, 2.06)
  scene.add(sun, sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.014
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 70 })
  sun.shadow.camera.updateProjectionMatrix()
  const rim = new T.DirectionalLight(0x9dc5ff, 2.1)
  rim.position.set(3, 4, -6)
  scene.add(rim)
  turf(scene)
  // Ground-level blades, faded by distance and skipped on low quality.
  const coords = [],
    anchors = [],
    tints = [],
    random = rng(865)
  for (let i = 0; i < 16000; i++) {
    const x = (random() - 0.5) * 14,
      z = (random() - 0.5) * 14,
      w = 0.004 + 0.008 * random()
    const h = 0.024 + 0.042 * random(),
      u = random()
    coords.push(x - w, 0, z, x + w, 0, z, x + 0.015, h, z + 0.016)
    anchors.push(x, z, x, z, x, z)
    const a = [0.016 + 0.042 * u, 0.08 + 0.11 * u, 0.021 + 0.018 * u]
    tints.push(...a, ...a, 0.08 + 0.17 * u, 0.25 + 0.32 * u, 0.05 + 0.08 * u)
  }
  const gg = new T.BufferGeometry()
  gg.setAttribute('anchor', new T.Float32BufferAttribute(anchors, 2))
  gg.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  gg.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const tuft = mesh(
    scene,
    gg,
    new T.ShaderMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      vertexShader: `attribute vec2 anchor;varying vec3 shade;void main(){
     vec3 p=position;vec2 center=modelMatrix[3].xz;
     p.xz=p.xz-anchor+mod(anchor-center+7.,14.)-7.;
     vec3 w=(modelMatrix*vec4(p,1.)).xyz;
     p.y*=1.-smoothstep(4.2,7.,length(p.xz));
     shade=color*(.93+.13*sin(w.z*.6));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )

  fittings(scene)
  touchline(scene)
  const { pm, board, theme } = stadium(scene, shine)
  return {
    sun,
    rim,
    board,
    theme,
    update(t, x, z, menu, quality = 1) {
      tuft.visible = !menu && quality > 0
      tuft.position.set(x, 0, z)
      dome.position.x = x
      dome.position.z = z
      pm.uniforms.t.value = t
      sun.position.set(x + (menu ? -15 : -10), menu ? 9 : 17, z + (menu ? -7 : 8))
      sun.target.position.set(x, 0, z)
      sun.intensity = menu ? 4.08 : 2.13
      hemi.intensity = menu ? 1.63 : 1.55
      rim.position.set(menu ? 5 : 3, menu ? 2 : 4, menu ? 1 : -6)
      rim.intensity = menu ? 4.55 : 1.59
    },
  }
}

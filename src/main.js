import { teams, patterns, skins, hairs, cleanProfile, upper, escape as esc, crest, abbr } from './teams.js'
import { sceneSetup } from './view.js'
import { Match, neutral, clamp, shotVector, integrateFreeBall, Z } from './match.js'
const $ = (s) => document.querySelector(s),
  el = (id) => document.getElementById(id)
const icons = {
  sound: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 4q8 8 0 16',
  mute: 'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',
  settings:
    'M9 3 10 1h4l1 3 3 1 2-1 2 3-1 3 2 2-1 4-3 1-1 3-3 1-2-1-3 1-3-2v-3l-3-1-1-4 2-2V6l3-2z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  screen: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  bot: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2z M12 3v4M10 3h4M8 12v3m8-3v3M1 12v4m22-4v4',
  users:
    'M15 21v-2a6 5 0 0 0-6-5H8a6 5 0 0 0-6 5v2 M12 7a3.6 3.6 0 1 1-7.2 0A3.6 3.6 0 1 1 12 7 M16 4a3.5 3.5 0 0 1 0 7m1 4q5 0 5 6',
  back: 'M14 6 8 12l6 6',
  next: 'M10 6 16 12l-6 6',
  arrow: 'M3 12h18m-8-8 8 8-8 8',
  check: 'm4 13 5 5L21 6',
  close: 'm6 6 12 12M18 6 6 18',
  clock: 'M12 3a9 9 0 1 0 .01 0 M12 7v5l4 2',
  bars: 'M4 19v-5h3v5zM11 19V9h3v10zM18 19V4h3v15z',
  adjust: 'M3 7h4m4 0h10M3 17h10m4 0h4 M7 4v6h4V4zM13 14v6h4v-6z',
  shirt: 'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3q-4 6-8 0z',
  edit: 'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1z M14 6l4 4',
  game: 'M8 6h8q3 0 4 4l2 7q0 5-6-1H8q-6 6-6 1l2-7q1-4 4-4zM8 9v4M6 11h4m5 1h.1M18 10h.1',
  arena: 'M2 8C2 4 22 4 22 8S2 12 2 8ZM2 8l2 10q8 4 16 0l2-10M8 12l1 7m7-7-1 7M6 5V2l2 1M17 5V2l2 1',
  pause: 'M7 5h3v14H7zM15 5h3v14h-3z',
  copy: 'M8 8h13v13H8zM16 5V3H3v12h2',
  turn: 'M4 11q-4 6 8 6t8-6M9 14l3 3-3 3M12 4v6',
}
const icon = (k) =>
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>'
const btn = (action, html, cls = '', title = '') =>
  '<button data-do="' +
  action +
  '" class="' +
  cls +
  '" ' +
  (title ? 'title="' + title + '" aria-label="' + title + '"' : '') +
  '>' +
  html +
  '</button>'
const choice = (name, labels, selected) =>
  '<div class="choice">' +
  labels.map((l, i) => btn(name + ':' + i, l, i === selected ? 'active' : '')).join('') +
  '</div>'
const field = (label, html) => '<label class="field"><span>' + label + '</span>' + html + '</label>'
const inp = (id, v, max = 14) =>
  '<input id="' + id + '" maxlength="' + max + '" autocomplete="off" value="' + esc(v) + '">'
const select = (id, arr, i) =>
  '<select id="' +
  id +
  '">' +
  arr
    .map((t, k) => '<option value="' + k + '" ' + (k === i ? 'selected' : '') + '>' + esc(t) + '</option>')
    .join('') +
  '</select>'
const action = (id, name, ic = 'arrow') => btn(id, name + icon(ic), 'cta')
const diff = ['Kolay', 'Orta', 'Zor'],
  sizes = [2, 5, 7, 11],
  minutes = [3, 5, 10, 15]
const panel = el('panel'),
  menu = el('menu'),
  game = el('game'),
  popup = el('popup')
let save = {}
try {
  save = JSON.parse(localStorage.santra2 || '{}')
} catch {}
let profile = cleanProfile(save.profile || { name: 'Muaz', num: 10, skin: 2, hair: 0 }),
  clubs = save.clubs || teams.slice(0, 2).map((v) => ({ ...v }))
let cfg = { side: 0, skill: 1, minutes: 5, size: 7, ...save.cfg }
let settings = { quality: 1, sound: true, volume: 0.65, ...save.settings }
let view,
  playing = false,
  tab = 'home',
  mode = 0,
  editing = cfg.side,
  room = null,
  toastTimer,
  paused = false,
  state,
  me,
  uid = 'local',
  online = null
const persist = () => {
  try {
    localStorage.santra2 = JSON.stringify({ profile, clubs, cfg, settings })
  } catch {}
}
function toast(txt) {
  el('toast').textContent = txt
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el('toast').textContent = ''), 3100)
}
function preview() {
  view.show(profile, clubs[tab === 'teams' ? editing : cfg.side], clubs)
  persist()
}
function slot(t) {
  const active = cfg.side === t,
    team = clubs[t]
  return `<div class="clubTile ${active ? 'picked' : ''}" style="--club:${team.base};--detail:${team.trim}">
  ${btn('prev:' + t, icon('back'), 'dir left', 'Önceki takım')}
  ${btn('side:' + t, `<span class="emblem">${crest(team)}</span><strong>${esc(team.name)}</strong><small>${active ? icon('check') + ' Takımım' : 'Bu takıma geç'}</small>`, 'chooseClub', 'Takımı seç')}
  ${btn('next:' + t, icon('next'), 'dir right', 'Sonraki takım')}</div>`
}
function rules() {
  const item = (label, value, ic) =>
    btn(
      'rules',
      icon(ic) + '<span><small>' + label + '</small><strong>' + value + '</strong></span>' + icon('next'),
      'param',
    )
  return (
    '<div class="ruleRow">' +
    (mode
      ? item('Süre', cfg.minutes + ' dk', 'clock') +
        '<div class="param keep">' +
        icon('bot') +
        '<span><small>İki kaleci</small><strong>Orta seviye</strong></span></div>'
      : item('Kadro', cfg.size + ' × ' + cfg.size, 'users') +
        item('Süre', cfg.minutes + ' dk', 'clock') +
        item('Zorluk', diff[cfg.skill], 'bars')) +
    '</div>'
  )
}
function paint() {
  panel.className = tab === 'home' ? 'launch' : tab === 'room' ? 'lobby' : 'form'
  menu.dataset.tab = tab
  document
    .querySelectorAll('nav button')
    .forEach((b) =>
      b.classList.toggle('selected', b.dataset.do === tab || (tab === 'room' && b.dataset.do === 'home')),
    )
  if (tab === 'home') {
    panel.innerHTML = `<div class="tabs">
  ${btn('bot', icon('bot') + 'Botlarla', !mode ? 'on' : '')}
  ${btn('friends', icon('users') + 'Arkadaşlarla', mode ? 'on' : '')}</div>
  <div class="menuHeading"><h1>${mode ? 'ÖZEL <em>ODA</em>' : 'TAKIMINI <em>SEÇ</em>'}</h1>
  ${mode ? '<p>1’e 5 ya da 4’e 4 oynayın. Sahada yalnızca siz ve iki bot kaleci varsınız.</p>' : ''}</div>
  <div class="duel">${slot(0)}<b class="against">VS</b>${slot(1)}</div>${rules()}
  ${mode ? '<div class="joinActions">' + action('create', 'ODA KUR') + btn('join', 'KODLA KATIL', 'secondary') + '</div>' : action('start', 'MAÇA BAŞLA')}
  ${btn('profile', crest(clubs[cfg.side]) + '<span><small>' + esc(clubs[cfg.side].name) + '</small><b>' + esc(profile.name) + ' &nbsp; <i>#' + profile.num + '</i></b></span>' + icon('edit'), 'heroBadge')}`
  } else if (tab === 'teams') {
    const t = clubs[editing]
    panel.innerHTML =
      '<h2>TAKIM <em>TASARIMI</em></h2>' +
      choice('edit', ['Ev sahibi', 'Deplasman'], editing) +
      '<div class="pair">' +
      field(
        'Hazır takım',
        select(
          'preset',
          [...teams.map((t) => t.name), 'Özel'],
          teams.findIndex((q) => q.name === t.name) < 0
            ? teams.length
            : teams.findIndex((q) => q.name === t.name),
        ),
      ) +
      field('Takım adı', inp('clubName', t.name)) +
      '</div>' +
      '<div class="field"><span>Arma</span><div class="logos">' +
      teams
        .map((q, i) =>
          btn('crest:' + i, crest({ ...t, logo: i }), i === t.logo ? 'active' : '', 'Arma ' + (i + 1)),
        )
        .join('') +
      '</div></div>' +
      '<div class="row">' +
      field('Forma deseni', select('pattern', patterns, t.style)) +
      field('Ana renk', '<input id="base" type="color" value="' + t.base + '">') +
      field('Detay', '<input id="trim" type="color" value="' + t.trim + '">') +
      '</div>' +
      '<div class="hint">' +
      icon('turn') +
      'Oyuncuyu döndürmek için sürükle.</div>' +
      action('home', 'KAYDET', 'check')
  } else if (tab === 'profile') {
    const swatches = (key, colors) =>
      '<div class="swatches">' +
      colors
        .map(
          (c, i) =>
            '<button title="Ton ' +
            (i + 1) +
            '" class="' +
            (i === profile[key] ? 'active' : '') +
            '" data-do="' +
            key +
            ':' +
            i +
            '" style="background:#' +
            c.toString(16).padStart(6, '0') +
            '"></button>',
        )
        .join('') +
      '</div>'
    panel.innerHTML =
      '<h2>FUTBOL<em>CUM</em></h2><div class="pair">' +
      field('Forma ismi', inp('name', profile.name, 12)) +
      field('Sırt numarası', '<input id="num" type="number" min="1" max="99" value="' + profile.num + '">') +
      '</div>' +
      field('Ten rengi', swatches('skin', skins)) +
      field('Saç rengi', swatches('hair', hairs)) +
      '<div class="hint">' +
      icon('turn') +
      'Oyuncuyu döndürmek için sürükle.</div>' +
      action('home', 'KAYDET', 'check')
  } else if (tab === 'room') paintRoom()
}
function openTab(a) {
  tab = a
  paint()
  preview()
}
function modal(title, html, close = 'close') {
  popup.innerHTML =
    '<div class="row"><h2>' +
    title +
    '</h2>' +
    (close ? btn(close, icon('close'), 'close', 'Kapat') : '') +
    '</div>' +
    html
  if (!popup.open) popup.showModal()
}
function options() {
  modal(
    'AYARLAR',
    field('Görüntü kalitesi', choice('quality', ['Düşük', 'Dengeli', 'Yüksek'], settings.quality)) +
      field(
        'Ses seviyesi',
        '<input type="range" id="volume" value="' +
          (settings.sound ? settings.volume * 100 : 0) +
          '" min="0" max="100">',
      ) +
      action('close', 'TAMAM', 'check'),
  )
}
function help() {
  const hints = [
    ['Hareket', 'W A S D'],
    ['Depar', 'Shift'],
    ['Çalım (top sürerken)', 'Yön + C'],
    ['Pas ver / pas iste', 'E'],
    ['Havadan pas', 'R'],
    ['Şut gücü için basılı tut', 'Sol tık / K'],
    ['Şutta köşeyi seç', 'A / D'],
    ['Top çal', 'Boşluk'],
    ['Kamerayı çevir', 'Sağ tık + sürükle'],
    ['Topu takip et', 'F'],
    ['Kaleye dön', 'Q'],
    ['Yakınlaştır', 'Tekerlek'],
    ['Maç menüsü', 'Esc'],
  ]
  modal(
    'KONTROLLER',
    hints.map(([a, b]) => '<div class="row key">' + a + '<kbd>' + b + '</kbd></div>').join('') +
      '<p>Topa yaklaşınca kontrolü alırsın. Şut için kamerayı kaleye çevir. Mobilde sağ tarafta sürükleyerek bakabilirsin.</p>',
  )
}
async function init() {
  await Promise.all([
    document.fonts.load('italic 900 48px Barlow', 'İMAÇ'),
    document.fonts.load('800 48px Barlow', 'Çİ10'),
    document.fonts.load('600 16px Inter', 'ÜŞğ'),
  ])
  view = sceneSetup(el('world'))
  view.resize(settings.quality)
  for (const a of ['sound', 'screen', 'settings'])
    $('[data-do="' + a + '"]').innerHTML = icon(a === 'sound' && !settings.sound ? 'mute' : a)
  el('help').innerHTML = icon('game') + 'Kontroller'
  el('ground').innerHTML = icon('arena') + ' SANTRA ARENA ' + icon('next')
  el('pause').innerHTML = icon('pause')
  openTab('home')
  menu.hidden = false
  view.frame(0.02, 0)
  el('intro').hidden = true
  requestAnimationFrame(loop)
  const code = new URL(location.href).searchParams.get('oda')
  if (code) {
    mode = 1
    paint()
    joinDialog(code)
  }
}
init().catch((e) => {
  console.error(e)
  el('intro').innerHTML =
    '<b>SANTRA</b><span>3D görüntü yüklenemedi. WebGL 2 ve donanım hızlandırmayı kontrol et.</span>'
})
let last = 0
function loop(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.16)
  last = now
  if (playing) playFrame(dt, now)
  view.frame(dt, now * 0.001, state, me)
  if (playing && me) drawHUD(now)
  requestAnimationFrame(loop)
}

// Room packets are relayed by api/ws.js. All guests send controls to one authoritative host.
let guestGoal = null,
  lastInput = 0,
  lastPacket = 0,
  lastSync = 0,
  heartbeat = 0
function joinDialog(code = '') {
  modal(
    'ODAYA KATIL',
    field('Oda kodu', inp('code', code, 8)) +
      field('Forma ismi', inp('guestName', profile.name === 'Muaz' ? 'Misafir' : profile.name, 12)) +
      choice('joinSide', ['Ev sahibi', 'Deplasman'], 1 - cfg.side) +
      action('connect', 'KATIL'),
  )
  el('code').style.textTransform = 'uppercase'
}
function counts() {
  return [0, 1].map((t) => room.members.filter((v) => v.t === t).length)
}
function paintRoom() {
  let { members, code, host, teams, conf } = room
  const mine = members.find((m) => m.id === uid)
  const [a, b] = counts()
  const teamCards = teams
    .map((team, t) => {
      const chosen = mine.t === t,
        group = members.filter((m) => m.t === t)
      const roster = group
        .map(
          (m) =>
            `<div class="member"><b>${m.num}</b><span>${esc(m.name)}</span>${m.id === uid ? '<small>Sen</small>' : ''}</div>`,
        )
        .join('')
      return `<section style="--club:${team.base}" class="rosterSide ${chosen ? 'mine' : ''}">
    ${btn('lobby:' + t, crest(team) + '<span>' + esc(team.name) + '</span><b>' + group.length + '</b>', 'pickSide')}
    <div class="list">${roster || '<p>Henüz kimse yok</p>'}</div>
    ${btn('lobby:' + t, chosen ? icon('check') + ' Takımım' : 'Bu takıma geç', 'switchSide')}
   </section>`
    })
    .join('')
  panel.className = 'lobby'
  panel.innerHTML = `<div class="row"><div class="sub">ARKADAŞ MAÇI</div>${btn('leave', 'Odadan çık ' + icon('close'), 'exitRoom')}</div>
 <div class="invitation"><div><small>ODA KODU</small><strong>${code}</strong></div>${btn('copy', icon('copy') + 'Davet linkini kopyala', 'invite')}</div>
 <div class="roomSize"><strong>${a} <em>v</em> ${b}</strong><span>${members.length} oyuncu · ${conf.minutes} dk<br>Kaleciler bot · Orta seviye</span></div>
 <div class="rosters">${teamCards}</div>
 <p class="lobbyHint">${!a || !b ? 'Başlamak için her takımda en az bir oyuncu olmalı.' : 'Takımlar eşit olmak zorunda değil. İstediğin tarafa geç.'}</p>
 ${host ? '<button data-do="onlineStart" class="cta" ' + (!a || !b ? 'disabled' : '') + '>MAÇA BAŞLA ' + icon('arrow') + '</button>' : '<div class="waiting">Oda sahibinin maçı başlatması bekleniyor…</div>'}`
}
function send(o) {
  const s = online?.socket
  if (s?.readyState === 1 && s.bufferedAmount < 300000) s.send(JSON.stringify(o))
}
function announce() {
  if (!room?.host) return
  send({
    kind: 'room',
    members: room.members,
    teams: room.teams,
    conf: room.conf,
    live: playing,
    serial: room.serial,
    roster: playing
      ? state.players.map(({ id, name, num, skin, hair, bot, gk, t }) => ({
          id,
          name,
          num,
          skin,
          hair,
          bot,
          gk,
          t,
        }))
      : null,
  })
}
function snapshot() {
  if (!playing || !room?.host) return
  const m = state
  send({
    kind: 'frame',
    serial: room.serial,
    score: m.score,
    time: m.time,
    goal: m.goal,
    lock: m.lock,
    intro: m.intro,
    conceded: m.conceded,
    notice: m.notice,
    nt: m.nt,
    done: m.done,
    stats: m.stats,
    evt: m.evt,
    event: m.event,
    b: m.b,
    owner: m.owner?.id,
    rows: m.players.map((p) => [
      Math.round(p.x * 100),
      Math.round(p.z * 100),
      Math.round(p.yaw * 100),
      Math.round(p.vx * 100),
      Math.round(p.vz * 100),
      Math.round(p.energy * 100),
      Math.round(p.kick * 100),
      Math.round(p.dive * 100),
      Math.round(p.lunge * 100),
      Math.round(p.cut * 100),
      Math.round((p.stumble || 0) * 100),
    ]),
  })
}
function removeMember(id) {
  room.members = room.members.filter((p) => p.id !== id)
  if (playing) {
    state.leave(id)
    if (counts().some((n) => n === 0)) {
      toLobby()
      toast('Bir takım boş kaldığı için odaya dönüldü.')
      return
    }
  }
  if (!playing) paintRoom()
  announce()
}
function onInput(id, msg) {
  if (!room || !room.host || id === uid) return
  const m = room.members.find((v) => v.id === id)
  online.seen.set(id, Date.now())
  if (msg.kind === 'leave') {
    online.seen.delete(id)
    if (m) removeMember(id)
    return
  }
  if (msg.kind === 'hello') {
    if (!validMember({ ...msg, id })) return
    if (!m) {
      const member = { ...cleanProfile(msg), id, t: msg.t === 0 ? 0 : 1 }
      room.members.push(member)
      if (playing) state.join(member)
    } else if (!playing) m.t = msg.t === 0 ? 0 : 1
    if (!playing) paintRoom()
    announce()
    snapshot()
  } else if (msg.kind === 'control' && m && playing) {
    let input = neutral()
    for (const k of ['x', 'z', 'dx', 'dz', 'power'])
      input[k] = Number.isFinite(msg[k]) ? clamp(msg[k], -1, 1) : 0
    input.sprint = msg.sprint === true
    input.act = ['shot', 'pass', 'lob', 'tackle', 'cut'].includes(msg.act)
      ? msg.act
      : state.inputs[id]?.act || ''
    input.expiry = performance.now() + 320
    const pending = state.inputs[id]
    if (!msg.act && pending?.act) {
      input.dx = pending.dx
      input.dz = pending.dz
      input.power = pending.power
    }
    state.inputs[id] = input
  }
}
// Accept only the wire format drawn by the UI. Remote peers cannot provide markup.
const finiteList = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
function validMember(m) {
  return (
    m &&
    typeof m.id === 'string' &&
    [0, 1].includes(m.t) &&
    typeof m.name === 'string' &&
    m.name.length <= 12 &&
    Number.isInteger(m.num) &&
    m.num > 0 &&
    Number.isInteger(m.skin) &&
    m.skin >= 0 &&
    m.skin <= 4 &&
    Number.isInteger(m.hair) &&
    m.hair >= 0 &&
    m.hair <= 3
  )
}
function validRoom(msg) {
  const kit = (t) =>
    t &&
    typeof t.name === 'string' &&
    t.name.length <= 14 &&
    Number.isInteger(t.logo) &&
    t.logo >= 0 &&
    t.logo < 8 &&
    Number.isInteger(t.style) &&
    [t.base, t.trim].every((v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))
  return (
    msg.conf &&
    msg.conf.online === true &&
    msg.conf.skill === 1 &&
    minutes.includes(msg.conf.minutes) &&
    [0, 1, 2].includes(msg.conf.skill) &&
    Array.isArray(msg.teams) &&
    msg.teams.length === 2 &&
    msg.teams.every(kit) &&
    Array.isArray(msg.members) &&
    msg.members.every(validMember) &&
    (!msg.live || (Array.isArray(msg.roster) && msg.roster.every(validMember)))
  )
}
function validFrame(msg) {
  return (
    msg.kind === 'frame' &&
    finiteList(msg.score, 2) &&
    typeof msg.notice === 'string' &&
    Array.isArray(msg.stats) &&
    msg.stats.length === 2 &&
    msg.stats.every((v) => finiteList(v, 3)) &&
    msg.b &&
    finiteList([msg.b.x, msg.b.y, msg.b.z, msg.time, msg.nt, msg.goal, msg.lock], 7) &&
    Array.isArray(msg.rows) &&
    msg.rows.every((v) => finiteList(v, 11))
  )
}

function onState(msg) {
  if (!online || online.host) return
  online.last = Date.now()
  if (msg.kind === 'exit') {
    quit()
    toast('Oda sahibi odadan ayrıldı.')
    return
  }
  if (msg.kind === 'room') {
    if (!validRoom(msg)) return
    const mine = msg.members.find((m) => m.id === uid)
    if (!mine) {
      send({ kind: 'hello', ...profile, t: online.side })
      return
    }
    let first = !room,
      old = room?.serial
    room = { ...msg, code: online.code, host: false }
    if (first) {
      popup.close()
      tab = 'room'
      view.show(profile, room.teams[mine.t], room.teams)
    }
    online.side = mine.t
    if (!msg.live) {
      if (playing) toLobby()
      if (first || online.list !== JSON.stringify(msg.members) || panel.className !== 'lobby') {
        paint()
        view.show(profile, room.teams[mine.t], room.teams)
      }
      online.list = JSON.stringify(msg.members)
    } else if (!playing || old !== msg.serial) {
      guestGoal = null
      startMatch(false)
    }
    return
  }
  if (
    !room ||
    !playing ||
    msg.serial !== room.serial ||
    !room.roster ||
    !validFrame(msg) ||
    msg.rows.length !== room.roster.length
  )
    return
  let roster = room.roster
  msg.players = msg.rows.map((v, i) => ({
    ...roster[i],
    x: v[0] / 100,
    z: v[1] / 100,
    yaw: v[2] / 100,
    vx: v[3] / 100,
    vz: v[4] / 100,
    energy: v[5] / 100,
    kick: v[6] / 100,
    dive: v[7] / 100,
    lunge: v[8] / 100,
    cut: v[9] / 100,
    stumble: v[10] / 100,
  }))
  msg.owner = msg.players.find((p) => p.id === msg.owner)
  guestGoal = msg
  if (
    !state ||
    state.players.length !== msg.players.length ||
    state.players.some((p, i) => p.id !== msg.players[i].id)
  ) {
    state = { ...msg, players: msg.players.map((p) => ({ ...p })), b: { ...msg.b } }
  }
}
function interpolate(dt) {
  const m = guestGoal
  if (!m || !state) return
  let f = 1 - Math.exp(-dt * 20)
  const mix = (p, q) => {
    if (Math.hypot(p.x - q.x, p.z - q.z) > 4) return Object.assign(p, q)
    const stop = q.id === uid && q.vx === 0 && q.vz === 0
    if (stop) return Object.assign(p, q)
    const x = p.x + (q.x - p.x) * f,
      z = p.z + (q.z - p.z) * f,
      y = p.y + (q.y - p.y) * f
    Object.assign(p, q, { x, z })
    if (q.y !== undefined) p.y = y
  }
  for (let i = 0; i < m.players.length; i++) mix(state.players[i], m.players[i])
  mix(state.b, m.b)
  Object.assign(state, m, { b: state.b, players: state.players })
  state.owner = state.players.find((p) => p.id === m.owner?.id)
}
function connect(host, code, side) {
  if (location.protocol === 'file:') {
    modal(
      'ÇEVRİM İÇİ',
      '<p>Arkadaş maçları için oyunu Vercel adresinden veya proje sunucusundan aç. Bu dosyada botlarla hemen oynayabilirsin.</p>' +
        action('close', 'TAMAM'),
    )
    return
  }
  if (online) return
  const client = (online = {
    host,
    code,
    side,
    key: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(
      '',
    ),
    seen: new Map(),
    last: Date.now(),
    retry: 0,
  })
  modal('BAĞLANIYOR', '<p>Stadyuma bağlantı kuruluyor…</p>', 'cancel')
  function open() {
    if (client !== online) return
    const ws = (client.socket = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws',
    ))
    ws.onopen = () => {
      if (client === online) send({ key: client.key, create: host, code })
    }
    ws.onmessage = (e) => {
      if (client !== online) return
      const v = JSON.parse(e.data.slice(1))
      switch (e.data[0]) {
        case 'o':
          uid = v[1]
          client.code = v[0]
          client.retry = 0
          if (host) {
            if (!room) {
              room = {
                code: v[0],
                host: true,
                members: [{ ...profile, id: uid, t: cfg.side }],
                teams: structuredClone(clubs),
                conf: { ...cfg, online: true, skill: 1 },
                serial: 0,
              }
              popup.close()
              openTab('room')
            }
            announce()
          } else send({ kind: 'hello', ...profile, t: client.side })
          break
        case 'i':
          if (host) onInput(...v)
          break
        case 's':
          if (!host) onState(v)
          break
      }
    }
    ws.onclose = () => {
      if (client !== online) return
      if (room) toast('Bağlantı yenileniyor…')
      setTimeout(open, Math.min(4000, 450 * 2 ** Math.min(4, client.retry++)))
    }
  }
  open()
  client.timer = setInterval(() => {
    const now = Date.now()
    if ((!room && now - client.last > 13000) || (!host && now - client.last > 18000)) {
      quit()
      modal(
        'BAĞLANTI YOK',
        '<p>Oda kodunu ve bağlantını kontrol et. Sunucu farklı Vercel örneklerine dağıtıldıysa REDIS_URL ayarı gerekir.</p>' +
          action('close', 'TAMAM'),
      )
      return
    }
    if (host && room) {
      for (const [id, time] of client.seen) {
        if (now - time > 14000) {
          client.seen.delete(id)
          removeMember(id)
        } else if (playing && now - time > 420) delete state.inputs[id]
      }
      announce()
      if (playing && state.done) snapshot()
    } else if (!host) {
      if (!room) send({ kind: 'hello', ...profile, t: side })
      else send({ kind: 'ping' })
    }
  }, 1250)
}
function quit() {
  if (online) {
    send({ kind: online.host ? 'exit' : 'leave' })
    clearInterval(online.timer)
    const socket = online.socket
    online = null
    socket.close()
  }
  room = null
  uid = 'local'
  playing = false
  popup.close()
  game.hidden = true
  menu.hidden = false
  paused = false
  resetKeys()
  openTab('home')
  soundLevel()
  if (location.search.includes('oda='))
    try {
      history.replaceState(null, '', location.pathname)
    } catch {}
}
function toLobby() {
  playing = false
  popup.close()
  game.hidden = true
  menu.hidden = false
  paused = false
  resetKeys()
  soundLevel()
  const m = room.members.find((m) => m.id === uid)
  tab = 'room'
  view.show(profile, room.teams[m.t], room.teams)
  paint()
  announce()
}

// Audio is only started by a user gesture.
const crowd = el('crowd')
let audioCtx,
  audioEvent = -1,
  boost = 0
function soundLevel() {
  crowd.volume = settings.sound
    ? settings.volume *
      (playing ? (paused ? 0.13 : boost > performance.now() ? 1 : 0.5) : view?.tour ? 0.6 : 0.13)
    : 0
  const i = $('[data-do="sound"]')
  if (i) i.innerHTML = icon(settings.sound ? 'sound' : 'mute')
}
function enableSound() {
  if (!settings.sound) return
  if (!audioCtx && window.AudioContext) audioCtx = new AudioContext()
  if (audioCtx?.state === 'suspended') audioCtx.resume().catch(() => {})
  soundLevel()
  if (crowd.paused) crowd.play().catch(() => {})
}
function effect(t) {
  const ac = audioCtx
  if (!ac || !settings.sound) return
  const tone = (a, b, d, g, delay = 0) => {
    const o = ac.createOscillator(),
      v = ac.createGain(),
      now = ac.currentTime + delay
    o.frequency.setValueAtTime(a, now)
    o.frequency.exponentialRampToValueAtTime(b, now + d)
    v.gain.setValueAtTime(0.00001, now)
    v.gain.exponentialRampToValueAtTime(g * settings.volume + 0.0001, now + 0.008)
    v.gain.exponentialRampToValueAtTime(0.0001, now + d)
    o.connect(v).connect(ac.destination)
    o.start(now)
    o.stop(now + d + 0.01)
  }
  if (t === 'whistle' || t === 'end' || t === 'goal') {
    for (let i = 0; i < (t === 'end' ? 3 : 1); i++) {
      tone(2920, 3040, 0.48, 0.069, i * 0.265)
      tone(3140, 3080, 0.35, 0.044, i * 0.265)
    }
  } else if (t === 'post') tone(740, 460, 0.47, 0.2)
  else {
    let v = t === 'touch' ? 0.12 : t === 'shoot' ? 0.72 : 0.4
    tone(163, 42, 0.204, v)
    tone(445, 73, 0.065, v * 0.33)
  }
  if (t === 'goal' || t === 'save') {
    boost = performance.now() + (t === 'goal' ? 3400 : 980)
    soundLevel()
    setTimeout(soundLevel, 3500)
    setTimeout(soundLevel, 1100)
  }
}
let keys = new Set(),
  joy = [0, 0],
  stickId = null,
  dragId = null,
  lastX,
  lastY,
  shotAt = 0,
  act = '',
  power = 0.1,
  touchRun = false
let startAt = 0,
  lastStep = 0,
  acc = 0,
  prevScore = '',
  prevText = '',
  activeClubs = clubs
function resetKeys() {
  keys.clear()
  joy = [0, 0]
  act = ''
  shotAt = 0
  dragId = null
  stickId = null
  touchRun = false
  $('#pad i').style.transform = ''
  el('power').style.display = 'none'
}
function startMatch(authority = true) {
  popup.close()
  paused = false
  resetKeys()
  menu.hidden = true
  game.hidden = false
  playing = true
  activeClubs = room?.teams || clubs
  const members = room?.members || [{ ...profile, t: cfg.side, id: uid }],
    side = members.find((p) => p.id === uid).t
  state = authority
    ? new Match(room ? { ...room.conf, online: true, skill: 1 } : { ...cfg, clubs, online: false }, members)
    : null
  me = null
  view.start(activeClubs, side)
  prevScore = prevText = ''
  el('score').innerHTML = ''
  el('msg').innerHTML = ''
  el('hudHelp').style.opacity = '1'
  audioEvent = -1
  startAt = lastStep = performance.now()
  acc = 0
  lastPacket = lastInput = 0
  soundLevel()
  if (room?.host) {
    room.serial++
    announce()
    snapshot()
  }
}
function pause() {
  if (!playing || state?.done) return
  paused = true
  resetKeys()
  soundLevel()
  modal(
    'MAÇ MENÜSÜ',
    (room
      ? '<p>Çevrim içi maç devam ediyor. Oda kodu <b>' +
        room.code +
        '</b></p>' +
        btn('copy', icon('copy') + 'Davet bağlantısını kopyala')
      : '') +
      action('resume', 'DEVAM ET') +
      field('Görüntü kalitesi', choice('quality', ['Düşük', 'Dengeli', 'Yüksek'], settings.quality)) +
      btn('sound', settings.sound ? 'Sesi kapat' : 'Sesi aç', 'secondary') +
      (room
        ? room.host
          ? btn('lobbyBack', 'Maçı bitir ve odaya dön', 'secondary')
          : ''
        : btn('start', 'Yeniden başlat', 'secondary')) +
      btn('leave', 'Maçtan çık'),
    'resume',
  )
}
function endMatch() {
  const rows = ['Şut', 'Pas', 'Kurtarış']
    .map(
      (t, i) =>
        '<div class="row"><b>' + state.stats[0][i] + '</b>' + t + '<b>' + state.stats[1][i] + '</b></div>',
    )
    .join('')
  const score = state.score
  modal(
    'MAÇ SONU',
    '<div class="row"><span>' +
      esc(activeClubs[0].name) +
      '</span><b class="huge">' +
      score[0] +
      '–' +
      score[1] +
      '</b><span>' +
      esc(activeClubs[1].name) +
      '</span></div>' +
      rows +
      (room
        ? room.host
          ? action('onlineStart', 'RÖVANŞ') + btn('lobbyBack', 'Odaya dön')
          : '<p>Rövanşı oda sahibi başlatabilir.</p>'
        : action('start', 'RÖVANŞ')) +
      btn('leave', 'Ana menü', 'secondary'),
    '',
  )
}
const owns = () => state?.owner?.id === uid
function aimVector() {
  const h = clamp(+keys.has('KeyD') - keys.has('KeyA') + joy[0], -1, 1)
  const cs = Math.cos(view.yaw),
    sn = Math.sin(view.yaw)
  const side = Math.abs(h) > 0.16 ? 0.37 * h : 0
  const m = Math.hypot(1, side)
  return [(-sn + cs * side) / m, (-cs - sn * side) / m]
}
function input() {
  let h = +keys.has('KeyD') - keys.has('KeyA') + joy[0],
    v = +keys.has('KeyS') - keys.has('KeyW') + joy[1]
  const cs = Math.cos(view.yaw),
    sn = Math.sin(view.yaw)
  let x = h * cs + v * sn,
    z = v * cs - h * sn
  let o = {
    x,
    z,
    dx: -sn,
    dz: -cs,
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || touchRun,
    act,
    power,
  }
  if ((act === 'pass' || act === 'lob') && Math.hypot(x, z) > 0.2) {
    o.dx = x
    o.dz = z
  }
  if (act === 'shot') {
    const aim = aimVector()
    o.dx = aim[0]
    o.dz = aim[1]
  }
  act = ''
  return o
}
function simulate() {
  if (!playing || !state || (room && !room.host) || state.done) return
  const now = performance.now()
  acc += Math.min(0.26, (now - lastStep) / 1000)
  lastStep = now
  if (paused && !room) {
    acc = 0
    return
  }
  const next = input()
  if (!next.act && state.inputs[uid]?.act) {
    next.act = state.inputs[uid].act
    next.power = state.inputs[uid].power
    next.dx = state.inputs[uid].dx
    next.dz = state.inputs[uid].dz
  }
  if (room?.host) {
    for (const id of Object.keys(state.inputs)) {
      if (now > state.inputs[id].expiry) delete state.inputs[id]
    }
  }
  state.inputs[uid] = next
  while (acc >= 1 / 60) {
    state.step(1 / 60)
    acc -= 1 / 60
  }
  if (room && (now - lastPacket >= 48 || state.done)) {
    snapshot()
    lastPacket = now
  }
}
setInterval(simulate, 1000 / 60)
setInterval(() => {
  if (playing && state && !state.done && room && !room.host && performance.now() - lastInput >= 44) {
    send({ ...input(), kind: 'control' })
    lastInput = performance.now()
  }
}, 48)
function playFrame(dt, now) {
  if (!state) return
  if (room && !room.host) {
    if (now - lastInput > 42 || act) {
      send({ ...input(), kind: 'control' })
      lastInput = now
    }
    interpolate(dt)
  } else simulate()
  me = state.players.find((p) => p.id === uid)
  if (audioEvent !== state.event) {
    if (!state.intro) effect(state.evt)
    audioEvent = state.event
  }
  if (state.done && (!popup.open || paused)) {
    paused = false
    endMatch()
  }
}
const canvas = el('hud'),
  hud = canvas.getContext('2d')
function drawHUD(now) {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(1.5, devicePixelRatio),
    small = w < 770 || matchMedia('(pointer:coarse)').matches
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    hud.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  hud.clearRect(0, 0, w, h)
  const time = Math.ceil(state.time),
    s = state.score.join(' – '),
    b = state.b
  if (prevScore !== s) {
    el('score').innerHTML =
      activeClubs.map((t) => '<span>' + crest(t) + esc(abbr(t)) + '</span>').join('<b>' + s + '</b>') +
      '<time></time>'
    prevScore = s
  }
  const clock = Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')
  if ($('#score time').textContent !== clock) $('#score time').textContent = clock
  let text = state.nt > 0 ? (state.goal > 0 ? '<b>GOL!</b>' : '') + esc(state.notice) : ''
  if (state.intro) text = state.lock > 2.85 ? 'SANTRA ARENA' : String(Math.max(1, Math.ceil(state.lock)))
  if (text !== prevText) {
    el('msg').innerHTML = text
    prevText = text
  }
  el('hudHelp').style.opacity = now - startAt < 12500 ? '1' : '0'
  const c = hud,
    main = '#dbff41'
  if ((state.intro && state.lock > 0.42) || state.goal > 0) return
  function circle(x, y, r, color, outline = false) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    if (outline) {
      c.strokeStyle = '#07111aaa'
      c.lineWidth = 1.5
      c.stroke()
    }
  }
  function label(x, y, str, color, bg = '#07111ecc') {
    c.font = '700 11px Inter'
    c.textAlign = 'center'
    let l = c.measureText(str).width + 14
    c.fillStyle = bg
    c.beginPath()
    c.roundRect(x - l / 2, y - 13, l, 19, 4)
    c.fill()
    c.fillStyle = color
    c.fillText(str, x, y)
  }
  for (let p of state.players) {
    if (me === p || p.gk) continue
    const r = Math.hypot(me.x - p.x, me.z - p.z)
    if (r > 34) continue
    const [x, y, visible] = view.project(p.x, 2.08, p.z)
    if (!visible || x < 0 || x > w) continue
    const a = p.t === me.t ? '#93e7ff' : '#ff7676'
    if (!p.bot || state.owner === p) label(x, y - 8, p.name, a)
    c.fillStyle = a
    c.beginPath()
    c.moveTo(x - 4, y)
    c.lineTo(x + 4, y)
    c.lineTo(x, y + 6)
    c.fill()
  }
  const [u, v] = view.project(me.x, 2.08, me.z)
  if (small) {
    c.fillStyle = '#07111ed6'
    c.fillRect(u - 23, v - 7, 46, 6)
    c.fillStyle = me.energy > 0.22 ? main : '#ff9d66'
    c.fillRect(u - 22, v - 6, 44 * me.energy, 4)
  }
  if (!owns() && Math.hypot(b.vx, b.vz) > 8) {
    for (let i = 1; i < 9; i++) {
      const t = i * 0.014
      const [ax, ay, see] = view.project(
        b.x - b.vx * t,
        Math.max(0.11, b.y - b.vy * t - 4.9 * t * t),
        b.z - b.vz * t,
      )
      if (see) circle(ax, ay, (9 - i) * 0.44, 'rgba(245,255,211,' + (9 - i) * 0.043 + ')')
    }
  }
  if (owns() && shotAt) {
    const power = clamp((now - shotAt) / 910, 0.16, 1)
    const [ax, az] = aimVector(),
      v = shotVector(me, power, ax, az)
    const sim = {
      x: me.x + v.dx * 0.84,
      z: me.z + v.dz * 0.84,
      y: 0.19,
      vx: v.dx * v.speed,
      vz: v.dz * v.speed,
      vy: v.loft,
      spin: v.spin,
    }
    const [startX, startY] = view.project(b.x, b.y, b.z)
    c.save()
    c.strokeStyle = power > 0.93 ? '#ffd776' : '#e6ff80'
    c.lineWidth = 2.15
    c.setLineDash([5, 6])
    c.lineDashOffset = -now * 0.024
    c.beginPath()
    c.moveTo(startX, startY)
    let end
    for (let i = 0; i < 105; i++) {
      integrateFreeBall(sim, 1 / 60)
      const [x, y, ok] = view.project(sim.x, sim.y, sim.z)
      if (!ok) break
      if (i % 2 === 0) c.lineTo(x, y)
      if (Math.abs(sim.z) >= Z) {
        end = [x, y]
        break
      }
    }
    c.globalAlpha = 0.87
    c.stroke()
    c.restore()
    if (end) {
      circle(end[0], end[1], 6, '#052038b2')
      circle(end[0], end[1], 3.2, '#dcff48')
    }
  }
  const [bx, by, see] = view.project(b.x, b.y, b.z)
  if (see && bx > 0 && bx < w && by > 0 && by < h) {
    let r = clamp(115 / Math.max(1, Math.hypot(b.x - me.x, b.z - me.z) + 5), 5, 16)
    if (owns()) circle(bx, by, Math.min(r - 2, 10), '#ffffef45')
    c.strokeStyle = 'rgba(250,255,200,.92)'
    c.lineWidth = 1.7
    c.beginPath()
    c.arc(bx, by, r, Math.PI * 0.2, Math.PI * 0.8)
    c.stroke()
    if (!owns()) {
      c.fillStyle = '#eeff91'
      c.beginPath()
      c.moveTo(bx - 4, by - r - 10)
      c.lineTo(bx + 4, by - r - 10)
      c.lineTo(bx, by - r - 4)
      c.fill()
    }
  }
  if (!see || bx < 10 || bx > w - 10 || by < 0 || by > h - 10) {
    let a = Math.atan2(b.z - me.z, b.x - me.x) + view.yaw
    let x = w / 2 + Math.cos(a) * Math.min(w * 0.39, 254),
      y = h / 2 + Math.sin(a) * h * 0.34
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.fillStyle = main
    c.beginPath()
    c.moveTo(15, 0)
    c.lineTo(-4, -8)
    c.lineTo(-4, 8)
    c.fill()
    c.restore()
    label(x, y + 24, Math.round(Math.hypot(b.x - me.x, b.z - me.z)) + ' m', main)
  }
  // Minimap is always oriented towards the opponent's goal.
  const sc = small ? 0.86 : 1.41,
    mw = 68 * sc,
    mh = 105 * sc,
    sign = me.t ? -1 : 1
  c.save()
  c.translate(
    w < 580 ? w - mw / 2 - 19 : small ? w * 0.5 : w - mw / 2 - 32,
    w < 580 ? mh / 2 + 72 : small ? h - mh / 2 - 13 : h - mh / 2 - 30,
  )
  c.fillStyle = '#081b28a3'
  c.fillRect(-mw / 2 - 7, -mh / 2 - 7, mw + 14, mh + 14)
  c.strokeStyle = '#ffffff75'
  c.lineWidth = 1
  c.strokeRect(-mw / 2, -mh / 2, mw, mh)
  c.strokeRect(-mw / 2, 0, mw, 0)
  c.beginPath()
  c.arc(0, 0, 9 * sc, 0, Math.PI * 2)
  c.stroke()
  for (let t of [-1, 1]) c.strokeRect(-20 * sc, (mh / 2) * t, 40 * sc, -16 * sc * t)
  for (let p of state.players)
    circle(
      p.x * sc * sign,
      p.z * sc * sign,
      (p === me ? 3.55 : 2.32) * (small ? 0.78 : 1),
      p === me ? main : p.t === me.t ? '#6ee6ff' : '#ff6365',
      true,
    )
  circle(b.x * sc * sign, b.z * sc * sign, small ? 2.1 : 3, 'white', true)
  c.restore()
  if (!small) {
    const x = 26,
      y = h - 80
    c.fillStyle = '#06111ee6'
    c.beginPath()
    c.roundRect(x, y, 181, 57, 10)
    c.fill()
    c.fillStyle = main
    c.font = 'italic 900 26px Barlow'
    c.textAlign = 'left'
    c.fillText(String(me.num), x + 11, y + 32)
    c.font = '700 13px Inter'
    c.fillStyle = 'white'
    c.fillText(me.name, x + 47, y + 20, 125)
    c.fillStyle = '#aac3d8'
    c.font = '600 10px Inter'
    c.fillText(owns() ? 'Top sende' : view.follow ? 'Top kamerası' : 'Serbest kamera', x + 47, y + 36)
    c.fillStyle = '#465466'
    c.fillRect(x + 12, y + 45, 157, 4)
    c.fillStyle = me.energy > 0.22 ? main : '#ff9c73'
    c.fillRect(x + 12, y + 45, 157 * me.energy, 4)
  } else $('[data-touch="shot"]').textContent = owns() ? 'Şut' : 'Kap'
  if (shotAt && owns()) {
    el('power').style.display = 'block'
    $('#power i').style.width = clamp(((now - shotAt) / 920) * 100, 9, 100) + '%'
  } else el('power').style.display = 'none'
}
function shootDown() {
  if (!owns()) {
    act = 'tackle'
    return
  }
  if (!shotAt) shotAt = performance.now()
}
function shootUp() {
  if (shotAt && !owns()) {
    shotAt = 0
    return
  }
  if (shotAt) {
    power = clamp((performance.now() - shotAt) / 910, 0.16, 1)
    act = 'shot'
    shotAt = 0
  }
}
function cameraReset() {
  view.yaw = me?.t ? Math.PI : 0
  view.follow = false
  view.pitch = 0
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && view?.tour) {
    exitTour()
    return
  }
  if (e.code === 'Escape' && playing && !popup.open) {
    e.preventDefault()
    pause()
    return
  }
  if (e.repeat || popup.open || !playing || paused) return
  keys.add(e.code)
  if (e.code === 'KeyE') act = 'pass'
  if (e.code === 'KeyC') act = 'cut'
  if (e.code === 'KeyR') act = 'lob'
  if (e.code === 'Space') {
    act = 'tackle'
    e.preventDefault()
  }
  if (e.code === 'KeyK') shootDown()
  if (e.code === 'KeyF') view.follow = !view.follow
  if (e.code === 'KeyQ') cameraReset()
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'KeyK') shootUp()
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) releaseInput()
})
window.addEventListener('blur', () => {
  resetKeys()
  releaseInput()
  if (playing && !room && !popup.open) pause()
})
window.addEventListener('contextmenu', (e) => {
  if (playing) e.preventDefault()
})
window.addEventListener('wheel', (e) => {
  if (playing && !popup.open) view.zoom = clamp(view.zoom + e.deltaY * 0.006, 4.4, 12)
})
const touchAction = (a, down) => {
  if (a === 'shot') down ? shootDown() : shootUp()
  if (a === 'sprint') touchRun = down
  if (down && ['pass', 'lob', 'cut'].includes(a)) act = a
  if (down && a === 'follow') view.follow = !view.follow
}
function releaseInput() {
  if (playing && room && !room.host && online?.socket?.readyState === 1) {
    send({ ...input(), kind: 'control' })
    lastInput = performance.now()
  }
}
function stick(e) {
  let rect = el('pad').getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2,
    n = Math.max(36, Math.hypot(x, y))
  joy = Math.hypot(x, y) < 6 ? [0, 0] : [x / n, y / n]
  $('#pad i').style.transform = 'translate(' + joy[0] * 35 + 'px,' + joy[1] * 35 + 'px)'
}
window.addEventListener('pointerdown', (e) => {
  if (popup.open) return
  if (e.target.dataset.touch) {
    e.target.setPointerCapture(e.pointerId)
    touchAction(e.target.dataset.touch, true)
    return
  }
  if (e.target.closest('button,input,select,label')) return
  if (playing && e.target.closest('#pad')) {
    el('pad').setPointerCapture(e.pointerId)
    stickId = e.pointerId
    stick(e)
    return
  }
  if (playing && e.button === 0 && e.pointerType === 'mouse') {
    shootDown()
    return
  }
  dragId = e.pointerId
  lastX = e.clientX
  lastY = e.clientY
})
window.addEventListener('pointermove', (e) => {
  if (stickId === e.pointerId) {
    stick(e)
    return
  }
  if (e.pointerId !== dragId) return
  const dx = e.clientX - lastX,
    dy = e.clientY - lastY
  if (view.tour) {
    view.az -= dx * 0.007
    view.tilt = clamp(view.tilt + dy * 0.005, -0.9, 1)
  } else if (playing) {
    view.follow = false
    view.yaw -= dx * 0.006
    view.pitch = clamp(view.pitch + dy * 0.018, -1.2, 4.1)
  } else view.heroAngle += dx * 0.011
  lastX = e.clientX
  lastY = e.clientY
})
function pointerEnd(e) {
  if (e.target?.dataset?.touch) touchAction(e.target.dataset.touch, false)
  if (e.pointerId === stickId) {
    stickId = null
    joy = [0, 0]
    releaseInput()
    $('#pad i').style.transform = ''
  }
  if (e.pointerId === dragId) dragId = null
  if (e.pointerType === 'mouse' && e.button === 0) shootUp()
}
window.addEventListener('pointerup', pointerEnd)
window.addEventListener('pointercancel', pointerEnd)

function exitTour() {
  view.tour = false
  el('tour').hidden = true
  menu.hidden = false
  soundLevel()
}
function closeDialog() {
  if (online && !room) {
    quit()
    return
  }
  if (state?.done && playing) return
  popup.close()
  if (paused) {
    paused = false
    lastStep = performance.now()
    soundLevel()
  }
}
popup.oncancel = (e) => {
  e.preventDefault()
  closeDialog()
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-do]')
  if (!b) return
  let [a, v] = b.dataset.do.split(':'),
    i = +v
  enableSound()
  if (a === 'close' || a === 'resume') return closeDialog()
  if (a === 'pause') return pause()
  if (a === 'sound') {
    settings.sound = !settings.sound
    if (settings.sound && !settings.volume) settings.volume = 0.65
    soundLevel()
    enableSound()
    persist()
    if (paused) pause()
    return
  }
  if (a === 'settings') return options()
  if (a === 'screen') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('Tam ekran bu tarayıcıda kullanılamıyor.')
    }
    return
  }
  if (a === 'help') return help()
  if (a === 'tour') {
    if (room) {
      toast('Stadyum turu için odadan çık.')
      return
    }
    view.tour = true
    view.az = 0.71
    view.tilt = 0
    el('tour').hidden = false
    menu.hidden = true
    if (settings.sound) crowd.volume = settings.volume * 0.6
    return
  }
  if (a === 'tourExit') return exitTour()
  if (a === 'tourCam') {
    view.mode = i
    view.tilt = 0
    document.querySelectorAll('.tour-switch button').forEach((o) => o.classList.toggle('active', o === b))
    return
  }
  if (a === 'quality') {
    settings.quality = i
    view.resize(i)
    persist()
    return paused ? pause() : options()
  }
  if (a === 'leave' || a === 'cancel') return quit()
  if (a === 'connect') {
    const code = el('code').value.trim().toUpperCase()
    if (!/^[0-9A-F]{8}$/.test(code)) {
      el('code').value = ''
      el('code').placeholder = '8 haneli kod gerekli'
      el('code').focus()
      return
    }
    profile = cleanProfile({ ...profile, name: el('guestName').value })
    persist()
    return connect(false, code, +$('[data-do^="joinSide"].active').dataset.do.split(':')[1])
  }
  if (a === 'joinSide') {
    popup.querySelectorAll('.choice button').forEach((o) => o.classList.toggle('active', o === b))
    return
  }
  if (a === 'copy') {
    let text = location.origin + location.pathname + '?oda=' + room.code
    try {
      await navigator.clipboard.writeText(text)
      if (popup.open) b.textContent = 'Kopyalandı'
      else toast('Davet bağlantısı kopyalandı.')
    } catch {
      window.prompt('Davet bağlantısı', text)
    }
    return
  }
  if (a === 'onlineStart' && room?.host && counts().every((n) => n > 0)) return startMatch()
  if (a === 'lobbyBack' && room?.host) return toLobby()
  if (a === 'lobby') {
    if (room.host) {
      room.members[0].t = i
      room.conf.side = i
      paint()
      view.show(profile, room.teams[i], room.teams)
      announce()
    } else send({ kind: 'hello', ...profile, t: i })
    return
  }
  if (room && ['home', 'teams', 'profile'].includes(a)) {
    toast('Önce odadan çık.')
    return
  }
  if (a === 'join') return joinDialog()
  if (a === 'create') return connect(true)
  if (a === 'start') return startMatch()
  if (a === 'bot' || a === 'friends') {
    mode = +(a === 'friends')
    return paint()
  }
  if (a === 'rules' && mode)
    return modal(
      'ODA AYARLARI',
      field(
        'Maç süresi',
        choice(
          'minutes',
          minutes.map((n) => n + ' dk'),
          minutes.indexOf(cfg.minutes),
        ),
      ) +
        '<p>Sahadaki oyuncu sayısını odadakiler belirler. Kaleciler iki tarafta da orta seviyede oynar.</p>' +
        action('close', 'TAMAM', 'check'),
    )
  if (a === 'rules')
    return modal(
      'MAÇ AYARLARI',
      field(
        'Kadro (kaleci dahil)',
        choice(
          'size',
          sizes.map((n) => n + ' × ' + n),
          sizes.indexOf(cfg.size),
        ),
      ) +
        field(
          'Maç süresi',
          choice(
            'minutes',
            minutes.map((n) => n + ' dk'),
            minutes.indexOf(cfg.minutes),
          ),
        ) +
        field('Rakip saha oyuncuları', choice('skill', diff, cfg.skill)) +
        '<p>Kaleciler her zorlukta orta seviyededir.</p>' +
        action('close', 'TAMAM', 'check'),
    )
  if (['size', 'minutes', 'skill'].includes(a)) {
    cfg[a] = a === 'size' ? sizes[i] : a === 'minutes' ? minutes[i] : i
    persist()
    paint()
    popup.querySelectorAll('[data-do^="' + a + ':"]').forEach((o) => o.classList.toggle('active', o === b))
    return
  }
  if (a === 'teams') editing = cfg.side
  if (['home', 'profile', 'teams'].includes(a)) return openTab(a)
  if (a === 'prev' || a === 'next') {
    let k = teams.findIndex((t) => t.name === clubs[i].name)
    do {
      k = (k + (a === 'prev' ? -1 : 1) + teams.length) % teams.length
    } while (teams[k].name === clubs[1 - i].name)
    clubs[i] = { ...teams[k] }
  } else if (a === 'side') cfg.side = i
  else if (a === 'edit') editing = i
  else if (a === 'crest') clubs[editing].logo = i
  else if (['skin', 'hair'].includes(a)) profile[a] = i
  paint()
  preview()
})
let typing
document.addEventListener('input', (e) => {
  const f = e.target
  if (f.id === 'volume') {
    settings.volume = f.value / 100
    settings.sound = settings.volume > 0
    soundLevel()
    enableSound()
    persist()
    return
  }
  if (['clubName', 'name', 'num'].includes(f.id)) {
    if (f.id === 'clubName') clubs[editing].name = f.value.trim() || 'Takım ' + (editing + 1)
    else profile = cleanProfile({ ...profile, [f.id]: f.value })
    persist()
    clearTimeout(typing)
    typing = setTimeout(() => {
      if (!playing && !room) preview()
    }, 150)
  }
})
document.addEventListener('change', (e) => {
  const f = e.target
  if (f.id === 'preset' && teams[f.value]) clubs[editing] = { ...teams[f.value] }
  else if (f.id === 'pattern') clubs[editing].style = +f.value
  else if (f.id === 'base' || f.id === 'trim') clubs[editing][f.id] = f.value
  else if (f.id === 'num') {
    f.value = profile.num
    return
  } else return
  paint()
  preview()
})

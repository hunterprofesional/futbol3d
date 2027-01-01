export const teams = [
  ['Atlas FK', '#121f39', '#defc3b', 0, 1],
  ['Volkan SK', '#db233d', '#fff4df', 1, 2],
  ['Kuzeyspor', '#c4eeff', '#1d4385', 2, 3],
  ['İzmir Ege', '#11866f', '#fff6cd', 3, 4],
  ['Gece 06', '#582ba0', '#fed258', 4, 0],
  ['Şimşek SK', '#fa782a', '#151c29', 5, 1],
  ['Beyaz Kale', '#f2efea', '#141b25', 6, 2],
  ['Mavi Yıldız', '#215eee', '#fafcff', 7, 3],
].map(([name, base, trim, logo, style]) => ({ name, base, trim, logo, style }))
export const patterns = ['Düz', 'Omuz şeridi', 'Çubuklu', 'Çapraz', 'Yarı yarıya']
export const skins = [0xffcfab, 0xe4a473, 0xbe7954, 0x8c4c30, 0x4c291e]
export const hairs = [0x171313, 0x472819, 0xa16a39, 0xe0be80]
export const upper = (s) => s.toLocaleUpperCase('tr-TR')
export const abbr = (t) =>
  upper(t.name)
    .replace(/[^A-ZİŞÜÇÖĞ0-9]/g, '')
    .slice(0, 3) || 'FK'
export const ink = (s) =>
  parseInt(s.slice(1, 3), 16) * 0.299 +
    parseInt(s.slice(3, 5), 16) * 0.587 +
    parseInt(s.slice(5), 16) * 0.114 >
  145
    ? '#101827'
    : '#ffffff'
const symbols = [
  'M16 68L42 23H58L84 68H69L50 34L31 68ZM40 64L50 46L60 64L50 59Z',
  'M16 27L45 49L50 64L55 49L84 27L73 56L50 78L27 56ZM40 29L50 23L60 29L50 45Z',
  'M16 36L41 44L50 19L59 44L84 36L63 56L72 77L50 64L28 77L37 56Z',
  'M18 54L45 22H65L39 51L76 34L57 61L77 57L46 77L29 70L45 52Z',
  'M20 32L38 44L50 23L62 44L80 32L70 61H30ZM30 65H70V71H30Z',
  'M56 17L25 56H46L37 85L77 38H56L70 17Z',
  'M25 27H34V34H44V27H56V34H66V27H75V46H69V70H56V55H44V70H31V46H25Z',
  'M51 22L58 41L79 42L63 55L69 76L51 64L33 76L39 55L23 42L44 41Z',
]
export function crest(t) {
  const i = t.logo,
    b = t.base,
    a = t.trim
  const shapes = [
    'M8 12Q50 1 92 12V49Q88 78 50 97Q12 78 8 49Z',
    'M50 3L94 21L87 70L50 97L13 70L6 21Z',
    'M50 4A46 46 0 1 1 49.99 4Z',
    'M4 10H96L87 62L50 97L13 62Z',
  ]
  const d = shapes[i % 4]
  return (
    '<svg class="crest" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="' +
    d +
    '" fill="' +
    b +
    '" stroke="#ffffff" stroke-opacity=".85" stroke-width="3"/><path d="' +
    d +
    '" transform="translate(4 4) scale(.92)" stroke="' +
    a +
    '" stroke-width="4" fill="none"/><path d="' +
    symbols[i] +
    '" fill="' +
    a +
    '"/><path d="M50 8L88 16L83 56L50 91Z" fill="#fff" opacity=".08"/></svg>'
  )
}
export function picture(t) {
  const im = new Image()
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(crest(t))
  return im
}
export function cleanProfile(v = {}) {
  return {
    name:
      String(v.name || 'Oyuncu')
        .trim()
        .slice(0, 12) || 'Oyuncu',
    num: Math.max(1, Math.min(99, Math.floor(v.num) || 10)),
    skin: skins[v.skin] ? +v.skin : 1,
    hair: hairs[v.hair] ? +v.hair : 0,
  }
}
export const escape = (s) => String(s).replace(/[<>"'&]/g, (c) => '&#' + c.charCodeAt(0) + ';')

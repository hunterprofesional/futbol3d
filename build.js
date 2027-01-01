import { build } from 'esbuild'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let html = fs.readFileSync('src/index.html', 'utf8')
const base64 = (path) => fs.readFileSync(path).toString('base64')
let fonts = ''
for (const ext of ['', '-ext']) {
  for (const [family, weight, style, path] of [
    ['Inter', '100 900', 'normal', '@fontsource-variable/inter/files/inter-latin' + ext + '-wght-normal'],
    ...['800-normal', '900-italic'].map((s) => [
      'Barlow',
      ...s.split('-'),
      '@fontsource/barlow-condensed/files/barlow-condensed-latin' + ext + '-' + s,
    ]),
  ]) {
    fonts +=
      '@font-face{font-family:' +
      family +
      ';font-weight:' +
      weight +
      ';font-style:' +
      style +
      ';src:url(data:font/woff2;base64,' +
      base64(require.resolve(path + '.woff2')) +
      ') format("woff2");' +
      (ext ? 'unicode-range:U+0100-024F,U+1E00-1EFF;' : '') +
      '}\n'
  }
}
const js = (
  await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    target: 'es2020',
    legalComments: 'inline',
  })
).outputFiles[0].text
const audio = fs.existsSync('src/crowd.mp3') ? 'data:audio/mpeg;base64,' + base64('src/crowd.mp3') : ''
const licenses = ['three', 'Barlow-Condensed', 'Inter']
  .map((n) => fs.readFileSync('licenses/' + n + '.txt', 'utf8'))
  .join('\n')
html = html.replace(
  '</body>',
  () =>
    '<template id="licenses">' +
    licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</template></body>',
)
fs.mkdirSync('public', { recursive: true })
fs.writeFileSync(
  'public/index.html',
  html
    .replace('/*css*/', () => fonts + fs.readFileSync('src/style.css', 'utf8'))
    .replace('/*js*/', () => js)
    .replace('#AUDIO#', audio),
)

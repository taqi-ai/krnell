// Composes the favicon, touch icon and share image from the official logo geometry.
// Run with: npm run art
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const source = await readFile(new URL('../src/components/brand/paths.ts', import.meta.url), 'utf8')
const logo = (name) => {
  const m = source.match(new RegExp(String.raw`${name}: \{\s*viewBox: '([^']+)',\s*d: '([^']+)'`))
  if (!m) throw new Error(`Logo ${name} not found`)
  return { viewBox: m[1], d: m[2] }
}
const place = (name, x, y, w, h, fill) => {
  const l = logo(name)
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${l.viewBox}" preserveAspectRatio="xMinYMid meet"><path d="${l.d}" fill="${fill}"/></svg>`
}
const file = (p) => new URL(`../public/${p}`, import.meta.url)

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M14 0H64V50L50 64H0V14Z" fill="#000"/>${place('krnellMark', 13, 13, 38, 38, '#fff')}</svg>`
await writeFile(file('favicon.svg'), icon + '\n')
await sharp(Buffer.from(icon), { density: 400 }).resize(180, 180).flatten({ background: '#000' }).png().toFile(fileURLToPath(file('apple-touch-icon.png')))

// Share image: the 45 degree lattice, one lockup, three lights.
const W = 1200
const H = 630
let lattice = ''
for (let k = -H; k <= W; k += 54) {
  const fade = Math.max(0, Math.min(1, (k + H) / (W + H)))
  lattice += `<path d="M${k} ${H}L${k + H} 0" stroke="#fff" stroke-opacity="${(0.03 + fade * 0.11).toFixed(3)}"/>`
}
const tools = [
  ['relay', '#ffffff'],
  ['atlas', '#ffffff'],
  ['inlet', '#ffffff'],
]
const plates = tools
  .map(([id, colour], i) => {
    const x = 80 + i * 352
    return `<path d="M${x + 26} 404H${x + 328}V524L${x + 302} 550H${x}V430Z" fill="#0c0c0c" stroke="#fff" stroke-opacity="0.16"/>
<rect x="${x + 26}" y="403" width="302" height="3" fill="${colour}"/>
${place(`${id}Mark`, x + 30, 448, 62, 58, colour)}
${place(`${id}Wordmark`, x + 118, 462, 170, 30, '#fff')}`
  })
  .join('')
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#000"/>${lattice}${place('krnellLockup', 80, 92, 880, 268, '#fff')}${plates}</svg>`
await sharp(Buffer.from(og)).png().toFile(fileURLToPath(file('og.png')))
console.log('Wrote favicon.svg, apple-touch-icon.png and og.png')

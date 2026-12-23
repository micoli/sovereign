import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { MAPLE } from '../../src/content/colors.ts'
import { PAWNS } from '../../src/content/pawns.ts'

const OUT = resolve(import.meta.dirname, '../../public')

// The whole square is painted, and the drawing stays in the centre that every icon mask keeps.
const drawing = () => {
  const at = ([r, y]: readonly [number, number], side: number, drop: number) => `${256 + side * r * 235} ${362 - y * 235 + drop}`
  const { profile } = PAWNS[0]
  const pawn = (drop: number) =>
    `M${[...profile.map((point) => at(point, 1, drop)), ...profile.map((point) => at(point, -1, drop)).reverse()].join('L')}Z`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#d4261b"/>
  <circle cx="256" cy="268" r="184" fill="#8f150d"/>
  <circle cx="256" cy="250" r="184" fill="#ffc414"/>
  <circle cx="256" cy="250" r="160" fill="#fdfdfb"/>
  <path d="${pawn(12)}" fill="#4a2a16"/>
  <path d="${pawn(0)}" fill="${MAPLE}"/>
</svg>
`
}

const svg = drawing()
writeFileSync(resolve(OUT, 'icon.svg'), svg)

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, size] of [
  ['icon-192', 192],
  ['icon-512', 512],
  ['apple-touch-icon', 180],
] as const) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg}`)
  await page.screenshot({ path: resolve(OUT, `${name}.png`) })
}
await browser.close()

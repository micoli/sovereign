import type { Point } from '../geometry.ts'
import { buildIslands } from './islands.ts'

const SECTORS = 6
const STEPS = 7
const MIDDLE: Point = [5, 5.95]

// One sixth of a ring, clockwise from the top; the channels keep about the same width from the sea to the lagoon.
const sector = (index: number): Point[] => {
  const turn = (2 * Math.PI) / SECTORS
  const arc = (width: number, height: number, gap: number, swell: number) =>
    Array.from({ length: STEPS }, (_, step): Point => {
      const angle = (index - 0.5) * turn + gap + (step / (STEPS - 1)) * (turn - 2 * gap)
      const reach = 1 + swell * Math.sin(angle * 5 + index)
      return [MIDDLE[0] + width * reach * Math.sin(angle), MIDDLE[1] - height * reach * Math.cos(angle)]
    })
  return [...arc(4.75, 5.6, 0.05, 0.035), ...arc(1.75, 2.2, 0.14, 0.05).reverse()]
}

export const crown = buildIslands({
  id: 'crown',
  bounds: { minX: 0, maxX: 10.05, minZ: 0.05, maxZ: 13.75 },
  decor: [
    { model: 'lighthouse', at: [5, 7.5], heading: 0, size: 0.75 },
    { model: 'boat', at: [-1.6, 4], heading: -0.4, size: 1.1 },
    { model: 'boat', at: [12.2, 10.2], heading: 0.7, size: 1.2 },
    { model: 'buoy', at: [11.6, 4.6], heading: 0, size: 1 },
    { model: 'buoy', at: [-1.4, 9.4], heading: 0, size: 0.9 },
  ],
  islands: [
    { name: 'Haut-Givre', bonus: 3, names: ['Frimas', 'Sérac', 'Blizac', 'Norlune', 'Cairn'], coast: sector(0), label: [5, 5.7] },
    { name: 'Levant', bonus: 3, names: ['Aubépin', 'Orée', 'Matinel', 'Rosace', 'Vigie'], coast: sector(1), label: [9, 0.6] },
    { name: 'Cinabre', bonus: 3, names: ['Garance', 'Braise', 'Sarment', 'Rubace', 'Fournaise'], coast: sector(2), label: [9, 13.4] },
    { name: 'Basalte', bonus: 3, names: ['Obside', 'Scorie', 'Caldéra', 'Pavoise', 'Ombrière'], coast: sector(3), label: [5, 8.6] },
    { name: 'Ponant', bonus: 3, names: ['Vesprée', 'Jusant', 'Brunante', 'Couchant', 'Estran'], coast: sector(4), label: [1, 13.4] },
    { name: 'Turquin', bonus: 3, names: ['Cobalte', 'Saphire', 'Bleuet', 'Lapis', 'Azurin'], coast: sector(5), label: [1, 0.6] },
  ],
  links: [
    [0, 1, 2],
    [1, 2, 2],
    [2, 3, 2],
    [3, 4, 2],
    [4, 5, 2],
    [5, 0, 2],
    [0, 2],
    [2, 4],
    [4, 0],
  ],
})

export const ENAMEL = ['#d4261b', '#1c4fb0', '#f3f2ec', '#0b6e4c', '#262024', '#f08bb1'] as const
export const MAPLE = '#e2a95f'
export const WALNUT = '#5b2f1a'
export const INK = '#262024'
export const SEA = '#ffc414'

const LIGHT = [2, 5]

// What is printed and what is turned in wood on a plate of this colour.
export const inkOn = (color: number) => (LIGHT.includes(color) ? INK : '#ffffff')
export const woodOn = (color: number) => (LIGHT.includes(color) ? WALNUT : MAPLE)
export const isLight = (color: number) => LIGHT.includes(color)

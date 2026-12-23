import { type DecreeSymbol, SYMBOLS, TRADE_VALUES } from '../content/ruleset.ts'

export const tradeValue = (symbols: readonly DecreeSymbol[]): number | null => {
  if (symbols.length !== 3 || !symbols.every((symbol) => SYMBOLS.includes(symbol))) return null
  const kinds = new Set(symbols).size
  if (kinds === 1) return TRADE_VALUES[symbols[0]] ?? null
  return kinds === 3 ? TRADE_VALUES.mixed : null
}

const count = (hand: readonly DecreeSymbol[], symbol: DecreeSymbol) => hand.filter((held) => held === symbol).length

export const holds = (hand: readonly DecreeSymbol[], symbols: readonly DecreeSymbol[]) =>
  symbols.every((symbol) => SYMBOLS.includes(symbol) && count(symbols, symbol) <= count(hand, symbol))

export const withoutDecrees = (hand: readonly DecreeSymbol[], symbols: readonly DecreeSymbol[]) => {
  const left = [...hand]
  symbols.forEach((symbol) => {
    left.splice(left.indexOf(symbol), 1)
  })
  return left
}

export const bestTrade = (hand: readonly DecreeSymbol[]): DecreeSymbol[] | null => {
  const sets: DecreeSymbol[][] = [[...SYMBOLS], ...SYMBOLS.map((symbol) => [symbol, symbol, symbol])]
  const available = sets.filter((set) => holds(hand, set))
  if (available.length === 0) return null
  return available.reduce((best, set) => (tradeValue(set)! > tradeValue(best)! ? set : best))
}

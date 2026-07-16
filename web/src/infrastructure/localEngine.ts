import { nextRandom } from '../game/random'
import { ValidationResult, type GameEngine, type Puzzle, type ReversePuzzle } from '../game/types'

type Fraction = { n: number; d: number; expression: string }

const curatedPuzzles: readonly (readonly [number, number, number, number])[] = [
  [1, 3, 4, 6], [1, 5, 5, 5], [2, 2, 6, 6], [2, 3, 4, 12], [2, 5, 7, 10],
  [3, 3, 7, 7], [3, 4, 6, 8], [4, 4, 7, 7], [4, 6, 8, 12], [5, 5, 5, 9],
  [5, 6, 7, 8], [6, 6, 6, 6], [6, 8, 9, 11], [7, 8, 8, 10], [8, 8, 10, 12],
]

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a || 1
}

function fraction(n: number, d: number, expression: string): Fraction {
  const sign = d < 0 ? -1 : 1
  const divisor = gcd(n, d)
  return { n: (sign * n) / divisor, d: Math.abs(d) / divisor, expression }
}

function solve(items: Fraction[]): string | null {
  if (items.length === 1) return items[0].n === 24 * items[0].d ? items[0].expression : null
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i]
      const b = items[j]
      const rest = items.filter((_, index) => index !== i && index !== j)
      const candidates = [
        fraction(a.n * b.d + b.n * a.d, a.d * b.d, `(${a.expression}+${b.expression})`),
        fraction(a.n * b.n, a.d * b.d, `(${a.expression}*${b.expression})`),
        fraction(a.n * b.d - b.n * a.d, a.d * b.d, `(${a.expression}-${b.expression})`),
        fraction(b.n * a.d - a.n * b.d, a.d * b.d, `(${b.expression}-${a.expression})`),
      ]
      if (b.n !== 0) candidates.push(fraction(a.n * b.d, a.d * b.n, `(${a.expression}/${b.expression})`))
      if (a.n !== 0) candidates.push(fraction(b.n * a.d, b.d * a.n, `(${b.expression}/${a.expression})`))
      for (const candidate of candidates) {
        const result = solve([...rest, candidate])
        if (result) return result
      }
    }
  }
  return null
}

function solveEvery(items: Fraction[], output = new Set<string>()): Set<string> {
  if (items.length === 1) {
    if (items[0].n === 24 * items[0].d) output.add(items[0].expression)
    return output
  }
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i]
      const b = items[j]
      const rest = items.filter((_, index) => index !== i && index !== j)
      const candidates = [
        fraction(a.n * b.d + b.n * a.d, a.d * b.d, `(${a.expression}+${b.expression})`),
        fraction(a.n * b.n, a.d * b.d, `(${a.expression}*${b.expression})`),
        fraction(a.n * b.d - b.n * a.d, a.d * b.d, `(${a.expression}-${b.expression})`),
        fraction(b.n * a.d - a.n * b.d, a.d * b.d, `(${b.expression}-${a.expression})`),
      ]
      if (b.n !== 0) candidates.push(fraction(a.n * b.d, a.d * b.n, `(${a.expression}/${b.expression})`))
      if (a.n !== 0) candidates.push(fraction(b.n * a.d, b.d * a.n, `(${b.expression}/${a.expression})`))
      for (const candidate of candidates) solveEvery([...rest, candidate], output)
    }
  }
  return output
}

function usedNumbers(expression: string): number[] {
  return expression.match(/\d+/g)?.map(Number) ?? []
}

function sameCards(left: readonly number[], right: readonly number[]): boolean {
  return [...left].sort((a, b) => a - b).join(',') === [...right].sort((a, b) => a - b).join(',')
}

function parseValue(expression: string): number | null {
  let cursor = 0
  const spaces = () => { while (/\s/.test(expression[cursor] ?? '')) cursor += 1 }
  const parseExpression = (): number | null => {
    let left = parseTerm()
    while (left !== null) {
      spaces()
      const operator = expression[cursor]
      if (operator !== '+' && operator !== '-') return left
      cursor += 1
      const right = parseTerm()
      if (right === null) return null
      left = operator === '+' ? left + right : left - right
    }
    return null
  }
  const parseTerm = (): number | null => {
    let left = parseFactor()
    while (left !== null) {
      spaces()
      const operator = expression[cursor]
      if (operator !== '*' && operator !== '/') return left
      cursor += 1
      const right = parseFactor()
      if (right === null || (operator === '/' && right === 0)) return null
      left = operator === '*' ? left * right : left / right
    }
    return null
  }
  const parseFactor = (): number | null => {
    spaces()
    if (expression[cursor] === '(') {
      cursor += 1
      const value = parseExpression()
      spaces()
      if (expression[cursor] !== ')') return null
      cursor += 1
      return value
    }
    const match = expression.slice(cursor).match(/^\d+/)
    if (!match) return null
    cursor += match[0].length
    return Number(match[0])
  }
  const value = parseExpression()
  spaces()
  return value !== null && cursor === expression.length ? value : null
}

function hasSolution(cards: readonly number[]): boolean {
  return Boolean(solve(cards.map((value) => ({ n: value, d: 1, expression: String(value) }))))
}

export class LocalEngine implements GameEngine {
  readonly implementation = 'typescript' as const

  puzzle(seed: number): Puzzle {
    const state = { value: seed >>> 0 || 1 }
    const id = nextRandom(state) % curatedPuzzles.length
    const cards = [...curatedPuzzles[id]] as [number, number, number, number]
    for (let index = cards.length - 1; index > 0; index -= 1) {
      const swap = nextRandom(state) % (index + 1)
      ;[cards[index], cards[swap]] = [cards[swap], cards[index]]
    }
    return { cards, id }
  }

  solution(cards: readonly number[]): string {
    return solve(cards.map((value) => ({ n: value, d: 1, expression: String(value) }))) ?? ''
  }

  allSolutions(cards: readonly number[]): string[] {
    return [...solveEvery(cards.map((value) => ({ n: value, d: 1, expression: String(value) })))].sort()
  }

  validate(cards: readonly number[], expression: string): ValidationResult {
    if (!sameCards(cards, usedNumbers(expression))) return ValidationResult.WrongCards
    const value = parseValue(expression)
    if (value === null) return expression.includes('/0') ? ValidationResult.DivisionByZero : ValidationResult.InvalidExpression
    return Math.abs(value - 24) < Number.EPSILON ? ValidationResult.Valid : ValidationResult.WrongValue
  }

  reverse(seed: number): ReversePuzzle {
    const source = this.puzzle(seed)
    const hiddenIndex = seed % 4
    const cards = source.cards.filter((_, index) => index !== hiddenIndex) as unknown as [number, number, number]
    let answerMask = 0
    for (let candidate = 1; candidate <= 13; candidate += 1) {
      if (hasSolution([...cards, candidate])) answerMask |= 1 << (candidate - 1)
    }
    return { cards, answerMask }
  }
}

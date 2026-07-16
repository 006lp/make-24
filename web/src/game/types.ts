export type GameMode = 'classic' | 'daily' | 'reverse' | 'survival' | 'solver'

export interface Puzzle {
  cards: readonly [number, number, number, number]
  id: number
}

export interface ReversePuzzle {
  cards: readonly [number, number, number]
  answerMask: number
}

export enum ValidationResult {
  Valid = 1,
  InvalidExpression = 0,
  WrongValue = -1,
  WrongCards = -2,
  DivisionByZero = -3,
}

export interface GameEngine {
  readonly implementation: 'wasm' | 'typescript'
  puzzle(seed: number): Puzzle
  solution(cards: readonly number[]): string
  allSolutions(cards: readonly number[]): string[]
  validate(cards: readonly number[], expression: string): ValidationResult
  reverse(seed: number): ReversePuzzle
}

export interface InputToken {
  text: string
  cardIndex?: number
}

export interface SessionState {
  mode: GameMode
  puzzle: Puzzle | ReversePuzzle
  inputTokens: InputToken[]
  expression: string
  message: string
  score: number
  streak: number
  remainingMs: number
  elapsedMs: number
  deadline: number | null
  startedAt: number | null
  started: boolean
  finished: boolean
  roundLocked: boolean
  hintUsed: boolean
  dailyCompleted: boolean
  solverCards: [number, number, number, number]
  solutions: string[]
  solutionsTruncated: boolean
}

import type { GameEngine, Puzzle, ReversePuzzle } from '../game/types'
import { ValidationResult } from '../game/types'
import { LocalEngine } from './localEngine'

interface EmscriptenModule {
  ccall(name: string, returnType: string, argumentTypes: string[], arguments_: unknown[]): number | string
}

type ModuleFactory = (options?: Record<string, unknown>) => Promise<EmscriptenModule>

class WasmEngine implements GameEngine {
  readonly implementation = 'wasm' as const
  constructor(private readonly module: EmscriptenModule) {}

  puzzle(seed: number): Puzzle {
    this.module.ccall('game24_wasm_generate', 'number', ['number'], [seed])
    const cards = [0, 1, 2, 3].map((position) =>
      Number(this.module.ccall('game24_wasm_card', 'number', ['number'], [position])),
    ) as [number, number, number, number]
    const id = Number(this.module.ccall('game24_wasm_puzzle_index', 'number', [], []))
    return { cards, id }
  }

  solution(cards: readonly number[]): string {
    return String(this.module.ccall('game24_wasm_solution', 'string', ['number', 'number', 'number', 'number'], [...cards]))
  }

  validate(cards: readonly number[], expression: string): ValidationResult {
    return Number(this.module.ccall(
      'game24_wasm_validate', 'number', ['number', 'number', 'number', 'number', 'string'], [...cards, expression],
    )) as ValidationResult
  }

  reverse(seed: number): ReversePuzzle {
    const puzzle = this.puzzle(seed)
    const hiddenIndex = seed % 4
    const cards = puzzle.cards.filter((_, index) => index !== hiddenIndex) as unknown as [number, number, number]
    const answerMask = Number(this.module.ccall(
      'game24_wasm_reverse_mask', 'number', ['number', 'number', 'number'], cards,
    ))
    return { cards, answerMask }
  }
}

export async function createEngine(): Promise<GameEngine> {
  try {
    const moduleUrl = `${import.meta.env.BASE_URL}wasm/game24.js`
    const imported = await import(/* @vite-ignore */ moduleUrl) as { default: ModuleFactory }
    return new WasmEngine(await imported.default())
  } catch (error) {
    console.info('WASM unavailable; using the TypeScript development engine.', error)
    return new LocalEngine()
  }
}

import { mixSeed, seedFromDate } from './random'
import { ValidationResult, type GameEngine, type GameMode, type SessionState } from './types'

const SURVIVAL_START_MS = 60_000

export class GameSession {
  private seed = mixSeed(Date.now())
  private state: SessionState

  constructor(private readonly engine: GameEngine, mode: GameMode = 'classic') {
    this.state = this.createState(mode)
  }

  snapshot(): Readonly<SessionState> {
    if (this.state.mode === 'survival' && this.state.deadline !== null && !this.state.finished) {
      this.state.remainingMs = Math.max(0, this.state.deadline - performance.now())
      if (this.state.remainingMs === 0) {
        this.state.finished = true
        this.state.message = `时间到！最终得分 ${this.state.score}`
      }
    }
    return this.state
  }

  switchMode(mode: GameMode): void {
    this.state = this.createState(mode)
  }

  append(token: string): void {
    if (!this.state.finished && this.state.mode !== 'reverse') this.state.expression += token
  }

  backspace(): void {
    this.state.expression = this.state.expression.slice(0, -1)
  }

  clear(): void {
    this.state.expression = ''
  }

  submit(): void {
    if (this.state.finished) return
    if (this.state.mode === 'reverse') {
      const answer = Number(this.state.expression)
      const mask = 'answerMask' in this.state.puzzle ? this.state.puzzle.answerMask : 0
      this.handleResult(Number.isInteger(answer) && answer >= 1 && answer <= 13 && Boolean(mask & (1 << (answer - 1))))
      return
    }
    const cards = 'id' in this.state.puzzle ? this.state.puzzle.cards : []
    const result = this.engine.validate(cards, this.state.expression)
    if (result === ValidationResult.Valid) this.handleResult(true)
    else {
      const messages: Record<number, string> = {
        [ValidationResult.InvalidExpression]: '表达式格式不正确',
        [ValidationResult.WrongValue]: '结果还不是 24',
        [ValidationResult.WrongCards]: '必须恰好使用每张牌一次',
        [ValidationResult.DivisionByZero]: '不能除以零',
      }
      this.state.message = messages[result] ?? '答案不正确'
      this.penalize()
    }
  }

  hint(): void {
    const puzzle = this.state.puzzle
    if ('id' in puzzle) {
      this.state.message = `提示：${this.engine.solution(puzzle.cards)} = 24`
      if (this.state.mode === 'survival') this.adjustDeadline(-8_000)
    } else {
      const answers = Array.from({ length: 13 }, (_, index) => index + 1)
        .filter((value) => puzzle.answerMask & (1 << (value - 1)))
      this.state.message = `可行数字：${answers.join('、')}`
    }
  }

  next(): void {
    this.seed = mixSeed(this.seed + 1)
    this.state.puzzle = this.createPuzzle(this.state.mode)
    this.state.expression = ''
    this.state.message = '新题目已准备好'
  }

  private createState(mode: GameMode): SessionState {
    const survival = mode === 'survival'
    const now = performance.now()
    return {
      mode,
      puzzle: this.createPuzzle(mode),
      expression: '',
      message: mode === 'daily' ? '今日题目在所有设备上保持一致' : '使用每个数字一次，结果等于 24',
      score: 0,
      streak: 0,
      remainingMs: survival ? SURVIVAL_START_MS : 0,
      deadline: survival ? now + SURVIVAL_START_MS : null,
      finished: false,
    }
  }

  private createPuzzle(mode: GameMode) {
    const seed = mode === 'daily' ? seedFromDate(new Date()) : this.seed
    return mode === 'reverse' ? this.engine.reverse(seed) : this.engine.puzzle(seed)
  }

  private handleResult(correct: boolean): void {
    if (!correct) {
      this.state.message = '这个数字不能补成 24 点'
      this.penalize()
      return
    }
    this.state.score += this.state.mode === 'survival' ? 100 + this.state.streak * 10 : 1
    this.state.streak += 1
    this.state.message = this.state.mode === 'reverse' ? '正确，这个数字可以补成 24！' : '正确！漂亮的解法'
    if (this.state.mode === 'survival') this.adjustDeadline(this.state.streak % 5 === 0 ? 8_000 : 5_000)
    if (this.state.mode === 'daily') this.state.finished = true
    else window.setTimeout(() => this.next(), 650)
  }

  private penalize(): void {
    this.state.streak = 0
    if (this.state.mode === 'survival') this.adjustDeadline(-5_000)
  }

  private adjustDeadline(delta: number): void {
    if (this.state.deadline === null) return
    const now = performance.now()
    this.state.deadline = Math.min(now + 90_000, this.state.deadline + delta)
  }
}

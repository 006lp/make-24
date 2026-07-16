import { mixSeed, seedFromDate } from './random'
import { ValidationResult, type GameEngine, type GameMode, type SessionState } from './types'

const SURVIVAL_START_MS = 60_000
const DAILY_STORAGE_PREFIX = 'make24.daily.'
const MODE_SALTS: Record<GameMode, number> = {
  classic: 0x13579bdf,
  daily: 0,
  reverse: 0x2468ace0,
  survival: 0x6a09e667,
  solver: 0x510e527f,
}

export class GameSession {
  private readonly seeds: Record<GameMode, number>
  private state: SessionState

  constructor(private readonly engine: GameEngine, mode: GameMode = 'classic') {
    const now = Date.now()
    this.seeds = {
      classic: mixSeed(now + MODE_SALTS.classic),
      daily: seedFromDate(new Date()),
      reverse: mixSeed(now + MODE_SALTS.reverse),
      survival: mixSeed(now + MODE_SALTS.survival),
      solver: mixSeed(now + MODE_SALTS.solver),
    }
    this.state = this.createState(mode)
  }

  snapshot(): Readonly<SessionState> {
    if (this.state.started && this.state.mode === 'daily' && this.state.startedAt !== null && !this.state.finished) {
      this.state.elapsedMs = performance.now() - this.state.startedAt
    }
    if (this.state.started && this.state.mode === 'survival' && this.state.deadline !== null && !this.state.finished) {
      this.state.remainingMs = Math.max(0, this.state.deadline - performance.now())
      if (this.state.remainingMs === 0) {
        this.finishSurvival()
      }
    }
    return this.state
  }

  switchMode(mode: GameMode): void {
    this.state = this.createState(mode)
  }

  start(): void {
    const mode = this.state.mode
    this.state = this.createState(mode)
    if (this.state.dailyCompleted) return
    this.state.started = true
    this.state.startedAt = performance.now()
    if (mode === 'solver') {
      this.state.message = '选择四个数字，然后生成所有本质不同的解法'
      return
    }
    this.state.puzzle = this.createPuzzle(mode, true)
    this.state.message = mode === 'reverse' ? '选择一个能让这组数字得到 24 的数字' : '点击数字牌和运算符组成表达式'
    if (mode === 'survival') this.state.deadline = performance.now() + SURVIVAL_START_MS
  }

  appendCard(cardIndex: number): void {
    if (!this.canInput() || this.state.mode === 'reverse' || !('id' in this.state.puzzle)) return
    if (cardIndex < 0 || cardIndex >= this.state.puzzle.cards.length) return
    if (this.state.inputTokens.some((token) => token.cardIndex === cardIndex)) return
    this.state.inputTokens.push({ text: String(this.state.puzzle.cards[cardIndex]), cardIndex })
    this.syncExpression()
  }

  appendOperator(operator: string): void {
    if (!this.canInput() || this.state.mode === 'reverse' || !['+', '-', '*', '/', '(', ')'].includes(operator)) return
    this.state.inputTokens.push({ text: operator })
    this.syncExpression()
  }

  selectReverse(value: number): void {
    if (!this.canInput() || this.state.mode !== 'reverse' || value < 1 || value > 13) return
    this.state.inputTokens = [{ text: String(value) }]
    this.syncExpression()
  }

  setSolverCard(index: number, value: number): void {
    if (this.state.mode !== 'solver' || !this.state.started) return
    if (index < 0 || index >= 4 || value < 1 || value > 13) return
    this.state.solverCards[index] = value
    this.state.solutions = []
    this.state.solutionsTruncated = false
    this.state.message = '数字已更新，点击“生成所有解”开始计算'
  }

  solveAll(): void {
    if (this.state.mode !== 'solver' || !this.state.started) return
    this.state.solutions = this.engine.allSolutions(this.state.solverCards)
    this.state.solutionsTruncated = false
    this.state.message = this.state.solutions.length > 0
      ? `找到 ${this.state.solutions.length} 个本质不同的解法`
      : '这四个数字无法得到 24'
  }

  backspace(): void {
    if (!this.canInput()) return
    this.state.inputTokens.pop()
    this.syncExpression()
  }

  submit(): void {
    if (!this.canInput() || this.state.expression.length === 0) return
    if (this.state.mode === 'reverse') {
      const answer = Number(this.state.expression)
      const mask = 'answerMask' in this.state.puzzle ? this.state.puzzle.answerMask : 0
      this.handleResult(Number.isInteger(answer) && Boolean(mask & (1 << (answer - 1))))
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
    if (!this.canInput() || this.state.mode === 'daily') return
    if (this.state.mode === 'survival' && this.state.hintUsed) return
    const puzzle = this.state.puzzle
    if ('id' in puzzle) {
      this.state.message = `提示：${this.engine.solution(puzzle.cards)} = 24`
    } else {
      const answers = Array.from({ length: 13 }, (_, index) => index + 1)
        .filter((value) => puzzle.answerMask & (1 << (value - 1)))
      this.state.message = `可行数字：${answers.join('、')}`
    }
    this.state.streak = 0
    this.state.hintUsed = true
    if (this.state.mode === 'survival') this.adjustDeadline(-8_000)
  }

  next(): void {
    if (!this.state.started || this.state.mode === 'daily') return
    this.state.puzzle = this.createPuzzle(this.state.mode, true)
    this.resetInput()
    this.state.roundLocked = false
    this.state.hintUsed = false
    this.state.message = '新题目已准备好'
  }

  private createState(mode: GameMode): SessionState {
    const dailyRecord = mode === 'daily' ? this.readDailyRecord() : null
    return {
      mode,
      puzzle: this.createPuzzle(mode, false),
      inputTokens: [],
      expression: '',
      message: dailyRecord ? `今日挑战已完成，用时 ${(dailyRecord.elapsedMs / 1000).toFixed(1)} 秒` : mode === 'daily' ? '每日挑战每天固定，点击开始后查看题目' : '点击开始进入本模式',
      score: dailyRecord ? 1 : 0,
      streak: 0,
      remainingMs: mode === 'survival' ? SURVIVAL_START_MS : 0,
      elapsedMs: dailyRecord?.elapsedMs ?? 0,
      deadline: null,
      startedAt: null,
      started: false,
      finished: Boolean(dailyRecord),
      roundLocked: false,
      hintUsed: false,
      dailyCompleted: Boolean(dailyRecord),
      solverCards: [1, 3, 4, 6],
      solutions: [],
      solutionsTruncated: false,
    }
  }

  private createPuzzle(mode: GameMode, advance: boolean) {
    if (mode === 'daily') return this.engine.puzzle(this.seeds.daily)
    if (advance) this.seeds[mode] = mixSeed(this.seeds[mode] + 1)
    const seed = this.seeds[mode]
    return mode === 'reverse' ? this.engine.reverse(seed) : this.engine.puzzle(seed)
  }

  private canInput(): boolean {
    return this.state.started && !this.state.finished && !this.state.roundLocked
  }

  private syncExpression(): void {
    this.state.expression = this.state.inputTokens.map((token) => token.text).join('')
  }

  private resetInput(): void {
    this.state.inputTokens = []
    this.state.expression = ''
  }

  private handleResult(correct: boolean): void {
    if (!correct) {
      this.state.message = '这个数字不能补成 24 点'
      this.penalize()
      return
    }
    this.state.roundLocked = true
    this.state.score += this.state.mode === 'survival' ? 100 + this.state.streak * 10 : 1
    this.state.streak += 1
    if (this.state.mode === 'survival') {
      const requestedBonus = this.state.streak % 5 === 0 ? 8_000 : 5_000
      const appliedBonus = this.adjustDeadline(requestedBonus)
      this.state.message = appliedBonus < requestedBonus
        ? `正确！时间 +${(appliedBonus / 1000).toFixed(1)} 秒，已达到 90 秒上限`
        : `正确！时间 +${(appliedBonus / 1000).toFixed(1)} 秒`
    } else {
      this.state.message = this.state.mode === 'reverse' ? '正确，这个数字可以补成 24！' : '正确！漂亮的解法'
    }
    if (this.state.mode === 'daily') {
      if (this.state.startedAt !== null) this.state.elapsedMs = performance.now() - this.state.startedAt
      this.state.finished = true
      this.state.dailyCompleted = true
      this.writeDailyRecord(this.state.elapsedMs)
    }
    else {
      const completedMode = this.state.mode
      window.setTimeout(() => {
        if (this.state.started && !this.state.finished && this.state.mode === completedMode) this.next()
      }, 650)
    }
  }

  private penalize(): void {
    this.state.streak = 0
    if (this.state.mode === 'survival') this.adjustDeadline(-5_000)
  }

  private adjustDeadline(delta: number): number {
    if (this.state.deadline === null) return 0
    const now = performance.now()
    const currentRemaining = Math.max(0, this.state.deadline - now)
    const nextRemaining = Math.min(90_000, Math.max(0, currentRemaining + delta))
    this.state.deadline = now + nextRemaining
    this.state.remainingMs = nextRemaining
    if (nextRemaining === 0 && this.state.mode === 'survival') this.finishSurvival()
    return nextRemaining - currentRemaining
  }

  private finishSurvival(): void {
    this.state.remainingMs = 0
    this.state.deadline = null
    this.state.finished = true
    this.state.roundLocked = true
    this.state.message = `时间到！最终得分 ${this.state.score}`
  }

  private dailyStorageKey(): string {
    const date = new Date()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${DAILY_STORAGE_PREFIX}${date.getFullYear()}-${month}-${day}`
  }

  private readDailyRecord(): { elapsedMs: number } | null {
    try {
      const value = window.localStorage.getItem(this.dailyStorageKey())
      if (!value) return null
      const record = JSON.parse(value) as { elapsedMs?: unknown }
      return typeof record.elapsedMs === 'number' && record.elapsedMs >= 0 ? { elapsedMs: record.elapsedMs } : null
    } catch {
      return null
    }
  }

  private writeDailyRecord(elapsedMs: number): void {
    try {
      window.localStorage.setItem(this.dailyStorageKey(), JSON.stringify({ elapsedMs, completedAt: new Date().toISOString() }))
    } catch {
      // Storage can be unavailable in privacy mode; the in-memory lock still applies.
    }
  }
}

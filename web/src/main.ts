import './styles/main.css'
import { renderApp } from './app/render'
import { GameSession } from './game/session'
import type { GameMode } from './game/types'
import { createEngine } from './infrastructure/wasmEngine'

const root = document.querySelector<HTMLDivElement>('#app')
if (!root) throw new Error('Missing #app root element')

const engine = await createEngine()
const session = new GameSession(engine)
let lastViewSignature = ''

function viewSignature(state: ReturnType<GameSession['snapshot']>): string {
  return JSON.stringify({
    mode: state.mode,
    puzzle: state.puzzle,
    inputTokens: state.inputTokens,
    expression: state.expression,
    message: state.message,
    score: state.score,
    streak: state.streak,
    started: state.started,
    finished: state.finished,
    roundLocked: state.roundLocked,
    hintUsed: state.hintUsed,
    dailyCompleted: state.dailyCompleted,
    solverCards: state.solverCards,
    solutions: state.solutions,
  })
}

function updateClocks(state: ReturnType<GameSession['snapshot']>): void {
  const survivalClock = root!.querySelector<HTMLElement>('[data-clock="survival"]')
  if (survivalClock) {
    const seconds = Math.ceil(state.remainingMs / 1000)
    survivalClock.textContent = `${seconds}s`
    root!.querySelector<HTMLElement>('[data-timer]')?.classList.toggle('urgent', seconds <= 10)
  }
  const dailyClock = root!.querySelector<HTMLElement>('[data-clock="daily"]')
  if (dailyClock) dailyClock.textContent = `${(state.elapsedMs / 1000).toFixed(1)}s`
}

function render(force = false): void {
  const state = session.snapshot()
  const signature = viewSignature(state)
  if (force || signature !== lastViewSignature) {
    root!.innerHTML = renderApp(state, engine.implementation)
    lastViewSignature = signature
  }
  updateClocks(state)
}

root.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>('button')
  if (!target) return
  const mode = target.dataset.mode as GameMode | undefined
  const cardIndex = target.dataset.cardIndex
  const operator = target.dataset.operator
  const candidate = target.dataset.candidate
  const action = target.dataset.action
  if (mode) session.switchMode(mode)
  if (cardIndex !== undefined) session.appendCard(Number(cardIndex))
  if (operator) session.appendOperator(operator)
  if (candidate) session.selectReverse(Number(candidate))
  if (action === 'start') session.start()
  if (action === 'backspace') session.backspace()
  if (action === 'hint') session.hint()
  if (action === 'next') session.next()
  if (action === 'submit') session.submit()
  if (action === 'solve-all') session.solveAll()
  render()
})

root.addEventListener('change', (event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement)) return
  const index = target.dataset.solverIndex
  if (index === undefined) return
  session.setSolverCard(Number(index), Number(target.value))
  render()
})

root.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    session.submit()
    render()
  }
})

window.setInterval(() => render(), 100)
render(true)

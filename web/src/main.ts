import './styles/main.css'
import { renderApp } from './app/render'
import { GameSession } from './game/session'
import type { GameMode } from './game/types'
import { createEngine } from './infrastructure/wasmEngine'

const root = document.querySelector<HTMLDivElement>('#app')
if (!root) throw new Error('Missing #app root element')

const engine = await createEngine()
const session = new GameSession(engine)

function render(): void {
  root!.innerHTML = renderApp(session.snapshot(), engine.implementation)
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
  render()
})

root.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    session.submit()
    render()
  }
})

window.setInterval(render, 250)
render()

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
  const active = document.activeElement
  const selection = active instanceof HTMLInputElement ? active.selectionStart : null
  root!.innerHTML = renderApp(session.snapshot(), engine.implementation)
  const input = root!.querySelector<HTMLInputElement>('#expression')
  if (active instanceof HTMLInputElement && input) {
    input.focus()
    input.setSelectionRange(selection, selection)
  }
}

root.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>('button')
  if (!target) return
  const mode = target.dataset.mode as GameMode | undefined
  const token = target.dataset.token
  const action = target.dataset.action
  if (mode) session.switchMode(mode)
  if (token) session.append(token)
  if (action === 'backspace') session.backspace()
  if (action === 'hint') session.hint()
  if (action === 'next') session.next()
  if (action === 'submit') session.submit()
  render()
})

root.addEventListener('input', (event) => {
  const target = event.target
  if (!(target instanceof HTMLInputElement) || target.id !== 'expression') return
  session.clear()
  session.append(target.value)
})

root.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    session.submit()
    render()
  }
})

window.setInterval(render, 250)
render()

import type { GameMode, SessionState } from '../game/types'
import { icon } from './icons'

const modes: Array<{ id: GameMode; label: string; description: string }> = [
  { id: 'classic', label: '经典模式', description: '自由解题' },
  { id: 'daily', label: '每日挑战', description: '每天同一道' },
  { id: 'reverse', label: '反向 24 点', description: '填写缺失数字' },
  { id: 'survival', label: '限时生存', description: '答对赢时间' },
]

export function renderApp(state: Readonly<SessionState>, implementation: string): string {
  const reverse = 'answerMask' in state.puzzle
  const cards = state.puzzle.cards
  const time = Math.ceil(state.remainingMs / 1000)
  return `
    <div class="page-shell">
      <header class="topbar">
        <a class="brand" href="#" aria-label="Make 24 首页"><span>24</span><strong>Make Twenty-Four</strong></a>
        <span class="engine-badge" title="当前计算引擎">${implementation === 'wasm' ? 'C · WASM' : 'TS · DEV'}</span>
      </header>
      <main>
        <section class="hero" aria-labelledby="page-title">
          <p class="eyebrow">四张牌 · 四则运算 · 一个目标</p>
          <h1 id="page-title">把数字变成 <em>24</em></h1>
          <p>每个数字恰好使用一次。支持括号与加、减、乘、除。</p>
        </section>
        <nav class="mode-grid" aria-label="游戏模式">
          ${modes.map((mode) => `<button class="mode-card ${state.mode === mode.id ? 'active' : ''}" data-mode="${mode.id}" aria-pressed="${state.mode === mode.id}">${icon(mode.id)}<span><strong>${mode.label}</strong><small>${mode.description}</small></span></button>`).join('')}
        </nav>
        <section class="game-card" aria-live="polite">
          <div class="game-meta">
            <div><span>得分</span><strong>${state.score}</strong></div>
            ${state.mode === 'survival' ? `<div class="timer ${time <= 10 ? 'urgent' : ''}"><span>剩余</span><strong>${time}s</strong></div>` : `<div><span>连胜</span><strong>${state.streak}</strong></div>`}
          </div>
          <div class="cards" aria-label="当前数字">
            ${cards.map((card) => `<div class="number-card">${card}</div>`).join('')}
            ${reverse ? '<div class="number-card missing">?</div>' : ''}
          </div>
          <label class="expression-label" for="expression">${reverse ? '填写 1 至 13 的数字' : '你的表达式'}</label>
          <div class="expression-row">
            <input id="expression" value="${escapeHtml(state.expression)}" inputmode="${reverse ? 'numeric' : 'text'}" autocomplete="off" placeholder="${reverse ? '例如：6' : '例如：6/(1-3/4)'}" ${state.finished ? 'disabled' : ''} />
            <button class="icon-button" data-action="backspace" aria-label="删除最后一个字符">${icon('backspace')}</button>
          </div>
          ${reverse ? '' : `<div class="keypad" aria-label="表达式快捷键">${[...cards.map(String), '+', '-', '*', '/', '(', ')'].map((token) => `<button data-token="${token}">${token}</button>`).join('')}</div>`}
          <p class="message ${state.message.includes('正确') ? 'success' : ''}">${state.message}</p>
          <div class="actions">
            <button class="button secondary" data-action="hint">查看提示</button>
            <button class="button secondary" data-action="next">换一题</button>
            <button class="button primary" data-action="submit" ${state.finished ? 'disabled' : ''}>提交答案</button>
          </div>
        </section>
      </main>
      <footer>精确分数运算 · 确定性每日挑战 · 本地优先</footer>
    </div>`
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] ?? character)
}

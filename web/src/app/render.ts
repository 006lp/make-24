import type { GameMode, SessionState } from '../game/types'
import { icon } from './icons'

const modes: Array<{ id: GameMode; label: string; description: string }> = [
  { id: 'classic', label: '经典模式', description: '自由解题' },
  { id: 'daily', label: '每日挑战', description: '每天同一道' },
  { id: 'reverse', label: '反向 24 点', description: '填写缺失数字' },
  { id: 'survival', label: '限时生存', description: '答对赢时间' },
  { id: 'solver', label: '全部解法', description: '自选数字求解' },
]

export function renderApp(state: Readonly<SessionState>, implementation: string): string {
  const reverse = 'answerMask' in state.puzzle
  const cards = state.puzzle.cards
  const time = Math.ceil(state.remainingMs / 1000)
  const dailySeconds = (state.elapsedMs / 1000).toFixed(1)
  const interactive = state.started && !state.finished && !state.roundLocked
  const usedCards = new Set(state.inputTokens.flatMap((token) => token.cardIndex === undefined ? [] : [token.cardIndex]))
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
            <div><span>${state.mode === 'solver' ? '数字' : '得分'}</span><strong>${state.mode === 'solver' ? 4 : state.score}</strong></div>
            ${state.mode === 'survival'
              ? `<div class="timer ${time <= 10 ? 'urgent' : ''}" data-timer><span>剩余</span><strong data-clock="survival">${time}s</strong></div>`
              : state.mode === 'daily'
                ? `<div><span>用时</span><strong data-clock="daily">${dailySeconds}s</strong></div>`
                : state.mode === 'solver'
                  ? `<div><span>解法</span><strong>${state.solutions.length}</strong></div>`
                : `<div><span>连胜</span><strong>${state.streak}</strong></div>`}
          </div>
          ${state.mode === 'solver' && state.started ? renderSolver(state) : state.mode === 'survival' && state.finished ? `
            <div class="result-panel" role="status">
              <span class="result-kicker">挑战结束</span>
              <strong>时间到</strong>
              <p>本次最终得分</p>
              <output>${state.score}</output>
              <button class="button primary" data-action="start">再来一局</button>
            </div>
          ` : state.started ? `
            <div class="cards" aria-label="当前数字">
              ${cards.map((card, index) => reverse
                ? `<div class="number-card static">${card}</div>`
                : `<button class="number-card ${usedCards.has(index) ? 'used' : ''}" data-card-index="${index}" ${usedCards.has(index) || !interactive ? 'disabled' : ''} aria-label="使用数字 ${card}">${card}</button>`).join('')}
              ${reverse ? '<div class="number-card missing">?</div>' : ''}
            </div>
            <label class="expression-label" for="expression">${reverse ? '选择 1 至 13 的数字' : '你的表达式'}</label>
            <div class="expression-row">
              <input id="expression" value="${escapeHtml(state.expression)}" readonly tabindex="-1" placeholder="${reverse ? '请点击下方数字' : '请点击数字牌与运算符'}" />
              <button class="icon-button" data-action="backspace" aria-label="删除上一个输入" ${!interactive || state.inputTokens.length === 0 ? 'disabled' : ''}>${icon('backspace')}</button>
            </div>
            ${reverse
              ? `<div class="candidate-grid" aria-label="候选数字">${Array.from({ length: 13 }, (_, index) => index + 1).map((value) => `<button data-candidate="${value}" class="${state.expression === String(value) ? 'selected' : ''}" ${!interactive ? 'disabled' : ''}>${value}</button>`).join('')}</div>`
              : `<div class="keypad" aria-label="运算符快捷键">${['+', '-', '*', '/', '(', ')'].map((operator) => `<button data-operator="${operator}" ${!interactive ? 'disabled' : ''}>${operator}</button>`).join('')}</div>`}
          ` : `
            <div class="start-panel">
              <strong>${modeTitle(state.mode)}</strong>
              <p>${modeInstructions(state.mode)}</p>
              <button class="button primary start-button" data-action="start" ${state.dailyCompleted ? 'disabled' : ''}>${state.dailyCompleted ? '今日已完成' : state.mode === 'solver' ? '打开解题器' : '开始游戏'}</button>
            </div>
          `}
          ${state.mode === 'survival' && state.finished ? '' : `<p class="message ${state.message.includes('正确') ? 'success' : ''}">${state.message}</p>`}
          ${state.started && state.mode !== 'solver' && !(state.mode === 'survival' && state.finished) ? `<div class="actions">
            <button class="button secondary" data-action="hint" ${!interactive || state.mode === 'daily' || (state.mode === 'survival' && state.hintUsed) ? 'disabled' : ''}>${state.mode === 'survival' && state.hintUsed ? '本题已提示' : '查看提示'}</button>
            <button class="button secondary" data-action="next" ${!interactive || state.mode === 'daily' ? 'disabled' : ''}>换一题</button>
            ${state.finished
              ? state.mode === 'daily' ? '<button class="button primary" disabled>明日再来</button>' : '<button class="button primary" data-action="start">重新开始</button>'
              : `<button class="button primary" data-action="submit" ${state.expression.length === 0 || state.roundLocked ? 'disabled' : ''}>提交答案</button>`}
          </div>` : ''}
        </section>
      </main>
      <footer>精确分数运算 · 确定性每日挑战 · 本地优先</footer>
    </div>`
}

function modeTitle(mode: GameMode): string {
  return modes.find((item) => item.id === mode)?.label ?? '24 点'
}

function modeInstructions(mode: GameMode): string {
  const instructions: Record<GameMode, string> = {
    classic: '点击开始后显示题目。每张数字牌只能使用一次，删除后会重新出现。',
    daily: '每天只有一道固定题目，完成后记录今日成绩。',
    reverse: '给出三张牌，从 1 至 13 中选择一个可以补成 24 的数字。',
    survival: '初始 60 秒，答对加时、答错扣时，倒计时从点击开始时启动。',
    solver: '自由选择四个 1 至 13 的数字，生成经过结合律与交换律去重的全部解法。',
  }
  return instructions[mode]
}

function renderSolver(state: Readonly<SessionState>): string {
  const options = Array.from({ length: 13 }, (_, index) => index + 1)
  return `
    <div class="solver-panel">
      <div class="solver-selectors" aria-label="选择四个数字">
        ${state.solverCards.map((selected, index) => `
          <label>
            <span>数字 ${index + 1}</span>
            <select data-solver-index="${index}">
              ${options.map((value) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${value}</option>`).join('')}
            </select>
          </label>`).join('')}
      </div>
      <button class="button primary solver-submit" data-action="solve-all">生成所有解</button>
      ${state.solutions.length > 0 ? `
        <div class="solution-summary">
          <strong>共 ${state.solutions.length} 个本质不同的解法</strong>
          ${state.solutionsTruncated ? '<small>结果达到显示上限</small>' : ''}
        </div>
        <ol class="solution-list">
          ${state.solutions.map((solution) => `<li><code>${escapeHtml(solution)} = 24</code></li>`).join('')}
        </ol>
      ` : '<div class="solver-empty">选择数字后点击按钮，解法会显示在这里。</div>'}
    </div>`
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] ?? character)
}

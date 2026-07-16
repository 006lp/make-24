export function seedFromDate(date: Date): number {
  return mixSeed(date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate())
}

export function mixSeed(input: number): number {
  let value = input >>> 0
  value ^= value >>> 16
  value = Math.imul(value, 0x7feb352d)
  value ^= value >>> 15
  value = Math.imul(value, 0x846ca68b)
  value ^= value >>> 16
  return (value >>> 0) || 1
}

export function nextRandom(state: { value: number }): number {
  let value = state.value || 1
  value ^= value << 13
  value ^= value >>> 17
  value ^= value << 5
  state.value = value >>> 0
  return state.value
}

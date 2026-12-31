import { pixelBudget } from './budget.js'

// How much work a frame may be. Low is for getting around on a struggling machine. High and
// Photoreal move exactly like Standard; stand still and the picture develops where you are.
const standard = { pixels: pixelBudget, leaves: 1, reflections: true }
export const grades = {
  low: { pixels: 360000, leaves: 0.45, reflections: false },
  standard,
  high: { ...standard, still: 'drawn' },
  photoreal: { ...standard, still: 'lit' },
}

// Only Low and Standard survive a reload. If a long picture ever upsets a graphics driver,
// opening the page again must not start another one.
const name = 'open-nyc-quality'
export function remembered(store) {
  try {
    return store()?.getItem(name) === 'low' ? 'low' : 'standard'
  } catch {
    return 'standard' // storage is off
  }
}
export function remember(grade, store) {
  try {
    store()?.setItem(name, grade === 'low' ? 'low' : 'standard')
  } catch {
    // Choosing still works for this visit.
  }
}

/**
 * The Easter hunt's memory: which of the three hidden eggs the visitor has
 * found during this visit. Changes are announced with a `pv:egg` event.
 */

const KEY = 'pv:easter-eggs'
export const EGG_COUNT = 3

export function foundEggs() {
  try {
    const list = JSON.parse(window.sessionStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function markEgg(index) {
  const list = foundEggs()
  if (!list.includes(index)) list.push(index)
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage unavailable: the find still counts for this page view
  }
  window.dispatchEvent(new CustomEvent('pv:egg', { detail: list.length }))
  return list.length
}

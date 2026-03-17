/**
 * Derive sorting-specific render hints from the current trace step.
 *
 * Returns:
 *   swapIndices    – [i, j] being swapped this step, or null
 *   compareIndices – [i, j] being compared this step, or null
 *   sortedFrom     – index from which elements are confirmed sorted, or null
 *   pointers       – [{name, index, color}] pointer indicators for the array
 */
import { getCompareContext, getPointerPositions } from './codeEventContext'

export function getSortingContext(varName, items, currentStep, dsaEvents, codeEvents) {
  if (!currentStep) return {}

  const vars = currentStep.variables ?? {}

  // ── swap indices from DSA event at this exact step ───────────────── //
  const swapEv = dsaEvents.find(
    e => e.structure === varName &&
         e.step === currentStep.step &&
         e.operation === 'swap'
  )
  const swapIndices = swapEv ? [swapEv.index1, swapEv.index2] : null

  // ── comparison indices from code events (real) or heuristic (fallback) ─ //
  let compareIndices = null
  if (!swapIndices && codeEvents?.length) {
    const cmp = getCompareContext(varName, currentStep, codeEvents)
    if (cmp && cmp.leftIndex !== null && cmp.rightIndex !== null) {
      compareIndices = [cmp.leftIndex, cmp.rightIndex]
    }
  }
  // Heuristic fallback: use loop variable 'j'
  if (!compareIndices && !swapIndices) {
    const j = typeof vars.j === 'number' ? vars.j : null
    compareIndices = (j !== null) ? [j, j + 1] : null
  }

  // ── sorted region ─────────────────────────────────────────────────── //
  const i = typeof vars.i === 'number' ? vars.i : null
  const n = items.length
  const sortedFrom = (i !== null && i > 0) ? Math.max(0, n - i) : null

  // ── pointer indicators ─────────────────────────────────────────────── //
  const pointers = codeEvents?.length
    ? getPointerPositions(codeEvents, currentStep.step)
    : []

  return { swapIndices, compareIndices, sortedFrom, pointers }
}

/** True when a variable has enough swap events to be treated as a sort target. */
export function isSortTarget(varName, dsaEvents) {
  return dsaEvents.filter(e => e.structure === varName && e.operation === 'swap').length >= 2
}

/**
 * Derive sorting-specific render hints from the current trace step.
 *
 * Returns:
 *   swapIndices    – [i, j] being swapped this step, or null
 *   compareIndices – [i, j] being compared this step, or null
 *   sortedFrom     – index from which elements are confirmed sorted, or null
 */
export function getSortingContext(varName, items, currentStep, dsaEvents) {
  if (!currentStep) return {}

  const vars = currentStep.variables ?? {}

  // ── swap indices from DSA event at this exact step ───────────────── //
  const swapEv = dsaEvents.find(
    e => e.structure === varName &&
         e.step === currentStep.step &&
         e.operation === 'swap'
  )
  const swapIndices = swapEv ? [swapEv.index1, swapEv.index2] : null

  // ── comparison indices from loop variable 'j' ────────────────────── //
  // Only show comparison highlight when no swap is happening
  const j = typeof vars.j === 'number' ? vars.j : null
  const compareIndices = (!swapIndices && j !== null) ? [j, j + 1] : null

  // ── sorted region ─────────────────────────────────────────────────── //
  // Bubble sort: after outer-loop iteration i, last i elements are sorted
  // i.e. elements at indices >= (n – i) are in final position
  const i = typeof vars.i === 'number' ? vars.i : null
  const n = items.length
  const sortedFrom = (i !== null && i > 0) ? Math.max(0, n - i) : null

  return { swapIndices, compareIndices, sortedFrom }
}

/** True when a variable has enough swap events to be treated as a sort target. */
export function isSortTarget(varName, dsaEvents) {
  return dsaEvents.filter(e => e.structure === varName && e.operation === 'swap').length >= 2
}

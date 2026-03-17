/**
 * Helpers for consuming code_events from the advanced tracing engine.
 *
 * Code events provide fine-grained operation info:
 *   assign, index_assign, compare, pointer_move
 */

/** Get all code events at a specific step. */
export function getCodeEventsAtStep(codeEvents, stepNum) {
  if (!codeEvents || !codeEvents.length) return []
  return codeEvents.filter(e => e.step === stepNum)
}

/**
 * Get compare context for a variable at the current step.
 * Returns { leftIndex, rightIndex, op, leftVal, rightVal } or null.
 */
export function getCompareContext(varName, currentStep, codeEvents) {
  if (!currentStep || !codeEvents?.length) return null

  const events = codeEvents.filter(
    e => e.step === currentStep.step && e.operation === 'compare'
  )

  for (const ev of events) {
    const d = ev.details || {}
    // Check if the comparison references this array variable
    const left = d.left || ''
    const right = d.right || ''
    if (left.startsWith(varName + '[') || right.startsWith(varName + '[')) {
      // Extract indices from expressions like "arr[j]", "arr[j + 1]"
      const leftIdx = _resolveIndex(left, varName, currentStep.variables)
      const rightIdx = _resolveIndex(right, varName, currentStep.variables)
      return {
        leftIndex: leftIdx,
        rightIndex: rightIdx,
        op: d.op,
        leftVal: d.left_val,
        rightVal: d.right_val,
      }
    }
  }

  return null
}

/**
 * Get the index_assign event for a variable at the current step.
 * Returns { index, oldValue, newValue } or null.
 */
export function getIndexAssignContext(varName, currentStep, codeEvents) {
  if (!currentStep || !codeEvents?.length) return null

  const ev = codeEvents.find(
    e => e.step === currentStep.step &&
         e.operation === 'index_assign' &&
         (e.details?.array === varName)
  )
  if (!ev) return null

  return {
    index: ev.details.index,
    oldValue: ev.old_value,
    newValue: ev.new_value,
  }
}

/**
 * Accumulate pointer positions from pointer_move events up to the current step.
 * Returns an array of { name, index, color } for rendering pointer indicators.
 */
export function getPointerPositions(codeEvents, currentStepNum) {
  if (!codeEvents?.length) return []

  const pointers = {}  // name → current value

  for (const ev of codeEvents) {
    if (ev.step > currentStepNum) break
    if (ev.operation === 'pointer_move') {
      pointers[ev.target] = ev.new_value
    }
  }

  // Also include assign events for pointer-like names
  for (const ev of codeEvents) {
    if (ev.step > currentStepNum) break
    if (ev.operation === 'assign' && _isPointerName(ev.target) && typeof ev.new_value === 'number') {
      pointers[ev.target] = ev.new_value
    }
  }

  const POINTER_COLORS = {
    i: '#e3b341',     // yellow
    j: '#d2a8ff',     // purple
    k: '#ffa657',     // orange
    left: '#3fb950',  // green
    right: '#ff7b72', // red
    lo: '#3fb950',
    hi: '#ff7b72',
    low: '#3fb950',
    high: '#ff7b72',
    slow: '#58a6ff',  // blue
    fast: '#ffa657',  // orange
    start: '#3fb950',
    end: '#ff7b72',
  }

  return Object.entries(pointers)
    .filter(([, val]) => typeof val === 'number' && val >= 0)
    .map(([name, index]) => ({
      name,
      index,
      color: POINTER_COLORS[name] || '#8b949e',
    }))
}


// ── internal helpers ─────────────────────────────────────────────────── //

function _resolveIndex(expr, varName, variables) {
  if (!expr || !expr.startsWith(varName + '[')) return null

  // Extract the index part: "arr[j]" → "j", "arr[j + 1]" → "j + 1"
  const inner = expr.slice(varName.length + 1, -1).trim()

  // Direct variable
  if (variables && typeof variables[inner] === 'number') {
    return variables[inner]
  }

  // Simple arithmetic: var + N or var - N
  const addMatch = inner.match(/^(\w+)\s*\+\s*(\d+)$/)
  if (addMatch && variables && typeof variables[addMatch[1]] === 'number') {
    return variables[addMatch[1]] + parseInt(addMatch[2])
  }
  const subMatch = inner.match(/^(\w+)\s*-\s*(\d+)$/)
  if (subMatch && variables && typeof variables[subMatch[1]] === 'number') {
    return variables[subMatch[1]] - parseInt(subMatch[2])
  }

  // Direct number
  const num = parseInt(inner)
  if (!isNaN(num)) return num

  return null
}

const _POINTER_NAMES = new Set([
  'i', 'j', 'k', 'l', 'm', 'n',
  'left', 'right', 'lo', 'hi', 'low', 'high',
  'start', 'end', 'begin',
  'slow', 'fast', 'p', 'q',
  'idx', 'index', 'pos',
  'top', 'bottom', 'front', 'rear',
])

function _isPointerName(name) {
  return _POINTER_NAMES.has(name?.toLowerCase())
}

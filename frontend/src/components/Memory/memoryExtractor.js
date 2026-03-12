/**
 * Memory Model Extractor
 *
 * Classifies each variable at the current step as either:
 *   - primitive  →  lives on the stack (int, float, bool, str, None)
 *   - reference  →  points to a heap object (list, dict, set, object, tuple)
 *
 * Returns:
 *   frames  – call stack frames (top = innermost), each with classified vars
 *   heap    – deduplicated heap objects, each assigned a colour
 */

const REF_COLORS = [
  '#58a6ff', '#3fb950', '#ffa657', '#d2a8ff',
  '#ff7b72', '#e3b341', '#79c0ff', '#f0883e',
]

const HEAP_TYPES = new Set(['list', 'tuple', 'dict', 'set', 'object'])

function isPrimitive(val) {
  if (val === null || val === undefined) return true
  if (typeof val === 'number' || typeof val === 'boolean') return true
  if (typeof val === 'string') return true
  return false
}

function isHeapVal(val) {
  if (!val || typeof val !== 'object') return false
  return HEAP_TYPES.has(val.__type__)
}

/** Return a short human-readable display string for a heap object. */
function heapDisplay(val) {
  if (!val || typeof val !== 'object') return String(val)

  switch (val.__type__) {
    case 'list':
    case 'tuple': {
      const items = (val.values ?? []).slice(0, 6).map(v => JSON.stringify(v)).join(', ')
      const more  = (val.values?.length ?? 0) > 6 ? `, …` : ''
      const brackets = val.__type__ === 'tuple' ? ['(', ')'] : ['[', ']']
      return `${brackets[0]}${items}${more}${brackets[1]}`
    }
    case 'set': {
      const items = (val.values ?? []).slice(0, 6).map(v => JSON.stringify(v)).join(', ')
      return `{${items}}`
    }
    case 'dict': {
      const entries = Object.entries(val.values ?? {}).slice(0, 4)
        .map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')
      return `{${entries}}`
    }
    case 'object': {
      const cls   = val.__class__ ?? 'object'
      const attrs = Object.entries(val)
        .filter(([k]) => !k.startsWith('__'))
        .slice(0, 4)
        .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
        .join(', ')
      return `${cls}(${attrs})`
    }
    default:
      return JSON.stringify(val)
  }
}

/** Recursively collect heap objects referenced within a value. */
function collectHeapObjects(val, heapMap, colorIndex, path = '') {
  if (!isHeapVal(val)) return

  const key = JSON.stringify(val)   // content-based dedup
  if (heapMap.has(key)) return

  const color = REF_COLORS[colorIndex.value % REF_COLORS.length]
  colorIndex.value++

  heapMap.set(key, {
    id:      `H${heapMap.size + 1}`,
    key,
    type:    val.__type__,
    cls:     val.__class__ ?? null,
    display: heapDisplay(val),
    color,
  })

  // recurse for nested heap values (e.g., list of objects)
  if (val.__type__ === 'list' || val.__type__ === 'tuple') {
    for (const item of (val.values ?? [])) collectHeapObjects(item, heapMap, colorIndex)
  } else if (val.__type__ === 'dict') {
    for (const v of Object.values(val.values ?? {})) collectHeapObjects(v, heapMap, colorIndex)
  } else if (val.__type__ === 'object') {
    for (const [k, v] of Object.entries(val)) {
      if (!k.startsWith('__')) collectHeapObjects(v, heapMap, colorIndex)
    }
  }
}

function classifyVar(name, val, heapMap) {
  if (isPrimitive(val)) {
    return { name, kind: 'primitive', value: JSON.stringify(val), typeLabel: typeof val }
  }
  if (isHeapVal(val)) {
    const key   = JSON.stringify(val)
    const heapObj = heapMap.get(key)
    return {
      name,
      kind:    'reference',
      refId:   heapObj?.id   ?? '?',
      color:   heapObj?.color ?? '#8b949e',
      typeLabel: val.__type__,
    }
  }
  // fallback (e.g. class, function)
  return { name, kind: 'primitive', value: String(val).slice(0, 40), typeLabel: 'other' }
}

/**
 * Build the full memory model for display.
 * @param {object} variables  – currentStep.variables
 * @param {array}  callStack  – live call stack frames (from recursionEngine)
 * @param {string} currentFn – currentStep.function
 * @param {number} currentLine
 */
export function extractMemoryModel(variables, callStack, currentFn, currentLine) {
  // 1. Collect all heap objects from all frames
  const heapMap    = new Map()
  const colorIndex = { value: 0 }

  for (const [, val] of Object.entries(variables ?? {})) {
    collectHeapObjects(val, heapMap, colorIndex)
  }
  for (const frame of (callStack ?? [])) {
    for (const [, val] of Object.entries(frame.variables ?? {})) {
      collectHeapObjects(val, heapMap, colorIndex)
    }
  }

  // 2. Build stack frames (module frame + call stack)
  const frames = []

  // current frame (module or innermost fn)
  const moduleVars = Object.entries(variables ?? {})
    .filter(([k]) => !k.startsWith('__'))
    .map(([name, val]) => classifyVar(name, val, heapMap))

  frames.push({
    name: currentFn ?? '<module>',
    line: currentLine,
    vars: moduleVars,
    isTop: true,
  })

  // call stack frames (skip duplicates)
  for (const f of (callStack ?? [])) {
    if (f.function === currentFn) continue
    const vars = Object.entries(f.variables ?? {})
      .filter(([k]) => !k.startsWith('__'))
      .map(([name, val]) => classifyVar(name, val, heapMap))
    frames.push({ name: f.function, line: f.line, vars, isTop: false })
  }

  return {
    frames,
    heap: [...heapMap.values()],
  }
}

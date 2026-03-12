/**
 * Extracts visualisable state from a trace step + DSA events.
 */

/** Unpack the tracer snapshot format into a plain JS array. */
export function unpackList(val) {
  if (Array.isArray(val)) return val
  if (val && typeof val === 'object' && (val.__type__ === 'list' || val.__type__ === 'tuple')) {
    return val.values ?? []
  }
  return null
}

/** Return all list-valued variables from a trace step's snapshot. */
export function extractLists(variables) {
  const result = {}
  for (const [name, val] of Object.entries(variables ?? {})) {
    const list = unpackList(val)
    if (list !== null) result[name] = list
  }
  return result
}

/**
 * Infer structure type for a variable from DSA events:
 *  'stack'  – has push/pop but no enqueue/dequeue
 *  'queue'  – has enqueue or dequeue
 *  'array'  – has swap
 *  'list'   – fallback
 */
export function detectType(varName, dsaEvents) {
  const ops = new Set(
    dsaEvents.filter(e => e.structure === varName).map(e => e.operation)
  )
  if (ops.has('swap'))                         return 'array'
  if (ops.has('enqueue') || ops.has('dequeue')) return 'queue'
  if (ops.has('push')    || ops.has('pop'))     return 'stack'
  return 'list'
}

/**
 * Return highlight info for a variable at the given step.
 * { type, indices }  where indices are positions to colour.
 */
export function getHighlight(varName, currentStep, dsaEvents) {
  if (!currentStep) return null
  const ev = dsaEvents.find(
    e => e.structure === varName && e.step === currentStep.step
  )
  if (!ev) return null

  switch (ev.operation) {
    case 'push':
      return { type: 'push', indices: [-1] }   // last element
    case 'enqueue':
      return { type: 'enqueue', indices: [0] }
    case 'swap':
      return { type: 'swap', indices: [ev.index1, ev.index2] }
    case 'dequeue':
    case 'pop':
      return { type: ev.operation, indices: [] }
    default:
      return null
  }
}

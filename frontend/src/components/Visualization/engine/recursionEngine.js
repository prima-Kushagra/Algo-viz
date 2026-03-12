/**
 * Recursion Engine
 *
 * Builds a full call tree from trace steps, detects recursive functions,
 * and derives the live call stack at any step index.
 */

// ── helpers ────────────────────────────────────────────────────────────── //

/** Human-readable label for a call node: fn(arg1, arg2) */
export function nodeLabel(node) {
  const primitives = Object.entries(node.args)
    .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
    .map(([, v]) => JSON.stringify(v))
    .slice(0, 3)
  return primitives.length
    ? `${node.name}(${primitives.join(', ')})`
    : `${node.name}()`
}

// ── call tree builder ─────────────────────────────────────────────────── //

let _nextId = 0

function makeNode(fn, step, vars, depth) {
  return {
    id:          _nextId++,
    name:        fn,
    args:        { ...vars },
    children:    [],
    returnValue: null,
    callStep:    step,
    returnStep:  null,
    depth,
  }
}

/**
 * Build a call tree from all trace steps.
 * Returns root node (virtual <program> node).
 */
export function buildCallTree(steps) {
  _nextId = 0
  const root = makeNode('<program>', -1, {}, 0)
  const stack = [root]

  for (const step of steps) {
    if (step.event === 'call') {
      const node = makeNode(step.function, step.step, step.variables, stack.length)
      stack[stack.length - 1].children.push(node)
      stack.push(node)
    } else if (step.event === 'return') {
      if (stack.length > 1) {
        const node = stack[stack.length - 1]
        node.returnValue = step.return_value
        node.returnStep  = step.step
        stack.pop()
      }
    }
  }

  return root
}

// ── recursion detection ───────────────────────────────────────────────── //

/**
 * Return names of functions called more than once in the trace.
 * These are candidates for recursive visualization.
 */
export function detectRecursiveFns(steps) {
  const counts = {}
  for (const s of steps) {
    if (s.event === 'call' && s.function !== '<module>') {
      counts[s.function] = (counts[s.function] ?? 0) + 1
    }
  }
  return Object.keys(counts).filter(fn => counts[fn] > 1)
}

// ── active node at step ───────────────────────────────────────────────── //

function findActive(node, stepNum) {
  if (node.callStep > stepNum) return null
  // completed before this step → not active
  if (node.returnStep !== null && node.returnStep < stepNum) return null

  // check children deepest-first
  for (const child of node.children) {
    const found = findActive(child, stepNum)
    if (found !== null) return found
  }

  return node.id >= 0 ? node.id : null
}

/** Return the id of the deepest active call node at the given trace step number. */
export function getActiveNodeId(root, traceStepNum) {
  if (traceStepNum == null) return null
  return findActive(root, traceStepNum)
}

// ── live call stack ───────────────────────────────────────────────────── //

/**
 * Replay trace steps up to currentIndex and return the call stack frames.
 * Each frame: { function, variables, line, step }
 */
export function getCallStackAtIndex(steps, currentIndex) {
  const stack = []
  for (let i = 0; i <= currentIndex; i++) {
    const s = steps[i]
    if (s.event === 'call' && s.function !== '<module>') {
      stack.push({ function: s.function, variables: s.variables, line: s.line, step: s.step })
    } else if (s.event === 'return' && stack.length > 0) {
      stack.pop()
    }
  }
  return stack
}

// ── tree flattening (for D3) ──────────────────────────────────────────── //

/** Convert our call tree into a d3.hierarchy-compatible structure. */
export function toD3Hierarchy(node, skipProgram = true) {
  if (skipProgram && node.name === '<program>') {
    // If only one real root call, skip the wrapper
    if (node.children.length === 1) return toD3Hierarchy(node.children[0], false)
    return { name: node.name, _node: node, children: node.children.map(c => toD3Hierarchy(c, false)) }
  }
  return {
    name:     nodeLabel(node),
    _node:    node,
    children: node.children.map(c => toD3Hierarchy(c, false)),
  }
}

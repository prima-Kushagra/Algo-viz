/**
 * Detect and extract tree / graph structures from tracer snapshots.
 */

// ── Tree ──────────────────────────────────────────────────────────────── //

function isTreeNode(val) {
  return (
    val &&
    typeof val === 'object' &&
    val.__type__ === 'object' &&
    ('left' in val || 'right' in val)
  )
}

function extractNode(val) {
  if (val === null || val === undefined) return null
  if (typeof val !== 'object' || val.__type__ !== 'object') return null

  // Common value-key names
  const valueKey = ['val', 'value', 'data', 'key'].find(k => k in val) ?? null
  const name     = valueKey !== null ? String(val[valueKey]) : val.__class__ ?? '?'

  return {
    name,
    left:  extractNode(val.left  ?? null),
    right: extractNode(val.right ?? null),
  }
}

/**
 * Try to extract a binary tree from a variable snapshot.
 * Returns { tree } if found, else null.
 *   tree = { name, left, right } (null children are null)
 */
export function tryExtractTree(val) {
  if (!val || typeof val !== 'object') return null

  // Direct tree node
  if (isTreeNode(val)) return extractNode(val)

  // Object that has a `root` attribute which is a tree node
  if (val.__type__ === 'object' && val.root && isTreeNode(val.root)) {
    return extractNode(val.root)
  }

  return null
}

// ── Graph ─────────────────────────────────────────────────────────────── //

function isList(v) {
  return Array.isArray(v) || (v && typeof v === 'object' && v.__type__ === 'list')
}

function listItems(v) {
  if (Array.isArray(v)) return v
  return v?.values ?? []
}

/**
 * Try to extract a graph from an adjacency-list variable.
 * Returns { nodes, links } if detected, else null.
 */
export function tryExtractGraph(val) {
  if (!val || typeof val !== 'object') return null
  if (val.__type__ !== 'dict') return null

  const adj = val.values ?? {}
  const entries = Object.entries(adj)
  if (entries.length === 0) return null

  // Every value must be list-like
  if (!entries.every(([, v]) => isList(v))) return null

  const nodeSet = new Set()
  const links   = []

  entries.forEach(([src, neighbors]) => {
    nodeSet.add(String(src))
    listItems(neighbors).forEach(dst => {
      const dstStr = String(dst)
      nodeSet.add(dstStr)
      links.push({ source: String(src), target: dstStr })
    })
  })

  return {
    nodes: [...nodeSet].map(id => ({ id })),
    links,
  }
}

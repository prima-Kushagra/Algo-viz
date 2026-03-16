import React, { useMemo } from 'react'
import SceneWrapper from './SceneWrapper'
import { Node3D, Edge3D, COLORS } from './primitives'

/* ── Layout: assign (x, y, z) to each node in a binary tree ────────── */

function layoutTree(node, depth = 0, index = 0, maxDepth = 0) {
  if (!node) return { nodes: [], edges: [], maxDepth }

  // First pass: compute max depth
  const md = computeDepth(node)

  // Second pass: position nodes
  const nodes = []
  const edges = []
  positionNode(node, 0, 0, 0, md, 1, nodes, edges)

  return { nodes, edges, maxDepth: md }
}

function computeDepth(node) {
  if (!node) return 0
  return 1 + Math.max(computeDepth(node.left), computeDepth(node.right))
}

function positionNode(node, x, y, z, maxDepth, depth, nodes, edges) {
  if (!node) return

  const spread = Math.pow(2, maxDepth - depth) * 0.7
  const pos = [x, -y * 1.4, z]
  nodes.push({ name: node.name, pos, depth })

  if (node.left) {
    const childPos = [x - spread, -(y + 1) * 1.4, z]
    edges.push({ from: pos, to: childPos })
    positionNode(node.left, x - spread, y + 1, z, maxDepth, depth + 1, nodes, edges)
  }
  if (node.right) {
    const childPos = [x + spread, -(y + 1) * 1.4, z]
    edges.push({ from: pos, to: childPos })
    positionNode(node.right, x + spread, y + 1, z, maxDepth, depth + 1, nodes, edges)
  }
}

function TreeViz3D({ tree }) {
  const layout = useMemo(() => {
    if (!tree) return { nodes: [], edges: [], maxDepth: 0 }
    return layoutTree(tree)
  }, [tree])

  if (!tree) {
    return <div style={{ color: '#484f58', padding: 16, fontSize: '0.82rem' }}>empty tree</div>
  }

  // Auto-fit camera based on tree size
  const camZ = Math.max(8, layout.maxDepth * 3.5)

  return (
    <div style={{ width: '100%', height: 360 }}>
      <SceneWrapper cameraPos={[0, -(layout.maxDepth * 0.5), camZ]}>
        <group>
          {layout.edges.map((e, i) => (
            <Edge3D key={`e-${i}`} from={e.from} to={e.to} color="#484f58" />
          ))}
          {layout.nodes.map((n, i) => (
            <Node3D
              key={`n-${i}`}
              position={n.pos}
              label={n.name}
              color={n.depth === 0 ? COLORS.root : COLORS.highlight}
              radius={0.4}
            />
          ))}
        </group>
      </SceneWrapper>
    </div>
  )
}

export default TreeViz3D

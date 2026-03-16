import React, { useMemo } from 'react'
import SceneWrapper from './SceneWrapper'
import { Node3D, Edge3D, COLORS } from './primitives'

function GraphViz3D({ graph }) {
  const layout = useMemo(() => {
    if (!graph || !graph.nodes.length) return { nodes: [], edges: [] }

    const { nodes, links } = graph
    const n = nodes.length
    const radius = Math.max(2, n * 0.5)

    // 3D spherical layout
    const positions = {}
    nodes.forEach((node, i) => {
      if (n <= 8) {
        // Circular layout in XZ plane
        const angle = (2 * Math.PI * i) / n
        positions[node.id] = [
          radius * Math.cos(angle),
          0,
          radius * Math.sin(angle),
        ]
      } else {
        // Fibonacci sphere for larger graphs
        const golden = Math.PI * (3 - Math.sqrt(5))
        const y = 1 - (i / (n - 1)) * 2
        const r2 = Math.sqrt(1 - y * y)
        const theta = golden * i
        positions[node.id] = [
          radius * r2 * Math.cos(theta),
          radius * y,
          radius * r2 * Math.sin(theta),
        ]
      }
    })

    const edgeData = links
      .filter(l => positions[l.source] && positions[l.target])
      .map(l => ({ from: positions[l.source], to: positions[l.target] }))

    const nodeData = nodes.map(node => ({
      id: node.id,
      pos: positions[node.id],
    }))

    return { nodes: nodeData, edges: edgeData }
  }, [graph])

  if (!graph || !graph.nodes.length) {
    return <div style={{ color: '#484f58', padding: 16, fontSize: '0.82rem' }}>empty graph</div>
  }

  const camDist = Math.max(6, layout.nodes.length * 0.8)

  return (
    <div style={{ width: '100%', height: 360 }}>
      <SceneWrapper cameraPos={[camDist * 0.7, camDist * 0.4, camDist * 0.7]}>
        <group>
          {layout.edges.map((e, i) => (
            <Edge3D key={`e-${i}`} from={e.from} to={e.to} color="#484f58" />
          ))}
          {layout.nodes.map((n, i) => (
            <Node3D
              key={n.id}
              position={n.pos}
              label={n.id}
              color={i === 0 ? COLORS.root : COLORS.highlight}
              radius={0.35}
            />
          ))}
        </group>
      </SceneWrapper>
    </div>
  )
}

export default GraphViz3D

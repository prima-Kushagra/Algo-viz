import React, { useMemo } from 'react'
import SceneWrapper from './SceneWrapper'
import { Bar3D, COLORS } from './primitives'
import { Text } from '@react-three/drei'

function barColor(i, swapIndices, compareIndices, sortedFrom) {
  if (sortedFrom !== null && i >= sortedFrom) return COLORS.sorted
  if (swapIndices && swapIndices.includes(i)) return COLORS.swap
  if (compareIndices && compareIndices.includes(i)) return COLORS.compare
  return COLORS.default
}

function ArrayViz3D({ items, swapIndices, compareIndices, sortedFrom }) {
  const bars = useMemo(() => {
    if (!items || items.length === 0) return []

    const nums = items.filter(v => typeof v === 'number')
    const maxVal = nums.length ? Math.max(...nums, 1) : 1
    const n = items.length
    const barW = Math.max(0.4, Math.min(0.8, 8 / n))
    const gap = barW * 0.3
    const totalW = n * (barW + gap)
    const startX = -totalW / 2

    return items.map((v, i) => {
      const h = typeof v === 'number' ? Math.max(0.2, (v / maxVal) * 4) : 0.2
      return {
        position: [startX + i * (barW + gap), 0, 0],
        height: h,
        width: barW,
        depth: barW,
        color: barColor(i, swapIndices, compareIndices, sortedFrom),
        label: v,
        index: i,
      }
    })
  }, [items, swapIndices, compareIndices, sortedFrom])

  if (!items || items.length === 0) {
    return <div style={{ color: '#484f58', padding: 16, fontSize: '0.82rem' }}>empty array</div>
  }

  return (
    <div style={{ width: '100%', height: 300 }}>
      <SceneWrapper cameraPos={[0, 3, 7]}>
        <group position={[0, -1, 0]}>
          {bars.map((b, i) => (
            <group key={i}>
              <Bar3D
                position={b.position}
                height={b.height}
                width={b.width}
                depth={b.depth}
                color={b.color}
                label={b.label}
              />
              <Text
                position={[b.position[0], -0.3, b.position[2]]}
                fontSize={0.18}
                color="#484f58"
                anchorX="center"
                anchorY="middle"
              >
                {String(b.index)}
              </Text>
            </group>
          ))}
        </group>
      </SceneWrapper>
    </div>
  )
}

export default ArrayViz3D

import React, { useMemo } from 'react'
import SceneWrapper from './SceneWrapper'
import { COLORS } from './primitives'
import { Text } from '@react-three/drei'

function StackBlock({ position, name, vars, isTop }) {
  const boxH = Math.max(0.6, 0.3 + vars.length * 0.25)
  const color = isTop ? '#1f6feb' : '#21262d'
  const borderColor = isTop ? '#58a6ff' : '#30363d'

  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[3, boxH, 1.5]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} transparent opacity={0.85} />
      </mesh>
      {/* Wireframe border */}
      <mesh>
        <boxGeometry args={[3, boxH, 1.5]} />
        <meshBasicMaterial color={borderColor} wireframe />
      </mesh>
      {/* Frame name */}
      <Text
        position={[-1.2, boxH / 2 + 0.15, 0.76]}
        fontSize={0.18}
        color="#58a6ff"
        anchorX="left"
        anchorY="bottom"
        fontWeight="bold"
      >
        {name}
      </Text>
      {/* Variables */}
      {vars.slice(0, 6).map((v, i) => (
        <Text
          key={i}
          position={[-1.2, boxH / 2 - 0.25 - i * 0.22, 0.76]}
          fontSize={0.14}
          color="#8b949e"
          anchorX="left"
          anchorY="top"
        >
          {`${v.name} = ${v.value}`}
        </Text>
      ))}
    </group>
  )
}

function HeapBlock({ position, label, type }) {
  const color = type === 'list' ? '#d2a8ff' : type === 'dict' ? '#ffa657' : '#3fb950'

  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[1.8, 0.8, 1]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} transparent opacity={0.7} />
      </mesh>
      <mesh>
        <boxGeometry args={[1.8, 0.8, 1]} />
        <meshBasicMaterial color={color} wireframe />
      </mesh>
      <Text
        position={[0, 0, 0.51]}
        fontSize={0.16}
        color={COLORS.text}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  )
}

function MemoryViz3D({ currentStep, callStack }) {
  const model = useMemo(() => {
    if (!currentStep) return { frames: [], heap: [] }

    const variables = currentStep.variables ?? {}
    const frames = []
    const heap = []

    // Build a simple frame from current variables
    const vars = Object.entries(variables)
      .filter(([, v]) => v !== null && typeof v !== 'object')
      .map(([name, value]) => ({ name, value: String(value) }))

    const heapItems = Object.entries(variables)
      .filter(([, v]) => v && typeof v === 'object')
      .map(([name, v]) => ({
        name,
        type: v?.__type__ || 'object',
      }))

    frames.push({ name: callStack?.[0]?.name ?? 'main', vars, isTop: true })

    // Additional call stack frames
    if (callStack && callStack.length > 1) {
      callStack.slice(1).forEach(f => {
        frames.push({ name: f.name, vars: [], isTop: false })
      })
    }

    return { frames, heap: heapItems }
  }, [currentStep, callStack])

  if (!currentStep) {
    return <div style={{ color: '#484f58', padding: 16, fontSize: '0.82rem' }}>no data</div>
  }

  return (
    <div style={{ width: '100%', height: 360 }}>
      <SceneWrapper cameraPos={[0, 1, 8]}>
        {/* Stack section (left) */}
        <group position={[-2.5, 0, 0]}>
          <Text position={[0, 2.5, 0]} fontSize={0.22} color="#58a6ff" anchorX="center">
            Stack
          </Text>
          {model.frames.map((frame, i) => (
            <StackBlock
              key={i}
              position={[0, 1.5 - i * 1.2, 0]}
              name={frame.name}
              vars={frame.vars}
              isTop={frame.isTop}
            />
          ))}
        </group>

        {/* Heap section (right) */}
        <group position={[2.5, 0, 0]}>
          <Text position={[0, 2.5, 0]} fontSize={0.22} color="#3fb950" anchorX="center">
            Heap
          </Text>
          {model.heap.map((item, i) => {
            const row = Math.floor(i / 2)
            const col = i % 2
            return (
              <HeapBlock
                key={i}
                position={[(col - 0.5) * 2, 1.5 - row * 1.2, 0]}
                label={item.name}
                type={item.type}
              />
            )
          })}
        </group>
      </SceneWrapper>
    </div>
  )
}

export default MemoryViz3D

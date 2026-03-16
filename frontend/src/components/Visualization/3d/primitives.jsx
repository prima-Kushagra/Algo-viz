import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'

const COLORS = {
  default:   '#1f6feb',
  active:    '#3fb950',
  highlight: '#58a6ff',
  swap:      '#d2a8ff',
  compare:   '#e3b341',
  sorted:    '#3fb950',
  edge:      '#30363d',
  text:      '#e6edf3',
  dimmed:    '#21262d',
  root:      '#1f6feb',
}

/* ── Sphere node (tree / graph) ─────────────────────────────────────── */

function Node3D({ position, label, color = COLORS.default, radius = 0.4 }) {
  const meshRef = useRef()

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[radius, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.2} />
      </mesh>
      <Text
        position={[0, 0, radius + 0.05]}
        fontSize={0.28}
        color={COLORS.text}
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {String(label)}
      </Text>
    </group>
  )
}

/* ── Edge line ──────────────────────────────────────────────────────── */

function Edge3D({ from, to, color = COLORS.edge, lineWidth = 2 }) {
  const points = [from, to]
  return (
    <line>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={2}
          array={new Float32Array([...from, ...to])}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color={color} linewidth={lineWidth} />
    </line>
  )
}

/* ── Bar (sorting / array) ──────────────────────────────────────────── */

function Bar3D({ position, height, width = 0.6, depth = 0.6, color = COLORS.default, label }) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>
      {label !== undefined && (
        <Text
          position={[0, height + 0.3, 0]}
          fontSize={0.22}
          color={COLORS.text}
          anchorX="center"
          anchorY="middle"
        >
          {String(label)}
        </Text>
      )}
      {/* Index label below */}
    </group>
  )
}

/* ── Rotating group (slow idle rotation for visual interest) ────────── */

function AutoRotate({ children, speed = 0.1 }) {
  const groupRef = useRef()
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += speed * delta
  })
  return <group ref={groupRef}>{children}</group>
}

export { Node3D, Edge3D, Bar3D, AutoRotate, COLORS }

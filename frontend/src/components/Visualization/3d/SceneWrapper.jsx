import React from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

function SceneWrapper({ children, cameraPos = [0, 0, 10] }) {
  return (
    <Canvas
      camera={{ position: cameraPos, fov: 50 }}
      style={{ background: '#0d1117', width: '100%', height: '100%', minHeight: 320 }}
      dpr={[1, 2]}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} />
      <pointLight position={[-5, -5, 5]} intensity={0.3} />
      <OrbitControls enableDamping dampingFactor={0.12} />
      {children}
    </Canvas>
  )
}

export default SceneWrapper

import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import DroneRenderer3D from '../drones/DroneRenderer3D';

export default function SimulationCanvas() {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}>
      <Canvas shadows gl={{ antialias: true, alpha: true }}>
        <PerspectiveCamera makeDefault position={[0, 800, 0]} fov={45} rotation={[-Math.PI / 2, 0, 0]} />
        <ambientLight intensity={0.5} />
        
        <Suspense fallback={null}>
          <DroneRenderer3D />
        </Suspense>

        <EffectComposer disableNormalPass>
          <Bloom intensity={1.5} luminanceThreshold={0.2} luminanceSmoothing={0.9} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

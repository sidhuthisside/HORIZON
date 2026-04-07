import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, Vignette, ChromaticAberration } from '@react-three/postprocessing';
import { PerspectiveCamera, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useHeroSequence } from './useHeroSequence';
import HeroOverlay from './HeroOverlay';
import { useWorldStore } from '../store/worldStore';

// Constants
const DRONE_COUNT = 24;
const GRID_SIZE = 80;

// Sub-component: The 3D Grid Terrain
function SwarmGrid() {
  const gridGeom = useMemo(() => {
    const g = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, 40, 40);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const dist = Math.sqrt(x*x + y*y);
        pos.setZ(i, Math.sin(x * 0.15) * Math.cos(y * 0.15) * (dist * 0.1));
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
      <primitive object={gridGeom} attach="geometry" />
      <meshStandardMaterial 
        color="#081422" 
        wireframe 
        emissive="#00d4ff" 
        emissiveIntensity={0.15} 
        transparent 
        opacity={0.25}
      />
    </mesh>
  );
}

// Sub-component: Instanced Drones
function DroneSwarm({ onScan, dronePositionsRef }) {
  const meshRef = useRef();
  const { camera, size } = useThree();
  
  const drones = useMemo(() => {
      return Array.from({ length: DRONE_COUNT }, (_, i) => ({
          pos: new THREE.Vector3(
              (Math.random() - 0.5) * (GRID_SIZE * 0.8),
              3 + Math.random() * 8,
              (Math.random() - 0.5) * (GRID_SIZE * 0.8)
          ),
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.5) * 0.08),
          phase: Math.random() * Math.PI * 2,
          role: i < 4 ? 'SCOUT' : i < 10 ? 'GUARD' : i < 16 ? 'RELAY' : 'RESCUE',
          active: true
      }));
  }, []);

  const dummy = new THREE.Object3D();
  const vec = new THREE.Vector3();

  useFrame((state) => {
      const time = state.clock.getElapsedTime();
      const projected = [];

      drones.forEach((d, i) => {
          d.pos.add(d.vel);
          if (Math.abs(d.pos.x) > GRID_SIZE / 2) d.vel.x *= -1;
          if (Math.abs(d.pos.z) > GRID_SIZE / 2) d.vel.z *= -1;
          d.pos.y = 4 + Math.sin(time * 0.8 + d.phase) * 1.5;

          dummy.position.copy(d.pos);
          dummy.scale.setScalar(0.15);
          dummy.rotation.y = time * 0.5 + d.phase;
          dummy.updateMatrix();
          meshRef.current.setMatrixAt(i, dummy.matrix);

          vec.copy(d.pos).project(camera);
          projected.push({
              x: (vec.x * 0.5 + 0.5) * size.width,
              y: (vec.y * -0.5 + 0.5) * size.height,
              rx: { role: d.role },
              active: d.active
          });
      });

      meshRef.current.instanceMatrix.needsUpdate = true;
      if (dronePositionsRef) {
          dronePositionsRef.current = projected;
      }
      onScan(0.003); 
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, DRONE_COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#00d4ff" emissive="#00d4ff" emissiveIntensity={4} toneMapped={false} />
    </instancedMesh>
  );
}

// Sub-component: Hero Transition Drones
function TransitionDrones({ exiting }) {
  const meshRef = useRef();
  const heroDrones = useMemo(() => [
    { x: -12, y: 8, startZ: 10 },
    { x: 12, y: 15, startZ: -5 }
  ], []);

  const [startTime, setStartTime] = useState(null);
  useEffect(() => {
    if (exiting && startTime === null) setStartTime(Date.now());
  }, [exiting, startTime]);

  useFrame(() => {
    if (!exiting || startTime === null) return;
    const elapsed = (Date.now() - startTime) / 1000;
    const duration = 2.2;
    const progress = Math.min(1, elapsed / duration);
    const easeProgress = Math.pow(progress, 2.5);

    heroDrones.forEach((d, i) => {
        const z = d.startZ + (easeProgress * 150); 
        const x = d.x + (Math.sin(elapsed * 10 + i) * 2);
        const y = d.y + (Math.cos(elapsed * 10 + i) * 2);
        
        const dummy = new THREE.Object3D();
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.4);
        dummy.rotation.z = Math.PI/4 + (easeProgress * 5);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!exiting) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, 2]}>
      <octahedronGeometry args={[1.5, 0]} />
      <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={15} toneMapped={false} />
    </instancedMesh>
  );
}

// Sub-component: Futuristic Speed Lines
function SpeedLines({ exiting }) {
    const linesRef = useRef();
    const count = 60;
    const lines = useMemo(() => Array.from({ length: count }, () => ({
        pos: new THREE.Vector3((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, -100 + Math.random() * 50),
        speed: 2 + Math.random() * 5
    })), []);

    const dummy = new THREE.Object3D();

    useFrame(() => {
        if (!exiting) return;
        lines.forEach((l, i) => {
            l.pos.z += l.speed * 8; 
            if (l.pos.z > 100) l.pos.z = -150;
            dummy.position.copy(l.pos);
            dummy.scale.set(0.04, 0.04, 25); 
            dummy.lookAt(0, 0, 200);
            dummy.updateMatrix();
            linesRef.current.setMatrixAt(i, dummy.matrix);
        });
        linesRef.current.instanceMatrix.needsUpdate = true;
    });

    if (!exiting) return null;

    return (
        <instancedMesh ref={linesRef} args={[null, null, count]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#00d4ff" transparent opacity={0.4} blending={THREE.AdditiveBlending} />
        </instancedMesh>
    );
}

export default function HeroCanvas() {
  const { seq, currentCoverage, updateCoverage } = useHeroSequence();
  const { startSimulation } = useWorldStore();
  const [titleHover, setTitleHover] = useState(false);
  const [exiting, setExiting] = useState(false);
  const dronePositionsRef = useRef([]);
  const coverageRef = useRef(0);

  const handleScan = (tickAmount) => {
      if (coverageRef.current < 1) {
          coverageRef.current = Math.min(1, coverageRef.current + tickAmount);
          updateCoverage(coverageRef.current);
      }
  };

  const handleEnter = () => {
    setExiting(true);
    setTimeout(() => { startSimulation(); }, 2500); 
  };

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#020408', position: 'relative', overflow: 'hidden' }}>
      <Canvas shadows gl={{ antialias: false, stencil: false, depth: true }}>
        <color attach="background" args={['#020408']} />
        <fog attach="fog" args={['#020408', 40, 120]} />
        <PerspectiveCamera makeDefault position={[0, 20, 60]} fov={35} />
        <Stars radius={120} depth={60} count={3000} factor={4} saturation={0} fade speed={1.5} />
        <ambientLight intensity={0.4} />
        <pointLight position={[0, 30, 0]} intensity={2} color="#00d4ff" />
        <spotLight position={[30, 50, 30]} angle={0.3} penumbra={1} intensity={1} color="#0088ff" castShadow />
        <SwarmGrid />
        <DroneSwarm onScan={handleScan} dronePositionsRef={dronePositionsRef} />
        <TransitionDrones exiting={exiting} />
        <SpeedLines exiting={exiting} />
        <EffectComposer disableNormalPass>
            <Bloom intensity={exiting ? 2.5 : 1.8} luminanceThreshold={0.1} luminanceSmoothing={0.9} />
            <Noise opacity={0.08} />
            <Vignette eskil={false} offset={0.15} darkness={1.15} />
            <ChromaticAberration offset={exiting ? [0.008, 0.008] : [0.0015, 0.0015]} />
        </EffectComposer>
        <CameraController hover={titleHover} exiting={exiting} />
      </Canvas>
      <HeroOverlay 
        seq={seq} 
        coverage={currentCoverage} 
        engine={{ dronePositionsRef }}
        onEnter={handleEnter}
        onTitleHover={setTitleHover}
        exiting={exiting}
      />
      {exiting && (
          <div style={{ 
              position: 'fixed', inset: 0, zIndex: 9999, background: '#fff', 
              animation: 'flash-transition 1.5s forwards cubic-bezier(1,0,0,1)',
              animationDelay: '0.8s',
              animationFillMode: 'backwards',
              opacity: 0, pointerEvents: 'none'
          }} />
      )}
      <style>{`
          @keyframes flash-transition {
              0% { opacity: 0; transform: scale(1); filter: blur(0px); }
              40% { opacity: 1; transform: scale(1.1); filter: blur(10px); }
              100% { opacity: 1; transform: scale(1.3); filter: blur(40px); }
          }
      `}</style>
    </div>
  );
}

function CameraController({ hover, exiting }) {
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const targetX = hover ? -8 : Math.sin(time * 0.15) * 4;
    const targetZ = exiting ? 10 : (hover ? 50 : 65);
    const targetY = exiting ? 8 : (hover ? 18 : 22);
    const targetFOV = exiting ? 60 : 35;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.03);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.03);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFOV, 0.05);
    state.camera.updateProjectionMatrix();
    state.camera.lookAt(0, 0, 0);
    if (exiting) {
        state.camera.position.x += (Math.random() - 0.5) * 0.2;
        state.camera.position.y += (Math.random() - 0.5) * 0.2;
    }
  });
  return null;
}

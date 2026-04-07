import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Ring } from '@react-three/drei';
import * as THREE from 'three';
import { useWorldStore } from '../../store/worldStore';

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

const DRONE_SCALE = 8.0;
const RING_SCALE = 12.0;

// Trail particles logic
function ExhaustParticles({ particles, color }) {
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const meshRef = useRef();

  useFrame(() => {
    if (!meshRef.current) return;
    particles.forEach((p, i) => {
      dummy.position.copy(p.pos);
      // scale based on life
      const scale = Math.max(0, p.life);
      dummy.scale.setScalar(scale * 0.15);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    
    // update opacity
    const material = meshRef.current.material;
    if (material) {
        // Just keep standard material with color
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, 100]}>
      <sphereGeometry args={[1, 4, 4]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}

function SingleDrone({ id, gltf, i }) {
  const color = DRONE_COLORS[id] || '#ffffff';
  const groupRef = useRef();
  const lightRef = useRef();
  const propsRef = useRef([]);
  const ringRef = useRef();
  
  const [particles, setParticles] = useState(Array.from({length: 100}, () => ({ pos: new THREE.Vector3(0,-1000,0), life: 0 })));
  const pIdx = useRef(0);

  const clone = useMemo(() => {
    const cloned = gltf.scene.clone();
    propsRef.current = [];
    cloned.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
      if (node.name.toLowerCase().includes('prop') || node.name.toLowerCase().includes('rotor')) {
        propsRef.current.push(node);
      }
    });
    return cloned;
  }, [gltf]);

  const prevPos = useRef(new THREE.Vector3(0, 0, 0));
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const fallSpeed = useRef(0);
  const opacity = useRef(1);

  useFrame((state, delta) => {
    const droneData = useWorldStore.getState().drones?.[id];
    if (!droneData || !groupRef.current) return;

    if (!droneData.alive && droneData.active === false && opacity.current <= 0) {
      if (groupRef.current.visible) groupRef.current.visible = false;
      return;
    } else {
      groupRef.current.visible = true;
    }

    const time = state.clock.elapsedTime;
    
    // Scale 80x80 to our 3D world coords
    // Let's assume theaterMap is 640x640 (scale factor 8)
    // To match TheaterMap coordinates:
    // (x - 40) makes center 0. 
    // We will place center at 0,0,0
    let targetX = 0; let targetZ = 0;
    if (droneData.position) {
       targetX = (droneData.position[0] - 40) * 8;
       targetZ = (droneData.position[1] - 40) * 8;
    }

    // Initialize position directly if very first frame
    if (prevPos.current.x === 0 && prevPos.current.z === 0) {
       prevPos.current.set(targetX, 0, targetZ);
       groupRef.current.position.x = targetX;
       groupRef.current.position.z = targetZ;
    }

    if (droneData.alive !== false && droneData.active !== false) {
      // Smooth movement
      const currX = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 5 * delta);
      const currZ = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 5 * delta);
      
      velocity.current.set(currX - prevPos.current.x, 0, currZ - prevPos.current.z);
      
      prevPos.current.set(currX, 0, currZ);
      
      groupRef.current.position.x = currX;
      groupRef.current.position.z = currZ;

      const baseY = 8;
      groupRef.current.position.y = baseY + Math.sin(time * 2 + i) * 1.5;

      // Tilting
      groupRef.current.rotation.z = -velocity.current.x * 0.3;
      groupRef.current.rotation.x = velocity.current.z * 0.3;

      // Props spinning
      propsRef.current.forEach(prop => {
        prop.rotation.y += delta * 25;
      });

      // Point Light Flicker for CRITICAL
      if (droneData.emotional_state === 'CRITICAL' && lightRef.current) {
         lightRef.current.intensity = 0.5 + Math.random() * 1.5;
         groupRef.current.rotation.z += (Math.random() - 0.5) * 0.2;
         groupRef.current.rotation.x += (Math.random() - 0.5) * 0.2;
      } else if (lightRef.current) {
         lightRef.current.intensity = 1.5;
      }

      // Exhaust Particle emission
      if (velocity.current.lengthSq() > 0.001 || true) {
         setParticles(prev => {
           const newP = [...prev];
           newP[pIdx.current] = {
             pos: new THREE.Vector3(currX + (Math.random()-0.5), groupRef.current.position.y - 1, currZ + (Math.random()-0.5)),
             life: 1.0
           };
           pIdx.current = (pIdx.current + 1) % 100;
           return newP;
         });
      }

    } else {
      // OFFLINE animation
      fallSpeed.current += delta * 15;
      groupRef.current.position.y -= fallSpeed.current * delta;
      
      // Stop props
      propsRef.current.forEach(prop => {
        prop.rotation.y += delta * 2; // slow down
      });

      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, Math.PI / 4, delta * 2);
      groupRef.current.rotation.x += delta;

      opacity.current -= delta * 0.33; // Fade out over 3 sec
      if (opacity.current < 0) opacity.current = 0;

      clone.traverse((n) => {
        if (n.isMesh && n.material) {
           n.material.transparent = true;
           n.material.opacity = opacity.current;
        }
      });
      if (lightRef.current) lightRef.current.intensity = opacity.current * 1.5;
      if (ringRef.current) ringRef.current.material.opacity = opacity.current * 0.4;
    }

    // Update Particles life & falling
    setParticles(prev => {
        const next = [...prev];
        let changed = false;
        for (let j=0; j<next.length; j++) {
            if (next[j].life > 0) {
               changed = true;
               next[j].life -= delta; // Fade out over 1s
               next[j].pos.y -= delta * 2;
            }
        }
        return changed ? next : prev;
    });

  });

  return (
    <group>
      <group ref={groupRef} scale={DRONE_SCALE}>
        <primitive object={clone} />
        <pointLight ref={lightRef} color={color} intensity={1.5} distance={20} position={[0, -1, 0]} />
      </group>
      
      {/* Ground Ring */}
      <Ring ref={ringRef} args={[RING_SCALE, RING_SCALE * 1.1, 32]} rotation={[-Math.PI / 2, 0, 0]} position={[prevPos.current.x, 0.1, prevPos.current.z]}>
        <meshBasicMaterial color={color} transparent opacity={0.4} />
      </Ring>

      <ExhaustParticles particles={particles} color={color} />
    </group>
  );
}

export default function DroneRenderer3D() {
  const gltf = useGLTF('/models/drone.glb');
  const dronesState = useWorldStore(s => s.drones);

  if (!dronesState || Object.keys(dronesState).length === 0) return null;

  return (
    <group>
      {Object.keys(DRONE_COLORS).map((id, i) => (
        <SingleDrone key={id} id={id} gltf={gltf} i={i} />
      ))}
    </group>
  );
}

useGLTF.preload('/models/drone.glb');

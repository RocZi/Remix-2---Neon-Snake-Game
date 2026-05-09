/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Float, Sphere, Box, Cylinder } from '@react-three/drei';
import * as THREE from 'three';
import { WORLD_SIZE } from '../shared/types';

type CharacterType = 'mario' | 'sonic' | 'tom' | 'jet';

interface Character {
  id: string;
  type: CharacterType;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  state: 'normal' | 'reaction';
  reactionTimer: number;
}

export function GuestCharacters() {
  const [characters, setCharacters] = useState<Character[]>(() => [
    {
      id: 'mario',
      type: 'mario',
      position: new THREE.Vector3(-20, -20, 1),
      velocity: new THREE.Vector3(5, 5, 0),
      state: 'normal',
      reactionTimer: 0,
    },
    {
      id: 'sonic',
      type: 'sonic',
      position: new THREE.Vector3(20, 20, 1),
      velocity: new THREE.Vector3(-15, 5, 0),
      state: 'normal',
      reactionTimer: 0,
    },
    {
      id: 'tom',
      type: 'tom',
      position: new THREE.Vector3(-40, 40, 1),
      velocity: new THREE.Vector3(10, 0, 0),
      state: 'normal',
      reactionTimer: 0,
    },
    {
      id: 'jet',
      type: 'jet',
      position: new THREE.Vector3(0, 0, 10),
      velocity: new THREE.Vector3(20, 20, 0),
      state: 'normal',
      reactionTimer: 0,
    },
  ]);

  // Expose trigger to window
  useEffect(() => {
    (window as any).triggerGuestReaction = (type: CharacterType) => {
      setCharacters(prev => prev.map(c => {
        if (c.type === type && c.state === 'normal') {
          return { ...c, state: 'reaction', reactionTimer: 3000 };
        }
        return c;
      }));
    };
  }, []);

  useFrame((state, delta) => {
    const boundary = WORLD_SIZE / 2 - 5;
    
    setCharacters(prev => prev.map(c => {
      const nextPos = c.position.clone().add(c.velocity.clone().multiplyScalar(delta));
      
      // Bounce off walls
      let nextVel = c.velocity.clone();
      if (nextPos.x > boundary || nextPos.x < -boundary) nextVel.x *= -1;
      if (nextPos.y > boundary || nextPos.y < -boundary) nextVel.y *= -1;
      
      // Keep certain height
      if (c.type === 'jet') {
          nextPos.z = 10 + Math.sin(state.clock.elapsedTime) * 5;
      } else {
          nextPos.z = 1;
      }

      // Update timer
      let nextState = c.state;
      let nextTimer = c.reactionTimer;
      if (c.state === 'reaction') {
        nextTimer -= delta * 1000;
        if (nextTimer <= 0) {
          nextState = 'normal';
          nextTimer = 0;
        }
      }

      return {
        ...c,
        position: nextPos,
        velocity: nextVel,
        state: nextState,
        reactionTimer: nextTimer,
      };
    }));

    // Collision check with local snake is handled in GameScene for simplicity
    // by reading these positions from window
    (window as any).guestPositions = characters.map(c => ({ 
        type: c.type, 
        x: c.position.x, 
        y: c.position.y,
        z: c.position.z 
    }));
  });

  return (
    <>
      {characters.map(c => (
        <CharacterModel key={c.id} character={c} />
      ))}
    </>
  );
}

function CharacterModel({ character }: { character: Character }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    
    if (character.state === 'reaction') {
      if (character.type === 'tom') {
        // Tom Cruise stunt: backflip
        groupRef.current.rotation.x += 10 * 0.016;
      } else if (character.type === 'sonic') {
        // Sonic shocked: jitter
        groupRef.current.position.x += (Math.random() - 0.5) * 0.5;
      } else if (character.type === 'jet') {
          // Jet shooting missiles effect is handled by a separate component or particles
      }
    } else {
      // Normal rotation: look in direction of velocity
      const angle = Math.atan2(character.velocity.y, character.velocity.x);
      groupRef.current.rotation.z = angle;
      groupRef.current.rotation.x = 0;
    }
  });

  return (
    <group position={character.position} ref={groupRef}>
      {character.type === 'mario' && <MarioModel state={character.state} />}
      {character.type === 'sonic' && <SonicModel state={character.state} />}
      {character.type === 'tom' && <TomModel state={character.state} />}
      {character.type === 'jet' && <JetModel state={character.state} />}
    </group>
  );
}

function MarioModel({ state }: { state: 'normal' | 'reaction' }) {
  return (
    <Float speed={5} rotationIntensity={0.5} floatIntensity={0.5}>
      <group>
        {/* Red body */}
        <Box args={[1.5, 1.5, 1.5]}>
          <meshStandardMaterial color={state === 'reaction' ? "#8B4513" : "#ff0000"} />
        </Box>
        {/* Head */}
        <Box position={[0, 0, 1.2]} args={[1, 1, 1]}>
            <meshStandardMaterial color="#fcd34d" />
        </Box>
        {/* Raccoon tail if reaction */}
        {state === 'reaction' && (
            <Cylinder position={[-1, 0, 0]} rotation={[0, 0, Math.PI / 2]} args={[0.3, 0.1, 1]}>
                <meshStandardMaterial color="#8B4513" />
            </Cylinder>
        )}
        <Html center position={[0, 0, 2]}>
          <div className="text-white font-bold bg-black/50 px-2 rounded whitespace-nowrap">
            {state === 'reaction' ? 'RACCOON MARIO!' : 'MARIO'}
          </div>
        </Html>
      </group>
    </Float>
  );
}

function SonicModel({ state }: { state: 'normal' | 'reaction' }) {
  return (
    <Float speed={10} rotationIntensity={0.2} floatIntensity={0.2}>
      <group>
        <Sphere args={[1, 16, 16]}>
          <meshStandardMaterial color={state === 'reaction' ? "#4444ff" : "#0000ff"} />
        </Sphere>
        {state === 'reaction' && <SonicRings />}
        <Html center position={[0, 0, 2]}>
          <div className="text-white font-bold bg-black/50 px-2 rounded whitespace-nowrap">
            {state === 'reaction' ? 'Ouch! My Rings!' : 'SONIC'}
          </div>
        </Html>
      </group>
    </Float>
  );
}

function SonicRings() {
    const ringsRef = useRef<THREE.Points>(null);
    const ringData = useMemo(() => {
        const count = 10;
        const positions = new Float32Array(count * 3);
        const velocities = [];
        for (let i = 0; i < count; i++) {
            velocities.push({
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                vz: Math.random() * 5
            });
        }
        return { positions, velocities };
    }, []);

    useFrame((_state, delta) => {
        if (!ringsRef.current) return;
        const pos = ringsRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < ringData.velocities.length; i++) {
            pos[i * 3] += ringData.velocities[i].vx * delta;
            pos[i * 3 + 1] += ringData.velocities[i].vy * delta;
            pos[i * 3 + 2] += ringData.velocities[i].vz * delta;
        }
        ringsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={ringsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={10}
                    array={new Float32Array(30)}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial size={0.5} color="gold" />
        </points>
    );
}

function TomModel({ state }: { state: 'normal' | 'reaction' }) {
  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <group>
        <Box args={[1, 1, 2]}>
          <meshStandardMaterial color="#ffffff" />
        </Box>
        <Html center position={[0, 0, 2.5]}>
          <div className="text-white font-bold bg-black/50 px-2 rounded whitespace-nowrap">
            {state === 'reaction' ? 'HAHA! BEST STUNT!' : 'TOM CRUISE'}
          </div>
        </Html>
      </group>
    </Float>
  );
}

function JetModel({ state }: { state: 'normal' | 'reaction' }) {
  const missileGroupRef = useRef<THREE.Group>(null);
  
  return (
    <group>
        <Float speed={5} rotationIntensity={1} floatIntensity={1}>
            <group rotation={[Math.PI / 2, 0, 0]}>
                {/* Body */}
                <Cylinder args={[0.5, 0.5, 4, 8]} />
                {/* Wings */}
                <Box position={[0, 0, 0]} args={[4, 0.1, 1]} />
                {/* Tail */}
                <Box position={[0, 1.5, 0]} args={[1.5, 0.1, 0.5]} />
                <meshStandardMaterial color="#888888" />
            </group>
        </Float>
        {state === 'reaction' && <JetMissiles />}
        <Html center position={[0, 0, 3]}>
          <div className="text-white font-bold bg-black/50 px-2 rounded whitespace-nowrap">
            {state === 'reaction' ? 'FOX TWO! MISSILES AWAY!' : 'F-14 JET'}
          </div>
        </Html>
    </group>
  );
}

function JetMissiles() {
    const [missiles, setMissiles] = useState<{id: number, pos: THREE.Vector3, vel: THREE.Vector3}[]>([]);
    const lastFire = useRef(0);

    useFrame((state, delta) => {
        if (state.clock.elapsedTime - lastFire.current > 0.2 && missiles.length < 5) {
            setMissiles(prev => [...prev, {
                id: Math.random(),
                pos: new THREE.Vector3(0, 0, 0),
                vel: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, -20)
            }]);
            lastFire.current = state.clock.elapsedTime;
        }

        setMissiles(prev => prev.map(m => ({
            ...m,
            pos: m.pos.clone().add(m.vel.clone().multiplyScalar(delta))
        })).filter(m => m.pos.length() < 50));
    });

    return (
        <group>
            {missiles.map(m => (
                <Sphere key={m.id} position={m.pos} args={[0.2, 8, 8]}>
                    <meshStandardMaterial color="orange" emissive="red" emissiveIntensity={5} />
                </Sphere>
            ))}
        </group>
    );
}

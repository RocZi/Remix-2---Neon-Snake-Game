/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const COMIC_WORDS = ['POW', 'BAM', 'WHAM', 'BOOM', 'ZAP', 'WOW', 'BANG', 'CRUNCH'];
const COMIC_COLORS = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ff8800'];

interface Effect {
  id: string;
  x: number;
  y: number;
  word: string;
  color: string;
  startTime: number;
}

export function EffectsManager() {
  const [effects, setEffects] = useState<Effect[]>([]);
  const nextId = useRef(0);

  // Expose trigger function to window for easy access from GameScene
  // In a real app we might use a separate store or event emitter
  useMemo(() => {
    (window as any).triggerCollectEffect = (x: number, y: number) => {
      const effect: Effect = {
        id: `effect-${nextId.current++}`,
        x,
        y,
        word: COMIC_WORDS[Math.floor(Math.random() * COMIC_WORDS.length)],
        color: COMIC_COLORS[Math.floor(Math.random() * COMIC_COLORS.length)],
        startTime: Date.now(),
      };
      setEffects(prev => [...prev, effect]);
    };
  }, []);

  useFrame(() => {
    const now = Date.now();
    setEffects(prev => prev.filter(e => now - e.startTime < 1000));
  });

  return (
    <>
      {effects.map(effect => (
        <group key={effect.id} position={[effect.x, effect.y, 1]}>
          <Explosion color={effect.color} startTime={effect.startTime} />
          <ComicText word={effect.word} color={effect.color} startTime={effect.startTime} />
        </group>
      ))}
    </>
  );
}

function Explosion({ color, startTime }: { color: string, startTime: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo(() => {
    const count = 12;
    const data = [];
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        data.push({
            angle,
            speed: 0.1 + Math.random() * 0.2,
        });
    }
    return data;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(() => {
    if (!meshRef.current) return;
    const elapsed = Date.now() - startTime;
    const age = elapsed / 1000; // 0 to 1 over 1s
    
    particles.forEach((p, i) => {
      const dist = p.speed * elapsed * 0.5;
      dummy.position.set(Math.cos(p.angle) * dist, Math.sin(p.angle) * dist, 0);
      dummy.scale.setScalar(Math.max(0.001, (1 - age) * 0.8));
      dummy.updateMatrix();
      meshRef.current?.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, particles.length]}>
      <sphereGeometry args={[0.3, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} toneMapped={false} />
    </instancedMesh>
  );
}

function ComicText({ word, color, startTime }: { word: string; color: string; startTime: number }) {
  const [offset, setOffset] = useState({ x: 0, y: 0, scale: 0, opacity: 1 });

  useFrame(() => {
    const elapsed = Date.now() - startTime;
    const progress = elapsed / 1000;
    
    if (progress < 0.2) {
      // Pop in
      const p = progress / 0.2;
      setOffset({
        x: (Math.random() - 0.5) * 2 * p,
        y: p * 2,
        scale: 1 + Math.sin(p * Math.PI) * 0.5,
        opacity: 1
      });
    } else {
      // Float up and fade
      const p = (progress - 0.2) / 0.8;
      setOffset({
        x: 0,
        y: 2 + p * 5,
        scale: 1.5 - p * 0.5,
        opacity: 1 - p
      });
    }
  });

  return (
    <Html center zIndexRange={[100, 200]}>
      <div
        style={{
          transform: `translate(${offset.x}px, ${-offset.y * 20}px) scale(${offset.scale}) rotate(${(Math.random() - 0.5) * 30}deg)`,
          opacity: offset.opacity,
          color: 'white',
          fontWeight: '900',
          fontSize: '2rem',
          textShadow: `
            -3px -3px 0 ${color},
            3px -3px 0 ${color},
            -3px 3px 0 ${color},
            3px 3px 0 ${color},
            5px 5px 0 black
          `,
          fontFamily: 'system-ui, sans-serif',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          userSelect: 'none',
          transition: 'none'
        }}
        className="select-none"
      >
        {word}
      </div>
    </Html>
  );
}

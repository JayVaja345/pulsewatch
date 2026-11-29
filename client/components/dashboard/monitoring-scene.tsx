
"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  Line,
  Sparkles,
  Stars,
} from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import type { Monitor } from "@/lib/types";

type Props = {
  monitors: Monitor[];
};

function getNodeColor(monitor: Monitor) {
  if (!monitor.isActive) return "#737373";

  switch (monitor.status) {
    case "UP":
      return "#22c55e";
    case "DOWN":
      return "#ef4444";
    case "PENDING":
      return "#eab308";
    default:
      return "#737373";
  }
}

// Generate evenly distributed positions around the core
function generatePositions(count: number): [number, number, number][] {
  if (count === 0) return [];

  return Array.from({ length: count }, (_, index) => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const y = 1 - (index / Math.max(count - 1, 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const angle = goldenAngle * index;

    return [
      Math.cos(angle) * radius * 2.35,
      y * 2.35,
      Math.sin(angle) * radius * 2.35,
    ];
  });
}

function NetworkNode({
  position,
  color,
  index,
}: {
  position: [number, number, number];
  color: string;
  index: number;
}) {
  return (
    <Float
      speed={1 + (index % 4) * 0.15}
      rotationIntensity={0.2}
      floatIntensity={0.18}
    >
      <group position={position}>
        <mesh>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={2}
            roughness={0.2}
          />
        </mesh>

        <mesh>
          <sphereGeometry args={[0.14, 20, 20]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.12}
            depthWrite={false}
          />
        </mesh>
      </group>
    </Float>
  );
}

function Core() {
  const coreRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!coreRef.current) return;

    coreRef.current.rotation.y += delta * 0.16;
    coreRef.current.rotation.x =
      Math.sin(state.clock.elapsedTime * 0.2) * 0.08;
  });

  return (
    <group ref={coreRef}>
      <mesh>
        <icosahedronGeometry args={[0.72, 2]} />
        <meshStandardMaterial
          color="#071b12"
          emissive="#16a34a"
          emissiveIntensity={0.65}
          metalness={0.85}
          roughness={0.2}
          wireframe
        />
      </mesh>

      <mesh>
        <icosahedronGeometry args={[0.48, 2]} />
        <meshPhysicalMaterial
          color="#0c2618"
          emissive="#22c55e"
          emissiveIntensity={0.8}
          metalness={0.8}
          roughness={0.15}
          transparent
          opacity={0.8}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[0.19, 32, 32]} />
        <meshBasicMaterial color="#86efac" />
      </mesh>
    </group>
  );
}

function OrbitalRings() {
  const ringOne = useRef<THREE.Mesh>(null);
  const ringTwo = useRef<THREE.Mesh>(null);
  const ringThree = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ringOne.current) ringOne.current.rotation.z += delta * 0.12;
    if (ringTwo.current) ringTwo.current.rotation.x += delta * 0.08;
    if (ringThree.current) ringThree.current.rotation.y -= delta * 0.1;
  });

  return (
    <>
      <mesh ref={ringOne} rotation={[0.7, 0.3, 0]}>
        <torusGeometry args={[1.15, 0.009, 12, 120]} />
        <meshBasicMaterial color="#22c55e" transparent opacity={0.65} />
      </mesh>

      <mesh ref={ringTwo} rotation={[1.2, 0.2, 0.7]}>
        <torusGeometry args={[1.55, 0.006, 12, 120]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.35} />
      </mesh>

      <mesh ref={ringThree} rotation={[0.2, 1, 0.3]}>
        <torusGeometry args={[1.9, 0.004, 12, 120]} />
        <meshBasicMaterial color="#166534" transparent opacity={0.5} />
      </mesh>
    </>
  );
}

function Network({ monitors }: Props) {
  const group = useRef<THREE.Group>(null);

  const positions = useMemo(
    () => generatePositions(monitors.length),
    [monitors.length]
  );

  useFrame((state, delta) => {
    if (!group.current) return;

    group.current.rotation.y += delta * 0.035;
    group.current.rotation.x =
      Math.sin(state.clock.elapsedTime * 0.15) * 0.035;
  });

  return (
    <group ref={group}>
      <Core />
      <OrbitalRings />

      {monitors.map((monitor, index) => {
        const position = positions[index];
        const color = getNodeColor(monitor);

        return (
          <group key={monitor.id}>
            <Line
              points={[[0, 0, 0], position]}
              color={color}
              transparent
              opacity={0.32}
              lineWidth={1}
            />

            <NetworkNode
              position={position}
              color={color}
              index={index}
            />
          </group>
        );
      })}
    </group>
  );
}

export function MonitoringScene({ monitors }: Props) {
  return (
    <div className="relative h-[340px] w-full overflow-hidden bg-[#080d0a] sm:h-[420px]">
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_15%,#080d0a_82%)]" />

      <div className="pointer-events-none absolute left-5 top-5 z-20">
        <p className="caption-5 tracking-widest text-[#86efac]">
          NETWORK TOPOLOGY
        </p>

        <p className="mt-1 text-xs text-[#737d75]">
          LIVE INFRASTRUCTURE
        </p>
      </div>

      <Canvas
        camera={{ position: [0, 0, 8], fov: 42 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.5} />

        <pointLight
          position={[0, 0, 2]}
          color="#22c55e"
          intensity={25}
          distance={8}
        />

        <pointLight
          position={[-4, 3, -2]}
          color="#16a34a"
          intensity={12}
        />

        <Stars
          radius={35}
          depth={30}
          count={250}
          factor={2}
          saturation={0}
          fade
          speed={0.3}
        />

        <Sparkles
          count={55}
          scale={7}
          size={2}
          speed={0.25}
          color="#4ade80"
          opacity={0.55}
        />

        <Network monitors={monitors} />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.35}
            intensity={1.15}
            mipmapBlur
          />
        </EffectComposer>
      </Canvas>

      <div className="pointer-events-none absolute bottom-4 right-5 z-20 caption-5 text-[#6d8172]">
        {monitors.length} NODES / PULSEWATCH
      </div>
    </div>
  );
}

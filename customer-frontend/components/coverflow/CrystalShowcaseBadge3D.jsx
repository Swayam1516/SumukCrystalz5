'use client';

import React, { Component, Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback || null;
    return this.props.children;
  }
}

function getCrystalTint(name = '') {
  const lower = String(name).toLowerCase();
  if (lower.includes('amethyst')) return { color: '#9333ea', emissive: '#581c87' };
  if (lower.includes('rose')) return { color: '#f472b6', emissive: '#9d174d' };
  if (lower.includes('pyrite') || lower.includes('citrine') || lower.includes('tiger')) {
    return { color: '#f59e0b', emissive: '#78350f' };
  }
  if (lower.includes('jade') || lower.includes('emerald')) return { color: '#10b981', emissive: '#064e3b' };
  if (lower.includes('obsidian')) return { color: '#334155', emissive: '#0f172a' };
  return { color: '#e9d5ff', emissive: '#6b21a8' };
}

function FloatingCrystalMesh({ tint }) {
  const groupRef = useRef(null);

  const crystalGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.95, 0);
    g.scale(0.68, 1.48, 0.68);
    g.computeVertexNormals();
    return g;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(t * 2.1) * 0.12;
    groupRef.current.rotation.y = t * 0.65;
    groupRef.current.rotation.z = Math.sin(t * 0.9) * 0.08;
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={crystalGeo} castShadow>
        <meshPhysicalMaterial
          color={tint.color}
          emissive={tint.emissive}
          emissiveIntensity={0.22}
          roughness={0.08}
          metalness={0.05}
          transmission={0.78}
          thickness={1.2}
          ior={1.54}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </mesh>
    </group>
  );
}

/**
 * Lightweight Interactive 3D Crystal Showcase Badge / Stage (React Three Fiber + MeshPhysicalMaterial)
 */
export default function CrystalShowcaseBadge3D({
  productName = 'Natural Quartz',
  mode = 'badge', // 'badge' | 'stage'
}) {
  const tint = useMemo(() => getCrystalTint(productName), [productName]);
  const wrapperClass =
    mode === 'stage'
      ? 'w-full h-full min-h-[240px]'
      : 'w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-[#1C122B]/90 to-[#311A4D]/90 border border-[#D4AF37]/60 shadow-lg backdrop-blur-md';

  return (
    <WebGLErrorBoundary fallback={null}>
      <div className={wrapperClass} aria-hidden="true">
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 3.2], fov: 38 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[3, 4, 3]} intensity={1.8} color="#fff7e6" />
          <pointLight position={[-2.5, -1, 2]} intensity={1.4} color="#d4af37" />
          <pointLight position={[2, -2, -2]} intensity={1.1} color="#a855f7" />
          <Suspense fallback={null}>
            <FloatingCrystalMesh tint={tint} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}


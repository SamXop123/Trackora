/* eslint-disable react-hooks/immutability -- R3F scene state is intentionally updated imperatively outside React rendering. */
"use client";

import { Line, useCursor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type Activity = {
  app: string;
  time: string;
  duration: string;
  detail: string;
  color: string;
  angle: number;
  radius: number;
  track: number;
};

export type ObservatoryMotion = {
  scroll: MutableRefObject<number>;
  chapter: MutableRefObject<number>;
  pointer: MutableRefObject<{ x: number; y: number }>;
  invalidate: MutableRefObject<(() => void) | null>;
  activeUntil: MutableRefObject<number>;
};

const ACTIVITIES: Activity[] = [
  {
    app: "VS Code",
    time: "09:02",
    duration: "1h 46m",
    detail: "Focused development session",
    color: "#4f91ff",
    angle: -2.42,
    radius: 3.78,
    track: 0,
  },
  {
    app: "Brave",
    time: "10:41",
    duration: "38m",
    detail: "Documentation and research",
    color: "#ff7a45",
    angle: -1.56,
    radius: 3.1,
    track: 1,
  },
  {
    app: "Terminal",
    time: "11:17",
    duration: "24m",
    detail: "Build and system activity",
    color: "#31d6a4",
    angle: -0.93,
    radius: 3.78,
    track: 0,
  },
  {
    app: "Spotify",
    time: "12:58",
    duration: "52m",
    detail: "Music while away from focus work",
    color: "#45dc75",
    angle: -0.12,
    radius: 2.48,
    track: 2,
  },
  {
    app: "VS Code",
    time: "15:20",
    duration: "2h 03m",
    detail: "Longest focus block today",
    color: "#4f91ff",
    angle: 1.02,
    radius: 3.1,
    track: 1,
  },
  {
    app: "Discord",
    time: "17:45",
    duration: "31m",
    detail: "Communication and review",
    color: "#8c7cff",
    angle: 2.18,
    radius: 3.78,
    track: 0,
  },
];

const SESSION_ARCS = [
  { radius: 3.78, start: -2.84, end: -2.24, color: "#4f91ff" },
  { radius: 3.78, start: -2.12, end: -1.74, color: "#2f74f5" },
  { radius: 3.78, start: -1.56, end: -1.22, color: "#ff7a45" },
  { radius: 3.78, start: -1.08, end: -0.71, color: "#31d6a4" },
  { radius: 3.78, start: -0.56, end: -0.08, color: "#4f91ff" },
  { radius: 3.78, start: 0.08, end: 0.42, color: "#8c7cff" },
  { radius: 3.78, start: 0.56, end: 1.31, color: "#4f91ff" },
  { radius: 3.78, start: 1.48, end: 1.8, color: "#ff7a45" },
  { radius: 3.78, start: 1.96, end: 2.36, color: "#8c7cff" },
  { radius: 3.78, start: 2.52, end: 2.82, color: "#31d6a4" },
  { radius: 3.1, start: -2.65, end: -1.96, color: "#4f91ff" },
  { radius: 3.1, start: -1.76, end: -1.32, color: "#ff7a45" },
  { radius: 3.1, start: -1.12, end: -0.48, color: "#31d6a4" },
  { radius: 3.1, start: -0.28, end: 0.31, color: "#4f91ff" },
  { radius: 3.1, start: 0.55, end: 1.23, color: "#4f91ff" },
  { radius: 3.1, start: 1.48, end: 1.95, color: "#8c7cff" },
  { radius: 3.1, start: 2.14, end: 2.64, color: "#ff7a45" },
  { radius: 2.48, start: -2.48, end: -1.82, color: "#31d6a4" },
  { radius: 2.48, start: -1.56, end: -0.86, color: "#4f91ff" },
  { radius: 2.48, start: -0.62, end: 0.2, color: "#45dc75" },
  { radius: 2.48, start: 0.48, end: 1.18, color: "#4f91ff" },
  { radius: 2.48, start: 1.46, end: 2.34, color: "#8c7cff" },
];

function circlePoints(radius: number, segments = 160): THREE.Vector3[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = (index / segments) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  });
}

function arcPoints(radius: number, start: number, end: number, segments = 28): THREE.Vector3[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = THREE.MathUtils.lerp(start, end, index / segments);
    return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.025);
  });
}

function SessionArc({ radius, start, end, color }: (typeof SESSION_ARCS)[number]) {
  const points = useMemo(() => arcPoints(radius, start, end), [radius, start, end]);

  return (
    <group>
      <Line points={points} color={color} lineWidth={7} transparent opacity={0.055} toneMapped={false} />
      <Line points={points} color={color} lineWidth={2.25} transparent opacity={0.9} toneMapped={false} />
    </group>
  );
}

function TimeTicks() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const transform = new THREE.Object3D();
    for (let index = 0; index < 24; index += 1) {
      const angle = (index / 24) * Math.PI * 2;
      transform.position.set(Math.cos(angle) * 4.2, Math.sin(angle) * 4.2, 0);
      transform.rotation.set(0, 0, angle);
      const isMajor = index % 3 === 0;
      transform.scale.set(isMajor ? 1.65 : 0.85, 1, 1);
      transform.updateMatrix();
      mesh.current.setMatrixAt(index, transform.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 24]}>
      <boxGeometry args={[0.1, 0.012, 0.018]} />
      <meshBasicMaterial color="#86a6ce" transparent opacity={0.52} toneMapped={false} />
    </instancedMesh>
  );
}

function ActivitySignal({
  activity,
  onHover,
  motion,
}: {
  activity: Activity;
  onHover: (activity: Activity | null) => void;
  motion: ObservatoryMotion;
}) {
  const [hovered, setHovered] = useState(false);
  const marker = useRef<THREE.Mesh>(null);
  const markerMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);
  const haloMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const visual = useRef({ markerScale: 1, haloScale: 1.75, intensity: 3.1, opacity: 0.28 });
  useCursor(hovered, "pointer", "default");

  const position = useMemo<[number, number, number]>(() => [
    Math.cos(activity.angle) * activity.radius,
    Math.sin(activity.angle) * activity.radius,
    0.12,
  ], [activity]);

  useFrame((_, delta) => {
    const target = hovered
      ? { markerScale: 1.16, haloScale: 2.45, intensity: 5.2, opacity: 0.78 }
      : { markerScale: 1, haloScale: 1.75, intensity: 3.1, opacity: 0.28 };
    const previous = { ...visual.current };
    visual.current.markerScale = THREE.MathUtils.damp(visual.current.markerScale, target.markerScale, 12, delta);
    visual.current.haloScale = THREE.MathUtils.damp(visual.current.haloScale, target.haloScale, 10, delta);
    visual.current.intensity = THREE.MathUtils.damp(visual.current.intensity, target.intensity, 10, delta);
    visual.current.opacity = THREE.MathUtils.damp(visual.current.opacity, target.opacity, 10, delta);

    marker.current?.scale.setScalar(visual.current.markerScale);
    halo.current?.scale.setScalar(visual.current.haloScale);
    if (markerMaterial.current) markerMaterial.current.emissiveIntensity = visual.current.intensity;
    if (haloMaterial.current) haloMaterial.current.opacity = visual.current.opacity;

    const settling =
      Math.abs(previous.markerScale - visual.current.markerScale) > 0.001 ||
      Math.abs(previous.haloScale - visual.current.haloScale) > 0.001 ||
      Math.abs(previous.opacity - visual.current.opacity) > 0.001;
    if (settling) motion.invalidate.current?.();
  });

  const setActive = (active: boolean) => {
    setHovered(active);
    onHover(active ? activity : null);
    motion.activeUntil.current = performance.now() + 520;
    motion.invalidate.current?.();
  };

  return (
    <group position={position}>
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          setActive(true);
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          setActive(false);
        }}
        onClick={(event) => {
          event.stopPropagation();
          setActive(true);
        }}
      >
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={marker}>
        <sphereGeometry args={[0.105, 20, 20]} />
        <meshStandardMaterial
          ref={markerMaterial}
          color={activity.color}
          emissive={activity.color}
          emissiveIntensity={3.1}
          roughness={0.24}
          metalness={0.2}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={halo} scale={1.75}>
        <ringGeometry args={[0.12, 0.145, 28]} />
        <meshBasicMaterial ref={haloMaterial} color={activity.color} transparent opacity={0.28} toneMapped={false} />
      </mesh>
    </group>
  );
}

function DataField({ compact }: { compact: boolean }) {
  const positions = useMemo(() => {
    let seed = 8173;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = compact ? 96 : 240;
    const values = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 2.6 + random() * 4.6;
      const angle = random() * Math.PI * 2;
      values[index * 3] = Math.cos(angle) * radius;
      values[index * 3 + 1] = Math.sin(angle) * radius * 0.72;
      values[index * 3 + 2] = (random() - 0.5) * 2.8;
    }
    return values;
  }, [compact]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#70a8e8" size={0.018} transparent opacity={0.4} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function ChapterStructures({ motion }: { motion: ObservatoryMotion }) {
  const capture = useRef<THREE.Group>(null);
  const boundary = useRef<THREE.Group>(null);
  const boundaryMaterial = useRef<THREE.MeshPhysicalMaterial>(null);
  const architecture = useRef<THREE.Group>(null);
  const architectureMaterials = useRef<THREE.MeshPhysicalMaterial[]>([]);

  const streamLines = useMemo(() => [
    [new THREE.Vector3(-7, 2.2, -0.5), new THREE.Vector3(-3.8, 1.4, 0), new THREE.Vector3(-2.2, 0.8, 0.1)],
    [new THREE.Vector3(-7, 0.6, 0.3), new THREE.Vector3(-4.2, 0.2, 0), new THREE.Vector3(-2.35, 0.15, 0.1)],
    [new THREE.Vector3(-7, -1.2, -0.2), new THREE.Vector3(-4, -0.8, 0), new THREE.Vector3(-2.3, -0.55, 0.1)],
  ], []);

  useFrame(() => {
    const chapter = motion.chapter.current;
    const captureAmount = THREE.MathUtils.smoothstep(chapter, 0.7, 1.25) * (1 - THREE.MathUtils.smoothstep(chapter, 1.75, 2.15));
    const privacyAmount = THREE.MathUtils.smoothstep(chapter, 3.65, 4.2) * (1 - THREE.MathUtils.smoothstep(chapter, 4.9, 5.3));
    const architectureAmount = THREE.MathUtils.smoothstep(chapter, 4.75, 5.2) * (1 - THREE.MathUtils.smoothstep(chapter, 5.9, 6.3));

    if (capture.current) {
      capture.current.visible = captureAmount > 0.01;
      capture.current.position.x = THREE.MathUtils.lerp(-1.1, 0.2, captureAmount);
    }
    if (boundary.current && boundaryMaterial.current) {
      boundary.current.visible = privacyAmount > 0.01;
      boundary.current.scale.setScalar(THREE.MathUtils.lerp(0.7, 1, privacyAmount));
      boundary.current.rotation.y = chapter * 0.08;
      boundaryMaterial.current.opacity = privacyAmount * 0.1;
    }
    if (architecture.current) {
      architecture.current.visible = architectureAmount > 0.01;
      architecture.current.rotation.x = 0.62;
      architecture.current.rotation.z = -0.42 + chapter * 0.025;
      architectureMaterials.current.forEach((material, index) => {
        if (material) material.opacity = architectureAmount * (0.08 + index * 0.02);
      });
    }
  });

  const layerColors = ["#48a4ff", "#29d7ff", "#31d6a4", "#8c7cff", "#d6edff"];

  return (
    <>
      <group ref={capture} visible={false} position={[-1.1, 0, -0.5]}>
        {streamLines.map((points, index) => (
          <Line key={index} points={points} color={layerColors[index]} lineWidth={1.1} transparent opacity={0.26} dashed dashSize={0.12} gapSize={0.18} />
        ))}
        {streamLines.map((points, index) => (
          <mesh key={`signal-${index}`} position={points[1]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshBasicMaterial color={layerColors[index]} toneMapped={false} />
          </mesh>
        ))}
      </group>

      <group ref={boundary} visible={false} position={[1.8, 0, -0.7]}>
        <mesh>
          <sphereGeometry args={[3.35, 64, 32]} />
          <meshPhysicalMaterial
            ref={boundaryMaterial}
            color="#1e91d3"
            transparent
            opacity={0}
            roughness={0.18}
            metalness={0.2}
            clearcoat={1}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>
        <Line points={circlePoints(3.38)} color="#3ac8ff" lineWidth={1} transparent opacity={0.25} />
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Line points={circlePoints(3.38)} color="#287eb7" lineWidth={0.7} transparent opacity={0.18} />
        </group>
      </group>

      <group ref={architecture} visible={false} position={[1.8, -0.25, -0.5]}>
        {layerColors.map((color, index) => (
          <mesh key={color} position={[0, 0, (index - 2) * 0.66]}>
            <cylinderGeometry args={[2.45 - index * 0.12, 2.45 - index * 0.12, 0.08, 64]} />
            <meshPhysicalMaterial
              ref={(material) => {
                if (material) architectureMaterials.current[index] = material;
              }}
              color={color}
              transparent
              opacity={0}
              roughness={0.24}
              metalness={0.42}
              clearcoat={0.8}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

function OrbitalAssembly({ motion, onHover, quality }: { motion: ObservatoryMotion; onHover: (activity: Activity | null) => void; quality: "full" | "compact" }) {
  const assembly = useRef<THREE.Group>(null);
  const dial = useRef<THREE.Group>(null);
  const current = useRef({ scroll: 0, chapter: 0, x: 0, y: 0 });
  const { camera, invalidate, viewport } = useThree();

  useEffect(() => {
    motion.invalidate.current = invalidate;
    motion.activeUntil.current = performance.now() + 3200;
    invalidate();
    return () => {
      motion.invalidate.current = null;
    };
  }, [invalidate, motion]);

  useFrame((state, delta) => {
    if (!assembly.current || !dial.current) return;

    const targetScroll = motion.scroll.current;
    const targetChapter = motion.chapter.current;
    const targetPointer = motion.pointer.current;
    const previous = { ...current.current };

    current.current.scroll = THREE.MathUtils.damp(current.current.scroll, targetScroll, 4.4, delta);
    current.current.chapter = THREE.MathUtils.damp(current.current.chapter, targetChapter, 3, delta);
    current.current.x = THREE.MathUtils.damp(current.current.x, targetPointer.x, 6.2, delta);
    current.current.y = THREE.MathUtils.damp(current.current.y, targetPointer.y, 6.2, delta);

    const compact = viewport.width < 6.8;
    const scroll = current.current.scroll;
    const chapter = current.current.chapter;
    const chapterIndex = Math.min(6, Math.floor(chapter));
    const chapterMix = chapter - chapterIndex;
    const chapterPositions = compact
      ? [0.25, 0.1, 0, 0.2, 0, 0, 0]
      : [2.05, 2.45, 0.6, -2.2, 2.2, 1.6, 0.2];
    const chapterY = compact
      ? [-0.55, -0.45, -0.15, -0.25, -0.2, -0.1, -0.05]
      : [-0.2, -0.1, 0.12, -0.3, 0, -0.12, -0.05];
    const chapterScale = compact
      ? [0.72, 0.66, 0.58, 0.6, 0.52, 0.58, 0.48]
      : [1, 0.88, 0.78, 0.74, 0.67, 0.72, 0.58];
    const nextIndex = Math.min(6, chapterIndex + 1);

    assembly.current.position.x = THREE.MathUtils.lerp(chapterPositions[chapterIndex], chapterPositions[nextIndex], chapterMix);
    assembly.current.position.y = THREE.MathUtils.lerp(chapterY[chapterIndex], chapterY[nextIndex], chapterMix);
    assembly.current.rotation.x = 0.67 + current.current.y * 0.075 + scroll * 0.16 + Math.min(chapter, 2) * 0.07;
    assembly.current.rotation.y = -0.24 + current.current.x * 0.09 - scroll * 0.34 + chapter * 0.055;
    assembly.current.rotation.z = -0.2 + scroll * 0.42 + chapter * 0.08;
    assembly.current.scale.setScalar(THREE.MathUtils.lerp(chapterScale[chapterIndex], chapterScale[nextIndex], chapterMix));

    camera.position.x = current.current.x * 0.15;
    camera.position.y = 0.15 - current.current.y * 0.12 - scroll * 0.16;
    camera.position.z = THREE.MathUtils.lerp(9.4, 7.65, Math.min(1, scroll)) + Math.max(0, chapter - 1) * 0.12;
    camera.lookAt(0.45, 0, 0);

    const now = performance.now();
    const ambientActive = now < motion.activeUntil.current;
    if (ambientActive) {
      dial.current.rotation.z += delta * 0.026;
    }

    const changed =
      Math.abs(previous.scroll - current.current.scroll) > 0.0002 ||
      Math.abs(previous.chapter - current.current.chapter) > 0.0002 ||
      Math.abs(previous.x - current.current.x) > 0.0002 ||
      Math.abs(previous.y - current.current.y) > 0.0002;

    if (changed || ambientActive) invalidate();
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(1.05, 1.22, scroll);
  });

  const ringSegments = quality === "compact" ? 96 : 160;
  const ringOne = useMemo(() => circlePoints(3.78, ringSegments), [ringSegments]);
  const ringTwo = useMemo(() => circlePoints(3.1, ringSegments), [ringSegments]);
  const ringThree = useMemo(() => circlePoints(2.48, ringSegments), [ringSegments]);
  const outerRing = useMemo(() => circlePoints(4.62, ringSegments), [ringSegments]);
  const visibleArcs = quality === "compact" ? SESSION_ARCS.filter((_, index) => index % 2 === 0) : SESSION_ARCS;
  const visibleActivities = quality === "compact" ? ACTIVITIES.filter((_, index) => index % 2 === 0) : ACTIVITIES;

  return (
    <group ref={assembly}>
      <DataField compact={quality === "compact"} />
      <group ref={dial}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.12]}>
          <cylinderGeometry args={[2.14, 2.14, 0.055, 96]} />
          <meshPhysicalMaterial
            color="#0a3157"
            transparent
            opacity={0.1}
            roughness={0.24}
            metalness={0.55}
            clearcoat={0.8}
            depthWrite={false}
          />
        </mesh>

        <Line points={outerRing} color="#47749d" lineWidth={0.65} transparent opacity={0.28} />
        <Line points={ringOne} color="#6e9fc8" lineWidth={0.8} transparent opacity={0.24} />
        <Line points={ringTwo} color="#416f9c" lineWidth={0.7} transparent opacity={0.2} />
        <Line points={ringThree} color="#426a91" lineWidth={0.7} transparent opacity={0.17} />

        <TimeTicks />
        {visibleArcs.map((arc, index) => <SessionArc key={`${arc.radius}-${index}`} {...arc} />)}
        {visibleActivities.map((activity) => (
          <ActivitySignal key={`${activity.app}-${activity.time}`} activity={activity} onHover={onHover} motion={motion} />
        ))}

        <mesh position={[0, 0, 0.02]}>
          <ringGeometry args={[1.46, 1.49, 96]} />
          <meshBasicMaterial color="#55b8ff" transparent opacity={0.32} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <circleGeometry args={[0.055, 32]} />
          <meshBasicMaterial color="#9bdaff" toneMapped={false} />
        </mesh>
      </group>

      <group rotation={[0.32, -0.28, 0.18]}>
        <Line points={circlePoints(4.15)} color="#2d70aa" lineWidth={0.6} transparent opacity={0.18} />
      </group>
      <group rotation={[-0.22, 0.38, -0.32]}>
        <Line points={circlePoints(4.45)} color="#2e91d0" lineWidth={0.65} transparent opacity={0.16} />
      </group>
    </group>
  );
}

function Scene({ motion, onHover, quality }: { motion: ObservatoryMotion; onHover: (activity: Activity | null) => void; quality: "full" | "compact" }) {
  const compact = quality === "compact";
  return (
    <>
      <ambientLight intensity={compact ? 0.52 : 0.4} color="#7fa6c9" />
      <directionalLight position={[4, 5, 6]} intensity={compact ? 1.25 : 1.7} color="#c9e9ff" />
      <pointLight position={[3.5, -2, 3]} intensity={compact ? 7 : 13} distance={8} color="#1677ff" />
      {!compact ? <pointLight position={[-3, 2, 2]} intensity={8} distance={7} color="#00c8ff" /> : null}
      <fog attach="fog" args={["#03060b", 8.8, 15]} />
      <ChapterStructures motion={motion} />
      <OrbitalAssembly motion={motion} onHover={onHover} quality={quality} />
    </>
  );
}

export default function ObservatoryCanvas({
  motion,
  quality,
  onHover,
  onReady,
  onContextLost,
}: {
  motion: ObservatoryMotion;
  quality: "full" | "compact";
  onHover: (activity: Activity | null) => void;
  onReady: () => void;
  onContextLost: () => void;
}) {
  return (
    <Canvas
      aria-hidden="true"
      className="observatory-canvas"
      camera={{ position: [0, 0.15, 9.4], fov: 38, near: 0.1, far: 40 }}
      dpr={quality === "compact" ? [0.75, 1.1] : [1, 1.5]}
      frameloop="demand"
      gl={{ antialias: quality === "full", alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color("#03060b"), 0);
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.domElement.addEventListener("webglcontextlost", onContextLost, { once: true });
        onReady();
      }}
    >
      <Scene motion={motion} onHover={onHover} quality={quality} />
    </Canvas>
  );
}

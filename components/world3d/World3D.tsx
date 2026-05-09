"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  KeyboardControls,
  useKeyboardControls,
  Sky,
  ContactShadows,
  Environment,
} from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  ToneMapping,
  SMAA,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import {
  getWoodTexture,
  getWallTexture,
  getGrassTexture,
  getAsphaltTexture,
  getConcreteTexture,
  getMarbleTexture,
} from "./textures";
import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import {
  AREAS,
  HOTSPOTS_3D,
  MANSION,
  WALLS,
  WORLD_BOUNDS,
  TREE_POSITIONS,
  LAMP_POSITIONS,
  STATIC_FURNITURE,
  WINDOWS,
  DOORS_3D,
  DECOR_3D,
  isBlocked,
  type AreaId,
  type Hotspot3D,
  type Door3D,
  type Decor3D,
} from "@/data/world3d";
import FurnitureMesh, { Car as CarMesh } from "./Furniture";
import { useApp, RULES } from "@/lib/store";
import { resolveSlot, type ResolvedSlot } from "@/lib/selectors";
import HotspotCard from "@/components/HotspotCard";

type ActiveHotspot = { hs: Hotspot3D; slot: ResolvedSlot } | null;

const KEYS = [
  { name: "forward",  keys: ["ArrowUp", "w", "W", "ㅈ"] },
  { name: "backward", keys: ["ArrowDown", "s", "S", "ㄴ"] },
  { name: "left",     keys: ["ArrowLeft", "a", "A", "ㅁ"] },
  { name: "right",    keys: ["ArrowRight", "d", "D", "ㅇ"] },
  { name: "boost",    keys: ["Shift"] },
  { name: "interact", keys: ["e", "E", "ㄷ", " "] },
  { name: "toggleView", keys: ["v", "V", "ㅍ"] },
  { name: "toggleLook", keys: ["t", "T", "ㅅ"] },
  { name: "toggleDrive", keys: ["f", "F", "ㄹ"] },
];

export default function World3D() {
  const [active, setActive] = useState<ActiveHotspot>(null);
  const [insideMansion, setInsideMansion] = useState(false);
  const [areaName, setAreaName] = useState<string>("정원");
  const [bubble, setBubble] = useState<string | null>(null);
  const { hydrated } = useApp();

  if (!hydrated) {
    return (
      <div className="h-[80vh] grid place-items-center text-ink/60">
        불러오는 중…
      </div>
    );
  }

  return (
    <div className="relative w-full h-[calc(100vh-8rem)] min-h-[560px] overflow-hidden bg-[#a3d3ff]">
      <KeyboardControls map={KEYS}>
        <Canvas
          shadows
          camera={{ fov: 55, near: 0.1, far: 400, position: [0, 12, 50] }}
          dpr={[1.0, 1.75]}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            stencil: false,
            depth: true,
          }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 1.0;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <Suspense fallback={null}>
            <Sky sunPosition={[60, 80, 30]} turbidity={4} rayleigh={2.2} mieCoefficient={0.005} mieDirectionalG={0.85} />
            <Environment preset="park" background={false} />
            <fog attach="fog" args={["#d6ecff", 110, 280]} />
            <ambientLight intensity={0.28} />
            <hemisphereLight args={["#dceeff", "#4a5a3a", 0.35]} />
            <directionalLight
              position={[60, 90, 40]}
              intensity={1.4}
              color="#fff3df"
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-left={-70}
              shadow-camera-right={70}
              shadow-camera-top={70}
              shadow-camera-bottom={-70}
              shadow-camera-near={1}
              shadow-camera-far={220}
              shadow-bias={-0.0004}
              shadow-normalBias={0.04}
            />
            <Ground />
            <AreaFloors />
            <WallsLayer />
            <WindowsLayer />
            <StaticFurnitureLayer />
            <DoorsLayer />
            <DecorLayer />
            <DriveableCarLayer />
            <MansionRoof fade={insideMansion} />
            <BuildingRoof
              center={[-37, 0, 10]}
              size={[18.4, 0.4, 16.4]}
              y={3.2}
            />
            <BuildingRoof
              center={[37, 0, 0]}
              size={[18.4, 0.4, 16.4]}
              y={3.2}
            />
            <Decor />

            <HotspotsLayer
              onPick={(hs, slot) => setActive({ hs, slot })}
              setBubble={setBubble}
            />

            <IndoorCeilingLights insideMansion={insideMansion} />
            <ContactShadows
              position={[0, 0.01, 20]}
              opacity={0.45}
              scale={140}
              blur={2.0}
              far={20}
              resolution={1024}
              frames={1}
              color="#000000"
            />

            <Player
              onAreaChange={(id, name) => {
                setAreaName(name);
                setInsideMansion(isMansionArea(id));
              }}
            />

            <EffectComposer multisampling={4}>
              <Bloom mipmapBlur intensity={0.32} luminanceThreshold={0.88} luminanceSmoothing={0.3} />
              <SMAA />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            </EffectComposer>
          </Suspense>
        </Canvas>
      </KeyboardControls>

      {/* HUD */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between text-xs">
        <div className="pointer-events-auto rounded-2xl bg-white/85 backdrop-blur px-3 py-2 shadow border border-black/10">
          <div className="font-semibold">📍 {areaName}</div>
          <div className="text-ink/60 text-[11px]">
            WASD 이동 · Shift 가속 · <b>E</b> 문 · <b>F</b> 차 운전 · <b>V</b> 시점 · 3인칭 우클릭 드래그 회전 · 1인칭 <b>T</b> 마우스 잠금
          </div>
          <ViewBadge />
        </div>
        <ShowroomToggle />
      </div>

      {/* 1인칭 크로스헤어 */}
      <Crosshair />

      {bubble && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 max-w-md">
          <div className="px-4 py-2 rounded-2xl bg-white border border-black/10 text-sm shadow animate-pop">
            {bubble}
          </div>
        </div>
      )}

      <DoorPrompt />
      <DrivePrompt />

      <Legend />

      {active && (
        <HotspotCard
          hotspot={active.hs}
          slot={active.slot}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}

function isMansionArea(id: AreaId | null) {
  if (!id) return false;
  return ["entrance", "living", "kitchen", "bath", "bedroom", "office"].includes(id);
}

function ViewBadge() {
  const mode = useViewStore((s) => s.mode);
  const locked = useViewStore((s) => s.locked);
  return (
    <div className="text-[11px] mt-0.5">
      <span className={`inline-block px-1.5 py-0.5 rounded ${mode === "first" ? "bg-accent/15 text-accent" : "bg-ink/10 text-ink/70"}`}>
        {mode === "first" ? "1인칭" : "3인칭"}
      </span>
      {mode === "first" ? (
        <span className={`ml-1 inline-block px-1.5 py-0.5 rounded ${locked ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
          {locked ? "시야 잠금 ON (T)" : "시야 잠금 OFF (T)"}
        </span>
      ) : (
        <span className="ml-1 inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">우클릭 드래그</span>
      )}
    </div>
  );
}

function Crosshair() {
  const mode = useViewStore((s) => s.mode);
  if (mode !== "first") return null;
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="w-2 h-2 rounded-full bg-white/80 ring-1 ring-black/30" />
    </div>
  );
}

function ShowroomToggle() {
  const { showroomMode, toggleShowroomMode } = useApp();
  return (
    <button
      onClick={toggleShowroomMode}
      className={`pointer-events-auto rounded-full px-3 py-1.5 text-xs border shadow ${
        showroomMode
          ? "bg-wishGold/30 border-wishGold"
          : "bg-white/85 border-black/10 text-ink/60"
      }`}
    >
      쇼룸 모드 {showroomMode ? "ON" : "OFF"}
    </button>
  );
}

function Legend() {
  return (
    <div className="pointer-events-none absolute bottom-3 right-3 text-[11px] bg-white/85 border border-black/10 rounded-xl px-2.5 py-1.5 shadow flex items-center gap-3">
      <span className="flex items-center gap-1">
        <i className="inline-block w-2 h-2 rounded-full bg-accent" /> 내 물건
      </span>
      <span className="flex items-center gap-1">
        <i className="inline-block w-2 h-2 rounded-full bg-wishGold" /> 추천(광고)
      </span>
    </div>
  );
}

/* ───────────────────────── 지면/구역 ───────────────────────── */

function Ground() {
  const tex = getGrassTexture();
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.01, 20]}
      receiveShadow
    >
      <planeGeometry args={[300, 300]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
}

function AreaFloors() {
  const wood = getWoodTexture();
  const concrete = getConcreteTexture();
  const asphalt = getAsphaltTexture();

  return (
    <group>
      {AREAS.map((a) => {
        const [x1, z1, x2, z2] = a.rect;
        const w = Math.max(0.1, Math.abs(x2 - x1));
        const d = Math.max(0.1, Math.abs(z2 - z1));
        const cx = (x1 + x2) / 2;
        const cz = (z1 + z2) / 2;

        let map: THREE.Texture | null = null;
        let color = a.floorColor;
        let rough = 0.85;
        if (a.id === "garage" || a.id === "warehouse") {
          map = concrete;
          color = "#ffffff";
          rough = 0.95;
        } else if (a.id === "driveway") {
          map = asphalt;
          color = "#ffffff";
          rough = 0.95;
        } else if (a.id === "garden") {
          // Ground가 잔디를 다 깔아주므로 정원은 자체 평면 생략
          return null;
        } else {
          map = wood;
          color = "#ffffff";
          rough = 0.7;
        }

        return (
          <mesh
            key={a.id}
            position={[cx, 0.005, cz]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[w, d]} />
            <meshStandardMaterial map={map ?? undefined} color={color} roughness={rough} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ───────────────────────── 벽 (단일 원천) ───────────────────────── */

function WallsLayer() {
  const wallTex = getWallTexture();
  return (
    <group>
      {WALLS.map((w, i) => {
        const cx = (w.x1 + w.x2) / 2;
        const cz = (w.z1 + w.z2) / 2;
        const sx = Math.max(0.05, w.x2 - w.x1);
        const sz = Math.max(0.05, w.z2 - w.z1);
        const yBase = w.yBase ?? 0;
        const isLintel = yBase > 0;
        return (
          <group key={i}>
            <mesh
              position={[cx, yBase + w.height / 2, cz]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[sx, w.height, sz]} />
              <meshStandardMaterial
                map={isLintel ? undefined : wallTex}
                color="#f6f1e7"
                roughness={0.85}
              />
            </mesh>
            {/* 걸레받이(베이스보드) — lintel 제외 */}
            {!isLintel && (
              <mesh position={[cx, 0.08, cz]}>
                <boxGeometry args={[sx + 0.02, 0.16, sz + 0.02]} />
                <meshStandardMaterial color="#3a2a1d" roughness={0.6} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* 저택 문 위 인방 */}
      <mesh position={[0, MANSION.height - 0.6, 14]} castShadow>
        <boxGeometry args={[6, 1.2, 0.4]} />
        <meshStandardMaterial color="#5a3f24" roughness={0.7} />
      </mesh>
      {/* 출입문(나무 도어) */}
      <mesh position={[0, 1.6, 14.1]}>
        <boxGeometry args={[5.6, 3.2, 0.08]} />
        <meshStandardMaterial color="#5a3f24" roughness={0.6} />
      </mesh>
      <mesh position={[1.5, 1.6, 14.18]}>
        <boxGeometry args={[0.18, 0.18, 0.04]} />
        <meshStandardMaterial color="#bda060" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function MansionRoof({ fade }: { fade: boolean }) {
  const [x1, z1, x2, z2] = MANSION.bounds;
  const w = x2 - x1;
  const d = z2 - z1;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const h = MANSION.height;
  const peak = 4; // 지붕 꼭대기 높이
  const overhang = 1.2;

  const matRef1 = useRef<THREE.MeshStandardMaterial>(null);
  const matRef2 = useRef<THREE.MeshStandardMaterial>(null);
  const matRefGable = useRef<THREE.MeshStandardMaterial>(null);
  const matRefCeil = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const target = fade ? 0.08 : 1;
    const targetCeil = fade ? 0.0 : 1;
    [matRef1, matRef2, matRefGable].forEach((r) => {
      if (!r.current) return;
      r.current.opacity = THREE.MathUtils.lerp(r.current.opacity, target, 0.08);
    });
    if (matRefCeil.current) {
      matRefCeil.current.opacity = THREE.MathUtils.lerp(matRefCeil.current.opacity, targetCeil, 0.08);
    }
  });

  // 두 개의 기울인 직사각형 슬레이트로 박공 지붕 흉내
  const slope = Math.atan2(peak, d / 2 + overhang);
  const slateLen = Math.hypot(d / 2 + overhang, peak);

  return (
    <group position={[cx, h, cz]}>
      {/* 평평한 천장 (실내 천장) */}
      <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w - 0.4, d - 0.4]} />
        <meshStandardMaterial
          ref={matRefCeil}
          color="#fafafa"
          roughness={0.9}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* 앞쪽(+z) 슬레이트 — 정점이 안쪽(가운데, -z), 처마가 바깥(+z) */}
      <mesh
        position={[0, peak / 2, (d / 2 + overhang) / 2]}
        rotation={[slope, 0, 0]}
        castShadow
      >
        <boxGeometry args={[w + 2, 0.3, slateLen]} />
        <meshStandardMaterial
          ref={matRef1}
          color={MANSION.roofColor}
          roughness={0.85}
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>
      {/* 뒤쪽(-z) 슬레이트 — 정점이 안쪽(가운데, +z), 처마가 바깥(-z) */}
      <mesh
        position={[0, peak / 2, -(d / 2 + overhang) / 2]}
        rotation={[-slope, 0, 0]}
        castShadow
      >
        <boxGeometry args={[w + 2, 0.3, slateLen]} />
        <meshStandardMaterial
          ref={matRef2}
          color={MANSION.roofColor}
          roughness={0.85}
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>
      {/* 좌우 박공 삼각 (벽 쪽 채움) */}
      <mesh position={[-(w / 2 + 0.05), peak / 2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <shapeGeometry args={[gableShape(d + overhang * 2, peak)]} />
        <meshStandardMaterial
          ref={matRefGable}
          color="#fff7e6"
          side={THREE.DoubleSide}
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[w / 2 + 0.05, peak / 2, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow>
        <shapeGeometry args={[gableShape(d + overhang * 2, peak)]} />
        <meshStandardMaterial
          color="#fff7e6"
          side={THREE.DoubleSide}
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>
      {/* 굴뚝 */}
      <mesh position={[w / 2 - 4, peak + 0.6, 1]} castShadow>
        <boxGeometry args={[1, 1.6, 1]} />
        <meshStandardMaterial color="#8a4f3a" roughness={0.7} />
      </mesh>
    </group>
  );
}

function gableShape(width: number, peak: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -peak / 2);
  shape.lineTo(width / 2, -peak / 2);
  shape.lineTo(0, peak / 2);
  shape.lineTo(-width / 2, -peak / 2);
  return shape;
}

/* ───────────────────────── 실내 천장 조명(펜던트) ───────────────────────── */

function IndoorCeilingLights({ insideMansion }: { insideMansion: boolean }) {
  // 거실 1개 PointLight만. 나머지는 시각용 펜던트만(비용 0).
  const fixtures: { pos: [number, number, number]; color: string; light?: number }[] = [
    { pos: [13, 2.6, 4],   color: "#ffeec8", light: 14 }, // 거실
    { pos: [-12, 2.6, 9],  color: "#ffe7b5" },            // 주방
    { pos: [-13, 2.6, -10], color: "#ffe2b0" },           // 안방
    { pos: [-6.5, 2.6, 0], color: "#fff5d8" },            // 욕실
    { pos: [12, 2.6, -13], color: "#ffe2b0" },            // 침실2
  ];
  const on = insideMansion;
  return (
    <group>
      {fixtures.map((f, i) => (
        <group key={i} position={f.pos}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.36, 6]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
          <mesh>
            <coneGeometry args={[0.26, 0.32, 10, 1, true]} />
            <meshStandardMaterial color="#1f1f1f" side={THREE.DoubleSide} metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial
              color={on ? "#fff7d6" : "#888"}
              emissive={on ? f.color : "#000"}
              emissiveIntensity={on ? 1.2 : 0}
            />
          </mesh>
          {on && f.light && (
            <pointLight
              position={[0, -0.2, 0]}
              intensity={f.light}
              distance={9}
              decay={2}
              color={f.color}
              castShadow={false}
            />
          )}
        </group>
      ))}
    </group>
  );
}

function BuildingRoof({
  center,
  size,
  y,
}: {
  center: [number, number, number];
  size: [number, number, number];
  y: number;
}) {
  return (
    <mesh position={[center[0], y, center[2]]} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#8a6a4d" />
    </mesh>
  );
}

/* ───────────────────────── 창문 ───────────────────────── */

function WindowsLayer() {
  return (
    <group>
      {WINDOWS.map((w, i) => (
        <group key={i} position={w.pos} rotation={w.rot ?? [0, 0, 0]}>
          {/* 창틀 */}
          <mesh receiveShadow>
            <boxGeometry args={[w.size[0] + 0.2, w.size[1] + 0.2, w.size[2]]} />
            <meshStandardMaterial color="#5a3f24" />
          </mesh>
          {/* 유리 */}
          <mesh position={[0, 0, w.size[2] / 2 + 0.001]}>
            <planeGeometry args={[w.size[0], w.size[1]]} />
            <meshStandardMaterial
              color="#a8d6e6"
              roughness={0.1}
              metalness={0.2}
              transparent
              opacity={0.7}
              emissive="#88bcd0"
              emissiveIntensity={0.15}
            />
          </mesh>
          {/* 십자 살 */}
          <mesh position={[0, 0, w.size[2] / 2 + 0.005]}>
            <boxGeometry args={[w.size[0], 0.05, 0.02]} />
            <meshStandardMaterial color="#5a3f24" />
          </mesh>
          <mesh position={[0, 0, w.size[2] / 2 + 0.005]}>
            <boxGeometry args={[0.05, w.size[1], 0.02]} />
            <meshStandardMaterial color="#5a3f24" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ───────────────────────── 데코(꾸밈 — 충돌 X) ───────────────────────── */

function DecorLayer() {
  return (
    <group>
      {DECOR_3D.map((d, i) => (
        <DecorMesh key={i} decor={d} />
      ))}
    </group>
  );
}

function DecorMesh({ decor: d }: { decor: Decor3D }) {
  switch (d.kind) {
    case "flower":      return <Flower {...d} />;
    case "flowerBed":   return <FlowerBed {...d} />;
    case "bush":        return <Bush {...d} />;
    case "rock":        return <Rock {...d} />;
    case "doorMat":     return <DoorMat {...d} />;
    case "mailbox":     return <Mailbox {...d} />;
    case "gardenChair": return <GardenChair {...d} />;
    case "potPlant":    return <PotPlant {...d} />;
    case "rug":         return <Rug {...d} />;
    case "wallFrame":   return <WallFrame {...d} />;
    case "bookshelf":   return <Bookshelf {...d} />;
    case "wallClock":   return <WallClock {...d} />;
    case "tableLamp":   return <TableLamp {...d} />;
    case "diningPlate": return <DiningPlate {...d} />;
    case "towelRack":   return <TowelRack {...d} />;
    case "wardrobe":    return <Wardrobe {...d} />;
    case "armChair":    return <ArmChair {...d} />;
    case "deskBooks":   return <DeskBooks {...d} />;
    case "arcadeMachine": return <ArcadeMachine {...d} />;
    case "pinball":     return <Pinball {...d} />;
    case "dartBoard":   return <DartBoard {...d} />;
    case "neonSign":    return <NeonSign {...d} />;
    default: return null;
  }
}

function ArcadeMachine({ pos, rotY, color, variant }: Decor3D) {
  const accent = color || "#d62828";
  const v = (variant as number) || 1;
  // 화면에 표시될 픽셀 패턴 (간단한 도트 — variant별로 다른 색상 패턴)
  const screenColor = v === 1 ? "#0a1d4a" : "#0d2e1a";
  const screenAccent = v === 1 ? "#ffd23f" : "#39d353";
  return (
    <group position={pos as [number, number, number]} rotation={[0, rotY ?? 0, 0]}>
      {/* 본체 캐비닛 */}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.9, 0.7]} />
        <meshStandardMaterial color="#1c1c24" roughness={0.6} />
      </mesh>
      {/* 측면 컬러 패널 */}
      <mesh position={[-0.451, 1.1, 0]} castShadow>
        <boxGeometry args={[0.005, 1.4, 0.65]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
      <mesh position={[0.451, 1.1, 0]} castShadow>
        <boxGeometry args={[0.005, 1.4, 0.65]} />
        <meshStandardMaterial color={accent} roughness={0.55} />
      </mesh>
      {/* 마퀴(상단 사이니지) */}
      <mesh position={[0, 1.78, 0.2]} castShadow>
        <boxGeometry args={[0.86, 0.32, 0.32]} />
        <meshStandardMaterial color={accent} roughness={0.4} emissive={accent} emissiveIntensity={0.45} />
      </mesh>
      {/* 마퀴 글자 (단순 박스로 표현) */}
      <mesh position={[0, 1.78, 0.361]}>
        <planeGeometry args={[0.7, 0.18]} />
        <meshStandardMaterial color="#fff7d6" emissive="#fff7d6" emissiveIntensity={0.9} />
      </mesh>
      {/* CRT 화면 (살짝 기울어짐) */}
      <mesh position={[0, 1.35, 0.32]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.55, 0.06]} />
        <meshStandardMaterial color="#0b0b0e" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.36, 0.36]} rotation={[-0.18, 0, 0]}>
        <planeGeometry args={[0.66, 0.46]} />
        <meshStandardMaterial color={screenColor} emissive={screenAccent} emissiveIntensity={0.7} roughness={0.2} />
      </mesh>
      {/* 컨트롤 패널 (조이스틱 + 버튼) */}
      <mesh position={[0, 0.95, 0.4]} rotation={[-0.5, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.35, 0.08]} />
        <meshStandardMaterial color="#2a2a32" roughness={0.7} />
      </mesh>
      {/* 조이스틱 */}
      <mesh position={[-0.22, 1.05, 0.45]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.18, 8]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[-0.22, 1.16, 0.45]} castShadow>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshStandardMaterial color="#e63946" roughness={0.35} />
      </mesh>
      {/* 버튼 4개 */}
      {[
        [0.0, "#ffd23f"],
        [0.1, "#39d353"],
        [0.2, "#3aa0ff"],
        [0.3, "#e63946"],
      ].map(([dx, c], i) => (
        <mesh key={i} position={[(dx as number) - 0.05, 1.04, 0.43]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.025, 12]} />
          <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.25} />
        </mesh>
      ))}
      {/* 동전 투입구 영역 */}
      <mesh position={[0, 0.5, 0.355]} castShadow>
        <boxGeometry args={[0.5, 0.18, 0.04]} />
        <meshStandardMaterial color="#0a0a0e" />
      </mesh>
    </group>
  );
}

function Pinball({ pos, rotY }: Decor3D) {
  return (
    <group position={pos as [number, number, number]} rotation={[0, rotY ?? 0, 0]}>
      {/* 다리(4개 박스) */}
      {[[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.35, z]} castShadow>
          <boxGeometry args={[0.08, 0.7, 0.08]} />
          <meshStandardMaterial color="#222" roughness={0.6} />
        </mesh>
      ))}
      {/* 본체 (살짝 기울어진 플레이필드) */}
      <mesh position={[0, 0.78, 0]} rotation={[-0.12, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.12, 0.7]} />
        <meshStandardMaterial color="#101018" roughness={0.5} />
      </mesh>
      {/* 플레이필드 표면 (네온 그래픽 흉내) */}
      <mesh position={[0, 0.847, 0]} rotation={[-0.12 + Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 0.66]} />
        <meshStandardMaterial color="#1a0d2a" emissive="#ff2d95" emissiveIntensity={0.15} roughness={0.4} />
      </mesh>
      {/* 범퍼 3개 (네온 원형 돌출) */}
      {[
        [-0.25, 0.0, "#ffd23f"],
        [0.0, -0.15, "#3aa0ff"],
        [0.25, 0.0, "#39d353"],
      ].map(([x, z, c], i) => (
        <mesh key={i} position={[x as number, 0.92, z as number]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.06, 16]} />
          <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* 백글래스 (수직 백판) */}
      <mesh position={[0, 1.25, -0.34]} castShadow>
        <boxGeometry args={[1.3, 0.85, 0.08]} />
        <meshStandardMaterial color="#0c0c14" roughness={0.5} />
      </mesh>
      {/* 백글래스 그래픽 (네온) */}
      <mesh position={[0, 1.25, -0.295]}>
        <planeGeometry args={[1.2, 0.75]} />
        <meshStandardMaterial color="#13041f" emissive="#ff2d95" emissiveIntensity={0.55} roughness={0.3} />
      </mesh>
      {/* 백박스 상단 헤더 */}
      <mesh position={[0, 1.72, -0.34]} castShadow>
        <boxGeometry args={[1.3, 0.18, 0.08]} />
        <meshStandardMaterial color="#e63946" emissive="#e63946" emissiveIntensity={0.4} />
      </mesh>
      {/* 점수 디스플레이(작은 박스) */}
      <mesh position={[0, 1.45, -0.295]}>
        <planeGeometry args={[0.6, 0.16]} />
        <meshStandardMaterial color="#0a0a0a" emissive="#ff5c00" emissiveIntensity={0.85} />
      </mesh>
      {/* 플리퍼 버튼 (좌우) */}
      <mesh position={[-0.66, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.06, 12]} />
        <meshStandardMaterial color="#e63946" emissive="#e63946" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0.66, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.06, 12]} />
        <meshStandardMaterial color="#e63946" emissive="#e63946" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

function DartBoard({ pos, rotY }: Decor3D) {
  // 다트보드: 동심원 컬러 링 + 캐비닛 프레임
  const segments: Array<{ r: number; c: string }> = [
    { r: 0.35, c: "#1a1a1a" },
    { r: 0.32, c: "#e8d6a8" },
    { r: 0.20, c: "#1a1a1a" },
    { r: 0.18, c: "#e63946" },
    { r: 0.11, c: "#1a1a1a" },
    { r: 0.06, c: "#39d353" },
    { r: 0.03, c: "#e63946" },
  ];
  return (
    <group position={pos as [number, number, number]} rotation={[0, rotY ?? 0, 0]}>
      {/* 우드 캐비닛 (열려있는 형태로 단순화) */}
      <mesh position={[0, 0, -0.04]} castShadow>
        <boxGeometry args={[0.85, 0.85, 0.08]} />
        <meshStandardMaterial color="#3b2418" roughness={0.7} />
      </mesh>
      {/* 동심원 */}
      {segments.map((s, i) => (
        <mesh key={i} position={[0, 0, 0.001 + i * 0.001]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[s.r, s.r, 0.02, 32]} />
          <meshStandardMaterial color={s.c} roughness={0.6} />
        </mesh>
      ))}
      {/* 중심 불스아이 */}
      <mesh position={[0, 0, 0.012]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.022, 16]} />
        <meshStandardMaterial color="#e63946" emissive="#e63946" emissiveIntensity={0.3} />
      </mesh>
      {/* 다트 3개 (꽂힌 모습) */}
      {[
        [0.04, 0.05, 0.6],
        [-0.08, -0.02, -0.4],
        [0.10, -0.08, 0.2],
      ].map(([dx, dy, ang], i) => (
        <group key={i} position={[0, dy as number, dx as number]} rotation={[ang as number, 0, 0]}>
          <mesh position={[0.06, 0, 0]} castShadow>
            <cylinderGeometry args={[0.006, 0.006, 0.12, 6]} />
            <meshStandardMaterial color="#cccccc" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* 깃 */}
          <mesh position={[0.13, 0, 0]} castShadow>
            <coneGeometry args={[0.025, 0.05, 4]} />
            <meshStandardMaterial color={i === 0 ? "#ffd23f" : i === 1 ? "#3aa0ff" : "#e63946"} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function NeonSign({ pos, rotY }: Decor3D) {
  // "ARCADE" 느낌의 네온 사인. 글자 형태는 박스로 추상화하고, 강한 emissive로 네온 글로우.
  return (
    <group position={pos as [number, number, number]} rotation={[0, rotY ?? 0, 0]}>
      {/* 백판 (검은 보드) */}
      <mesh position={[0, 0, -0.04]} castShadow>
        <boxGeometry args={[3.0, 0.9, 0.08]} />
        <meshStandardMaterial color="#0a0a10" roughness={0.6} />
      </mesh>
      {/* 외곽 네온 테두리 (사각 프레임 4개 박스) */}
      {[
        { p: [0, 0.35, 0.01] as [number, number, number], s: [2.7, 0.04, 0.02] as [number, number, number] },
        { p: [0, -0.35, 0.01] as [number, number, number], s: [2.7, 0.04, 0.02] as [number, number, number] },
        { p: [-1.35, 0, 0.01] as [number, number, number], s: [0.04, 0.74, 0.02] as [number, number, number] },
        { p: [1.35, 0, 0.01] as [number, number, number], s: [0.04, 0.74, 0.02] as [number, number, number] },
      ].map((seg, i) => (
        <mesh key={i} position={seg.p}>
          <boxGeometry args={seg.s} />
          <meshStandardMaterial color="#ff2d95" emissive="#ff2d95" emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      ))}
      {/* "ARCADE" 6글자를 작은 박스 묶음으로 추상화 — 가운데 정렬 */}
      {(() => {
        // 각 글자를 가로 0.32m 영역에 배치
        const colors = ["#ff2d95", "#ffd23f", "#39d353", "#3aa0ff", "#ff7a00", "#a259ff"];
        const letters = "ARCADE".split("");
        const w = 0.32;
        const total = w * letters.length;
        const startX = -total / 2 + w / 2;
        return letters.map((_, i) => {
          const cx = startX + i * w;
          const c = colors[i];
          // 글자를 단순 직사각형 튜브 + 가로/세로 바 1~2개로 표현
          return (
            <group key={i} position={[cx, 0, 0.02]}>
              {/* 테두리 직사각형 */}
              <mesh position={[0, 0.13, 0]}>
                <boxGeometry args={[w * 0.7, 0.025, 0.025]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.13, 0]}>
                <boxGeometry args={[w * 0.7, 0.025, 0.025]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
              <mesh position={[-w * 0.32, 0, 0]}>
                <boxGeometry args={[0.025, 0.28, 0.025]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
              <mesh position={[w * 0.32, 0, 0]}>
                <boxGeometry args={[0.025, 0.28, 0.025]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
              {/* 가운데 가로바 */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[w * 0.55, 0.022, 0.022]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} toneMapped={false} />
              </mesh>
            </group>
          );
        });
      })()}
      {/* 네온 글로우용 포인트 라이트 */}
      <pointLight position={[0, 0, 0.5]} intensity={0.8} distance={5} color="#ff2d95" />
    </group>
  );
}

function DeskBooks({ pos, variant }: Decor3D) {
  const v = (variant as number) || 1;
  // 책 3~4권 가지런히
  const books = v === 2
    ? [
        { c: "#3a6aa8", h: 0.22, w: 0.16 },
        { c: "#a83232", h: 0.28, w: 0.14 },
        { c: "#4a8a4a", h: 0.20, w: 0.18 },
      ]
    : [
        { c: "#d6b850", h: 0.26, w: 0.15 },
        { c: "#7a3a8a", h: 0.32, w: 0.16 },
        { c: "#a85a3a", h: 0.24, w: 0.13 },
        { c: "#3a4a8a", h: 0.20, w: 0.17 },
      ];
  let off = 0;
  return (
    <group position={pos}>
      {books.map((b, i) => {
        const el = (
          <mesh key={i} position={[off + b.w / 2, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, 0.22]} />
            <meshStandardMaterial color={b.c} roughness={0.7} />
          </mesh>
        );
        off += b.w + 0.01;
        return el;
      })}
    </group>
  );
}

function Flower({ pos, color, variant }: Decor3D) {
  const s = (variant as number) || 1;
  return (
    <group position={pos}>
      {/* 줄기 */}
      <mesh position={[0, 0.18 * s, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.36 * s, 6]} />
        <meshStandardMaterial color="#3d6b34" />
      </mesh>
      {/* 잎 */}
      <mesh position={[0.06 * s, 0.18 * s, 0]} rotation={[0, 0, Math.PI / 4]}>
        <coneGeometry args={[0.06 * s, 0.16 * s, 5]} />
        <meshStandardMaterial color="#4d8a44" />
      </mesh>
      {/* 꽃잎 (구) */}
      <mesh position={[0, 0.42 * s, 0]}>
        <sphereGeometry args={[0.1 * s, 10, 8]} />
        <meshStandardMaterial color={color || "#ff5577"} roughness={0.55} emissive={color || "#ff5577"} emissiveIntensity={0.08} />
      </mesh>
      {/* 꽃잎 사방 */}
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.08 * s, 0.42 * s, Math.sin(a) * 0.08 * s]}>
            <sphereGeometry args={[0.05 * s, 8, 6]} />
            <meshStandardMaterial color={color || "#ff5577"} />
          </mesh>
        );
      })}
    </group>
  );
}

function FlowerBed({ pos, size, rotY }: Decor3D) {
  const [w, , d] = size || [2, 0.05, 4];
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Bush({ pos, variant }: Decor3D) {
  const s = (variant as number) || 1;
  return (
    <group position={pos}>
      {/* 메인 둥근 잎무리 — 살짝 납작 */}
      <mesh position={[0, 0.42 * s, 0]} castShadow scale={[1, 0.85, 1]}>
        <sphereGeometry args={[0.55 * s, 14, 12]} />
        <meshStandardMaterial color="#3a7a3a" roughness={0.9} />
      </mesh>
      <mesh position={[0.32 * s, 0.5 * s, 0.22 * s]} castShadow>
        <sphereGeometry args={[0.4 * s, 12, 10]} />
        <meshStandardMaterial color="#4a9a4a" roughness={0.9} />
      </mesh>
      <mesh position={[-0.28 * s, 0.46 * s, -0.18 * s]} castShadow>
        <sphereGeometry args={[0.36 * s, 12, 10]} />
        <meshStandardMaterial color="#2f6a2a" roughness={0.9} />
      </mesh>
      <mesh position={[0.05 * s, 0.62 * s, -0.25 * s]}>
        <sphereGeometry args={[0.32 * s, 10, 8]} />
        <meshStandardMaterial color="#56a248" roughness={0.9} />
      </mesh>
      {/* 작은 흙 베이스 */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.55 * s, 0.6 * s, 0.08, 12]} />
        <meshStandardMaterial color="#3a2410" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Rock({ pos, variant }: Decor3D) {
  const s = (variant as number) || 1;
  return (
    <mesh position={[pos[0], 0.25 * s, pos[2]]} rotation={[0, Math.random(), 0]} castShadow>
      <dodecahedronGeometry args={[0.45 * s, 0]} />
      <meshStandardMaterial color="#9a9a9a" roughness={0.95} />
    </mesh>
  );
}

function DoorMat({ pos }: Decor3D) {
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1.2, 0.7]} />
      <meshStandardMaterial color="#5d4631" roughness={0.95} />
    </mesh>
  );
}

function Mailbox({ pos }: Decor3D) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 8]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <boxGeometry args={[0.5, 0.3, 0.3]} />
        <meshStandardMaterial color="#b54a3c" roughness={0.6} />
      </mesh>
      {/* 깃발 */}
      <mesh position={[0.3, 1.3, 0]}>
        <boxGeometry args={[0.02, 0.2, 0.12]} />
        <meshStandardMaterial color="#e02828" />
      </mesh>
    </group>
  );
}

function GardenChair({ pos, rotY }: Decor3D) {
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      {/* 시트 */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.7, 0.08, 0.7]} />
        <meshStandardMaterial color="#dcd2bf" roughness={0.7} />
      </mesh>
      {/* 등받이 */}
      <mesh position={[0, 0.85, -0.32]}>
        <boxGeometry args={[0.7, 0.7, 0.06]} />
        <meshStandardMaterial color="#dcd2bf" roughness={0.7} />
      </mesh>
      {/* 다리 */}
      {[
        [-0.3, 0.22, -0.3],
        [ 0.3, 0.22, -0.3],
        [-0.3, 0.22,  0.3],
        [ 0.3, 0.22,  0.3],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <boxGeometry args={[0.06, 0.45, 0.06]} />
          <meshStandardMaterial color="#3a2a1a" />
        </mesh>
      ))}
    </group>
  );
}

function PotPlant({ pos }: Decor3D) {
  return (
    <group position={pos}>
      {/* 화분 */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.5, 14]} />
        <meshStandardMaterial color="#a05a32" roughness={0.85} />
      </mesh>
      {/* 흙 */}
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.02, 14]} />
        <meshStandardMaterial color="#3a2410" />
      </mesh>
      {/* 잎사귀 (긴 잎) */}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return (
          <mesh
            key={k}
            position={[Math.cos(a) * 0.1, 0.95, Math.sin(a) * 0.1]}
            rotation={[Math.cos(a) * 0.4, a, Math.sin(a) * 0.4]}
          >
            <coneGeometry args={[0.08, 0.95, 5]} />
            <meshStandardMaterial color="#3a8a3a" />
          </mesh>
        );
      })}
    </group>
  );
}

function Rug({ pos, size, color }: Decor3D) {
  const [w, , d] = size || [3, 0.02, 2];
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color || "#b97a5e"} roughness={0.95} />
    </mesh>
  );
}

function WallFrame({ pos, rotY, variant }: Decor3D) {
  const v = (variant as number) || 1;
  const w = v === 2 ? 1.2 : 0.9;
  const h = v === 2 ? 0.9 : 1.1;
  const colors = ["#ffd2a8", "#7aa3d6", "#d8a8c4"];
  const c = colors[v % colors.length];
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      {/* 액자 프레임 */}
      <mesh>
        <boxGeometry args={[w, h, 0.04]} />
        <meshStandardMaterial color="#2a1f12" />
      </mesh>
      {/* 그림 (안쪽) */}
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[w - 0.1, h - 0.1]} />
        <meshStandardMaterial color={c} roughness={0.7} />
      </mesh>
      {/* 그림 위 색감 (단순 디자인) */}
      <mesh position={[0, -0.15, 0.025]}>
        <planeGeometry args={[w - 0.2, (h - 0.1) * 0.4]} />
        <meshStandardMaterial color="#3a4a5a" />
      </mesh>
    </group>
  );
}

function Bookshelf({ pos, rotY, size }: Decor3D) {
  const [t, h, d] = size || [0.4, 2.0, 1.6];
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      {/* 본체 */}
      <mesh position={[0, h / 2, 0]} castShadow>
        <boxGeometry args={[t, h, d]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.7} />
      </mesh>
      {/* 선반 슬랫 */}
      {[0.3, 0.8, 1.3, 1.7].map((y, i) => (
        <mesh key={i} position={[0.005, y, 0]}>
          <boxGeometry args={[t * 0.6, 0.03, d - 0.05]} />
          <meshStandardMaterial color="#3a2412" />
        </mesh>
      ))}
      {/* 책들 (각 선반에 작은 박스) */}
      {[
        { y: 0.55, c: "#a83232" },
        { y: 0.55, c: "#3a6aa8" },
        { y: 0.55, c: "#d6b850" },
        { y: 1.05, c: "#3a8a4a" },
        { y: 1.05, c: "#a85a3a" },
        { y: 1.05, c: "#4a4a8a" },
        { y: 1.55, c: "#7a3a8a" },
        { y: 1.55, c: "#a8a832" },
      ].map((b, i) => {
        const k = i % 3;
        const off = (k - 1) * 0.4;
        return (
          <mesh key={i} position={[0.01, b.y + 0.1, off]}>
            <boxGeometry args={[t * 0.5, 0.32, 0.18]} />
            <meshStandardMaterial color={b.c} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}

function WallClock({ pos, rotY }: Decor3D) {
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 0, 0.026]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.27, 24]} />
        <meshStandardMaterial color="#f5f5f5" />
      </mesh>
      {/* 시계 바늘 */}
      <mesh position={[0.06, 0, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.18, 0.005, 0.025]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 0.06, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.005, 0.005, 0.18]} />
        <meshStandardMaterial color="#a83232" />
      </mesh>
    </group>
  );
}

function TableLamp({ pos }: Decor3D) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.06, 12]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.3, 8]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.18, 0.12, 0.18, 14]} />
        <meshStandardMaterial color="#f0e6c8" emissive="#fff3c8" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function DiningPlate({ pos }: Decor3D) {
  return (
    <group position={pos}>
      <mesh>
        <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
        <meshStandardMaterial color="#fff" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.005, 16]} />
        <meshStandardMaterial color="#e0e0e0" />
      </mesh>
      {/* 음식(작은 더미) */}
      <mesh position={[0, 0.04, 0]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color="#c08040" roughness={0.7} />
      </mesh>
    </group>
  );
}

function TowelRack({ pos, rotY }: Decor3D) {
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      {/* 가로 봉 */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.8, 8]} />
        <meshStandardMaterial color="#caa860" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* 좌우 브래킷 */}
      <mesh position={[-0.4, 0, -0.05]}>
        <boxGeometry args={[0.04, 0.04, 0.1]} />
        <meshStandardMaterial color="#caa860" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0.4, 0, -0.05]}>
        <boxGeometry args={[0.04, 0.04, 0.1]} />
        <meshStandardMaterial color="#caa860" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* 수건 */}
      <mesh position={[0.18, -0.18, 0.04]}>
        <boxGeometry args={[0.3, 0.36, 0.04]} />
        <meshStandardMaterial color="#d0e0e6" />
      </mesh>
      <mesh position={[-0.18, -0.18, 0.04]}>
        <boxGeometry args={[0.3, 0.36, 0.04]} />
        <meshStandardMaterial color="#e6d0d0" />
      </mesh>
    </group>
  );
}

function Wardrobe({ pos, rotY }: Decor3D) {
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[0.6, 2.2, 1.8]} />
        <meshStandardMaterial color="#6a4a32" roughness={0.7} />
      </mesh>
      {/* 두 짝 도어 라인 */}
      <mesh position={[0.31, 1.1, 0]}>
        <boxGeometry args={[0.02, 2.0, 0.02]} />
        <meshStandardMaterial color="#3a2412" />
      </mesh>
      {/* 손잡이 */}
      <mesh position={[0.32, 1.1, -0.4]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshStandardMaterial color="#caa860" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.32, 1.1, 0.4]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshStandardMaterial color="#caa860" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

function ArmChair({ pos, rotY }: Decor3D) {
  return (
    <group position={pos} rotation={[0, rotY || 0, 0]}>
      {/* 시트 */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[1.0, 0.3, 0.95]} />
        <meshStandardMaterial color="#7a8aa0" roughness={0.85} />
      </mesh>
      {/* 등받이 */}
      <mesh position={[0, 0.85, -0.4]}>
        <boxGeometry args={[1.0, 0.8, 0.18]} />
        <meshStandardMaterial color="#7a8aa0" roughness={0.85} />
      </mesh>
      {/* 팔걸이 */}
      <mesh position={[-0.45, 0.55, 0]}>
        <boxGeometry args={[0.12, 0.45, 0.95]} />
        <meshStandardMaterial color="#6a7a90" roughness={0.85} />
      </mesh>
      <mesh position={[0.45, 0.55, 0]}>
        <boxGeometry args={[0.12, 0.45, 0.95]} />
        <meshStandardMaterial color="#6a7a90" roughness={0.85} />
      </mesh>
      {/* 쿠션 */}
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[0.85, 0.15, 0.85]} />
        <meshStandardMaterial color="#9aa9c0" roughness={0.85} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 차(운전 가능) ───────────────────────── */

function DriveableCarLayer() {
  const groupRef = useRef<THREE.Group>(null);
  const pos = useVehicleStore((s) => s.pos);
  const heading = useVehicleStore((s) => s.heading);
  // store 변화 시 group 위치/회전 즉시 반영
  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(pos[0], 0, pos[1]);
    // Car 메시 정면 = +x. heading=0(+x), π/2(+z) 이동을 시각화하려면 y rotation = -heading.
    groupRef.current.rotation.y = -heading;
  });
  return (
    <group ref={groupRef}>
      <CarMesh />
    </group>
  );
}

// 차와 가까이 있을 때 'F: 운전' 프롬프트
function DrivePrompt() {
  const driving = useVehicleStore((s) => s.driving);
  const pos = useVehicleStore((s) => s.pos);
  const playerPos = usePlayerStore((s) => s.pos);
  if (driving) {
    return (
      <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-4 py-2 text-sm shadow-lg backdrop-blur">
        🚗 운전 중 — <b>F</b> 키로 하차 · WASD 가속/조향
      </div>
    );
  }
  if (!playerPos) return null;
  const dx = playerPos[0] - pos[0];
  const dz = playerPos[2] - pos[1];
  const dist = Math.hypot(dx, dz);
  if (dist > 6) return null;
  return (
    <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-4 py-2 text-sm shadow-lg backdrop-blur">
      🚗 자동차 — <b>F</b> 키로 운전
    </div>
  );
}

/* ───────────────────────── 도어(인터랙션) ───────────────────────── */

function DoorsLayer() {
  return (
    <group>
      {DOORS_3D.map((d) => (
        <DoorMesh key={d.id} door={d} />
      ))}
    </group>
  );
}

function DoorMesh({ door }: { door: Door3D }) {
  const open = useDoorStore((s) => s.open[door.id]);
  const toggle = useDoorStore((s) => s.toggle);
  const onPick = (e: any) => {
    e.stopPropagation();
    toggle(door.id);
    triggerTouch();
  };
  if (door.kind === "garage") return <GarageDoorMesh door={door} open={open} onPick={onPick} />;
  return <SwingDoorMesh door={door} open={open} onPick={onPick} />;
}

function SwingDoorMesh({
  door,
  open,
  onPick,
}: {
  door: Door3D;
  open: boolean;
  onPick: (e: any) => void;
}) {
  const swingRef = useRef<THREE.Group>(null);
  const target = open ? (door.swingSign * Math.PI) / 2 : 0;

  useFrame(() => {
    if (!swingRef.current) return;
    swingRef.current.rotation.y = THREE.MathUtils.lerp(
      swingRef.current.rotation.y,
      target,
      0.18
    );
  });

  return (
    <group position={[door.hinge[0], 0, door.hinge[1]]}>
      {/* 상부 인방 */}
      <mesh position={[door.width / 2, door.height + 0.06, 0]}>
        <boxGeometry args={[door.width + 0.18, 0.12, 0.2]} />
        <meshStandardMaterial color="#3a2418" roughness={0.7} />
      </mesh>
      {/* 좌우 문틀 */}
      <mesh position={[-0.06, door.height / 2, 0]}>
        <boxGeometry args={[0.1, door.height, 0.2]} />
        <meshStandardMaterial color="#3a2418" roughness={0.7} />
      </mesh>
      <mesh position={[door.width + 0.06, door.height / 2, 0]}>
        <boxGeometry args={[0.1, door.height, 0.2]} />
        <meshStandardMaterial color="#3a2418" roughness={0.7} />
      </mesh>
      <group ref={swingRef}>
        <mesh
          position={[door.width / 2, door.height / 2, 0]}
          castShadow
          onClick={onPick}
          onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { document.body.style.cursor = "auto"; }}
        >
          <boxGeometry args={[door.width, door.height, 0.05]} />
          <meshStandardMaterial color="#5a3f24" roughness={0.65} />
        </mesh>
        <mesh position={[door.width / 2, door.height * 0.62, 0.026]}>
          <boxGeometry args={[door.width * 0.7, 0.04, 0.005]} />
          <meshStandardMaterial color="#3a2418" />
        </mesh>
        <mesh position={[door.width - 0.12, door.height * 0.5, 0.05]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial color="#caa860" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function GarageDoorMesh({
  door,
  open,
  onPick,
}: {
  door: Door3D;
  open: boolean;
  onPick: (e: any) => void;
}) {
  const slideRef = useRef<THREE.Group>(null);
  // 닫힘: y=0, 열림: y=door.height (위로 올라감)
  const targetY = open ? door.height - 0.1 : 0;
  useFrame(() => {
    if (!slideRef.current) return;
    slideRef.current.position.y = THREE.MathUtils.lerp(
      slideRef.current.position.y,
      targetY,
      0.12
    );
  });

  // 패널 분할 (수평 4단)
  const panels = 4;
  const panelH = door.height / panels;

  return (
    <group position={[door.hinge[0], 0, door.hinge[1]]}>
      {/* 상부 인방 (조금 더 두꺼움) */}
      <mesh position={[door.width / 2, door.height + 0.18, 0]}>
        <boxGeometry args={[door.width + 0.4, 0.36, 0.4]} />
        <meshStandardMaterial color="#222" roughness={0.7} metalness={0.2} />
      </mesh>
      {/* 좌우 문틀 */}
      <mesh position={[-0.12, door.height / 2, 0]}>
        <boxGeometry args={[0.2, door.height + 0.36, 0.4]} />
        <meshStandardMaterial color="#222" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[door.width + 0.12, door.height / 2, 0]}>
        <boxGeometry args={[0.2, door.height + 0.36, 0.4]} />
        <meshStandardMaterial color="#222" roughness={0.7} metalness={0.2} />
      </mesh>
      {/* 슬라이드 패널 그룹 */}
      <group ref={slideRef}>
        {Array.from({ length: panels }).map((_, i) => (
          <mesh
            key={i}
            position={[door.width / 2, panelH * (i + 0.5), 0]}
            castShadow
            onClick={onPick}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { document.body.style.cursor = "auto"; }}
          >
            <boxGeometry args={[door.width - 0.04, panelH - 0.03, 0.08]} />
            <meshStandardMaterial color="#dadcde" roughness={0.55} metalness={0.35} />
          </mesh>
        ))}
        {/* 가운데 작은 윈도우 4개 (위에서 두번째 패널) */}
        {[0, 1, 2, 3].map((k) => (
          <mesh
            key={`w-${k}`}
            position={[door.width * (0.2 + k * 0.2), panelH * (panels - 1 + 0.5), 0.05]}
          >
            <boxGeometry args={[door.width * 0.12, panelH * 0.55, 0.02]} />
            <meshStandardMaterial color="#a8d6e6" emissive="#88bcd0" emissiveIntensity={0.2} transparent opacity={0.85} />
          </mesh>
        ))}
        {/* 손잡이 (가운데 아래) */}
        <mesh position={[door.width / 2, panelH * 0.5, 0.05]}>
          <boxGeometry args={[0.4, 0.06, 0.04]} />
          <meshStandardMaterial color="#444" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

// 가장 가까운 문(작용 가능 거리) 찾기. 가라지는 큰 도어라 인터랙트 거리 더 김.
function nearestDoor(px: number, pz: number) {
  let best: { d: Door3D; dist: number } | null = null;
  for (const d of DOORS_3D) {
    const cx = d.hinge[0] + d.width / 2;
    const cz = d.hinge[1];
    const dist = Math.hypot(cx - px, cz - pz);
    const max = d.kind === "garage" ? 5.5 : 2.5;
    if (dist <= max && (!best || dist < best.dist)) best = { d, dist };
  }
  return best;
}

function DoorPrompt() {
  const playerPos = usePlayerStore((s) => s.pos);
  const open = useDoorStore((s) => s.open);
  const near = nearestDoor(playerPos[0], playerPos[2]);
  if (!near) return null;
  const isOpen = !!open[near.d.id];
  return (
    <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2">
      <div className="px-3 py-1.5 rounded-2xl bg-white/95 border border-black/10 text-xs shadow flex items-center gap-2">
        <span className="font-semibold">🚪 {near.d.label}</span>
        <span className="text-ink/60">— 클릭 또는 <b>E</b> 키로 {isOpen ? "닫기" : "열기"}</span>
      </div>
    </div>
  );
}

/* ───────────────────────── 정적 가구(받침류) ───────────────────────── */

function StaticFurnitureLayer() {
  return (
    <group>
      {STATIC_FURNITURE.map((f, i) => {
        if (f.kind === "kitchenCounter") {
          const [x, y, z] = f.pos;
          const [sx, sy, sz] = f.size;
          const marble = getMarbleTexture();
          const woodSide = getWoodTexture();
          const rotY = f.rotY ?? 0;
          return (
            <group key={i} position={[x, y, z]} rotation={[0, rotY, 0]}>
              {/* 본체 */}
              <mesh position={[0, sy / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[sx, sy, sz]} />
                <meshStandardMaterial map={woodSide} color="#e6dccb" roughness={0.75} />
              </mesh>
              {/* 대리석 상판 */}
              <mesh position={[0, sy + 0.025, 0]} receiveShadow>
                <boxGeometry args={[sx, 0.05, sz]} />
                <meshStandardMaterial map={marble} color="#ffffff" roughness={0.3} metalness={0.2} />
              </mesh>
              {/* 도어 분할선 */}
              {Array.from({ length: Math.max(1, Math.floor(sx / 1.5)) }).map((_, k, arr) => (
                <mesh
                  key={k}
                  position={[-sx / 2 + (sx / arr.length) * (k + 0.5), sy / 2, sz / 2 + 0.001]}
                >
                  <boxGeometry args={[0.04, sy * 0.85, 0.02]} />
                  <meshStandardMaterial color="#b9a886" />
                </mesh>
              ))}
              {/* 손잡이 */}
              {Array.from({ length: Math.max(1, Math.floor(sx / 1.5)) }).map((_, k, arr) => (
                <mesh
                  key={`h-${k}`}
                  position={[-sx / 2 + (sx / arr.length) * (k + 0.5), sy * 0.7, sz / 2 + 0.05]}
                >
                  <boxGeometry args={[0.4, 0.04, 0.04]} />
                  <meshStandardMaterial color="#aaa" metalness={0.8} roughness={0.25} />
                </mesh>
              ))}
              {/* 베이스 그림자선 */}
              <mesh position={[0, 0.02, 0]}>
                <boxGeometry args={[sx + 0.04, 0.04, sz + 0.04]} />
                <meshStandardMaterial color="#3a2a22" />
              </mesh>
            </group>
          );
        }
        if (f.kind === "nightstand") {
          const [x, y, z] = f.pos;
          const rotY = f.rotY ?? 0;
          return (
            <group key={i} position={[x, y, z]} rotation={[0, rotY, 0]}>
              <mesh position={[0, 0.275, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.8, 0.55, 0.6]} />
                <meshStandardMaterial color="#7c5a3a" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.4, 0.31]}>
                <boxGeometry args={[0.7, 0.18, 0.04]} />
                <meshStandardMaterial color="#5a3f24" />
              </mesh>
              <mesh position={[0, 0.4, 0.34]}>
                <sphereGeometry args={[0.04, 10, 10]} />
                <meshStandardMaterial color="#caa860" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          );
        }
        if (f.kind === "tvConsole") {
          const [x, y, z] = f.pos;
          const [sx, sy, sz] = f.size;
          const rotY = f.rotY ?? 0;
          return (
            <group key={i} position={[x, y, z]} rotation={[0, rotY, 0]}>
              <mesh position={[0, sy / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[sx, sy, sz]} />
                <meshStandardMaterial color="#2b1e16" roughness={0.4} metalness={0.15} />
              </mesh>
              <mesh position={[0, sy + 0.02, 0]}>
                <boxGeometry args={[sx, 0.04, sz]} />
                <meshStandardMaterial color="#1a1310" roughness={0.3} metalness={0.4} />
              </mesh>
              {/* 황동 다리 4개 (디테일, 그림자 OFF) */}
              {[[-sx / 2 + 0.2, -sz / 2 + 0.2], [sx / 2 - 0.2, -sz / 2 + 0.2], [-sx / 2 + 0.2, sz / 2 - 0.2], [sx / 2 - 0.2, sz / 2 - 0.2]].map(([px, pz], k) => (
                <mesh key={k} position={[px, 0.06, pz]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.12, 6]} />
                  <meshStandardMaterial color="#caa860" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>
          );
        }
        if (f.kind === "step") {
          const [x, y, z] = f.pos;
          const [sx, sy, sz] = f.size;
          return (
            <mesh
              key={i}
              position={[x, y + sy / 2, z]}
              receiveShadow
            >
              <boxGeometry args={[sx, sy, sz]} />
              <meshStandardMaterial color="#9a8e7a" />
            </mesh>
          );
        }
        return null;
      })}
    </group>
  );
}

/* ───────────────────────── 데코(나무 등) ───────────────────────── */

function Decor() {
  return (
    <group>
      {TREE_POSITIONS.map(([x, z], i) => (
        <Tree key={`tree-${i}`} x={x} z={z} variant={i % 3} />
      ))}
      {LAMP_POSITIONS.map(([x, z], i) => (
        <Lamp key={`lamp-${i}`} x={x} z={z} />
      ))}
      {/* 진입로 포장 (점선 마커 느낌) */}
      {[18, 24, 30, 36].map((z) => (
        <mesh
          key={`stripe-${z}`}
          position={[0, 0.02, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.4, 1.2]} />
          <meshStandardMaterial color="#fff" />
        </mesh>
      ))}
    </group>
  );
}

function Tree({ x, z, variant = 0 }: { x: number; z: number; variant?: number }) {
  // 활엽수 (둥근 캐노피) — 클러스터로 자연스러움
  if (variant === 1) {
    return (
      <group position={[x, 0, z]}>
        {/* 줄기 */}
        <mesh position={[0, 1.3, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.45, 2.6, 10]} />
          <meshStandardMaterial color="#5a3a22" roughness={0.95} />
        </mesh>
        {/* 가지 라인(살짝) */}
        <mesh position={[0.25, 2.1, 0.1]} rotation={[0.2, 0, 0.4]}>
          <cylinderGeometry args={[0.06, 0.08, 0.7, 6]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* 캐노피 클러스터 */}
        <mesh position={[0, 3.0, 0]} castShadow>
          <sphereGeometry args={[1.6, 14, 12]} />
          <meshStandardMaterial color="#4a8c3a" roughness={0.85} />
        </mesh>
        <mesh position={[0.85, 3.3, 0.4]} castShadow>
          <sphereGeometry args={[1.0, 12, 10]} />
          <meshStandardMaterial color="#56a248" roughness={0.85} />
        </mesh>
        <mesh position={[-0.7, 3.1, 0.4]} castShadow>
          <sphereGeometry args={[0.95, 12, 10]} />
          <meshStandardMaterial color="#3f7d3a" roughness={0.85} />
        </mesh>
        <mesh position={[0.0, 3.7, -0.6]} castShadow>
          <sphereGeometry args={[0.85, 12, 10]} />
          <meshStandardMaterial color="#62b552" roughness={0.85} />
        </mesh>
        <mesh position={[0.4, 2.6, -0.5]}>
          <sphereGeometry args={[0.7, 10, 8]} />
          <meshStandardMaterial color="#3a7232" roughness={0.85} />
        </mesh>
      </group>
    );
  }
  // 키 작은 둥근 관목형 나무
  if (variant === 2) {
    return (
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.25, 0.8, 8]} />
          <meshStandardMaterial color="#5a3a22" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.2, 0]} castShadow>
          <sphereGeometry args={[1.05, 14, 12]} />
          <meshStandardMaterial color="#3f7d3a" roughness={0.85} />
        </mesh>
        <mesh position={[0.5, 1.45, 0.3]}>
          <sphereGeometry args={[0.7, 10, 10]} />
          <meshStandardMaterial color="#4a8c3a" roughness={0.85} />
        </mesh>
        <mesh position={[-0.45, 1.4, 0.2]}>
          <sphereGeometry args={[0.65, 10, 10]} />
          <meshStandardMaterial color="#56a248" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.7, -0.4]}>
          <sphereGeometry args={[0.6, 10, 10]} />
          <meshStandardMaterial color="#62b552" roughness={0.85} />
        </mesh>
      </group>
    );
  }
  // 침엽수 (콘 다층)
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.4, 2.8, 10]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.95} />
      </mesh>
      {/* 4단 콘 (점점 작아짐) */}
      <mesh position={[0, 3.0, 0]} castShadow>
        <coneGeometry args={[1.9, 1.7, 14]} />
        <meshStandardMaterial color="#2f6a2a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.8, 0]} castShadow>
        <coneGeometry args={[1.55, 1.4, 14]} />
        <meshStandardMaterial color="#3f7d3a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.5, 0]} castShadow>
        <coneGeometry args={[1.2, 1.2, 14]} />
        <meshStandardMaterial color="#4f9a4a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 5.2, 0]} castShadow>
        <coneGeometry args={[0.85, 1.0, 14]} />
        <meshStandardMaterial color="#5fb058" roughness={0.85} />
      </mesh>
      <mesh position={[0, 6.0, 0]} castShadow>
        <coneGeometry args={[0.5, 0.7, 12]} />
        <meshStandardMaterial color="#6cc266" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Lamp({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 3, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <sphereGeometry args={[0.25, 10, 10]} />
        <meshStandardMaterial
          color="#fff7b2"
          emissive="#fff2a8"
          emissiveIntensity={0.6}
        />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 핫스팟 픽업 박스 크기 ───────────────────────── */

function pickerSizeFor(id: string): [number, number, number] {
  // 가구 윤곽보다 살짝 큰 클릭 영역. 너무 크면 옆 핫스팟이 같이 잡히니 적당히.
  const TABLE: Record<string, [number, number, number]> = {
    // 거실
    "lv-sofa": [3.8, 1.4, 1.6],
    "lv-tv": [2.8, 2.4, 0.8],
    "lv-rug": [4.8, 0.3, 4.8],
    "lv-lamp": [0.8, 2.4, 0.8],
    "lv-plant": [1.2, 1.6, 1.2],
    "lv-speaker": [2.6, 0.6, 0.6],
    // 다이닝
    "dn-table": [3.2, 1, 1.8],
    "dn-wine": [1, 1.9, 0.9],
    // 주방
    "kt-fridge": [1.7, 2.3, 1.5],
    "kt-pantry": [1.5, 2.3, 1.2],
    "kt-sink": [1.4, 0.6, 0.9],
    "kt-stove": [1.3, 0.4, 1.1],
    "kt-coffee": [0.7, 0.8, 0.6],
    "kt-pot": [0.7, 0.6, 0.7],
    // 욕실
    "bt-toilet": [0.9, 1.05, 1.1],
    "bt-sink": [1.3, 1.2, 0.8],
    "bt-shower": [1.8, 2.1, 1.8],
    "bt-tissue": [0.5, 0.5, 0.5],
    "bt-mirror": [1.3, 1.3, 0.2],
    // 안방
    "bd-bed": [3.2, 1.1, 2.2],
    "bd-dresser": [1.5, 2.2, 0.8],
    "bd-lamp": [0.6, 1, 0.6],
    "bd-diffuser": [0.4, 0.7, 0.4],
    // 서재
    "of-desk": [2.1, 0.85, 1.1],
    "of-chair": [0.8, 1.2, 0.8],
    "of-monitor": [1.5, 0.9, 0.4],
    // 정원
    "gd-fountain": [3.4, 2.2, 3.4],
    "gd-bench": [2.4, 1.2, 0.8],
    "gd-grill": [1.4, 1.5, 1],
    "gd-plant": [1.2, 1.4, 1.2],
    "gd-tent": [3.4, 1.8, 3.4],
    "dr-mailbox": [0.6, 1.6, 0.6],
    // 차고/창고/현관
    "ga-car": [4.4, 1.6, 2],
    "ga-bike": [1.6, 1.2, 0.4],
    "ga-tools": [1.1, 1.1, 0.7],
    "wh-boxes": [1.4, 1.6, 1.4],
    "wh-cleaner": [0.4, 1.5, 0.4],
    "wh-camp": [1.4, 1.4, 1.2],
    "en-shoes": [1.5, 1.3, 0.7],
    "en-umbrella": [0.5, 1.2, 0.5],
  };
  return TABLE[id] ?? [1.2, 1.2, 1.2];
}

/* ───────────────────────── 핫스팟 레이어 ───────────────────────── */

function HotspotsLayer({
  onPick,
  setBubble,
}: {
  onPick: (hs: Hotspot3D, slot: ResolvedSlot) => void;
  setBubble: (s: string | null) => void;
}) {
  const { items, showroomMode, session } = useApp();
  const playerPos = usePlayerStore((s) => s.pos);

  // 가장 가까운 핫스팟 + 거리
  const nearest = useMemo(() => {
    let best: { h: Hotspot3D; d: number } | null = null;
    for (const h of HOTSPOTS_3D) {
      const dx = h.position[0] - playerPos[0];
      const dz = h.position[2] - playerPos[2];
      const d = Math.hypot(dx, dz);
      if (!best || d < best.d) best = { h, d };
    }
    return best && best.d < 3.5 ? best : null;
  }, [playerPos]);

  // 말풍선 갱신
  useEffect(() => {
    if (!nearest) {
      setBubble(null);
      return;
    }
    const last = session.lastShownAt[nearest.h.id] ?? 0;
    if (Date.now() - last < RULES.hotspotCooldownMs) {
      setBubble(null);
      return;
    }
    const slot = resolveSlot(nearest.h, items, showroomMode, session.dismissed);
    if (slot.kind === "none") {
      setBubble(null);
      return;
    }
    if (slot.kind === "A" && session.shownA >= RULES.maxA) return setBubble(null);
    if (slot.kind === "B" && session.shownB >= RULES.maxB) return setBubble(null);
    if (slot.kind === "A") {
      setBubble(
        `${nearest.h.label} 근처 — ${slot.item.name} ${
          slot.item.status === "out" ? "다 떨어졌어요" : "곧 필요할 것 같아요"
        }`
      );
    } else {
      setBubble(`${nearest.h.label} — ${slot.item.copy}`);
    }
  }, [nearest, items, showroomMode, session, setBubble]);

  return (
    <group>
      {HOTSPOTS_3D.map((h) => (
        <HotspotMesh
          key={h.id}
          hs={h}
          highlight={nearest?.h.id === h.id}
          onClick={() => {
            triggerTouch();
            const slot = resolveSlot(h, items, showroomMode, session.dismissed);
            onPick(h, slot);
          }}
        />
      ))}
    </group>
  );
}

function HotspotMesh({
  hs,
  highlight,
  onClick,
}: {
  hs: Hotspot3D;
  highlight: boolean;
  onClick: () => void;
}) {
  const { items, showroomMode, session } = useApp();
  const slot = resolveSlot(hs, items, showroomMode, session.dismissed);
  const hasMark = slot.kind !== "none";
  const markColor = slot.kind === "A" ? "#ff6b6b" : "#f4b400";
  const ringRef = useRef<THREE.Mesh>(null);
  const pickerSize = pickerSizeFor(hs.id);

  useFrame(({ clock }) => {
    if (!ringRef.current || !hasMark) return;
    const t = clock.elapsedTime;
    ringRef.current.scale.setScalar(0.85 + Math.sin(t * 3) * 0.12);
  });

  // hs.position[1] = "가구가 놓일 받침의 높이". 0 = 바닥, 1.0 = 카운터 위, 0.55 = 협탁 위 등.
  const pos: [number, number, number] = hs.position;
  const rot: [number, number, number] = [0, hs.rotationY ?? 0, 0];

  return (
    <group position={pos} rotation={rot}>
      <FurnitureMesh hs={hs} />
      {/* 클릭/하이라이트용 투명 박스 (실제 메시 위에 덮어서 픽 안정화) */}
      <mesh
        position={[0, pickerSize[1] / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <boxGeometry args={pickerSize} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={highlight ? 0.08 : 0}
          emissive={highlight ? "#ffffff" : "#000000"}
          emissiveIntensity={highlight ? 0.05 : 0}
          depthWrite={false}
        />
      </mesh>
      {hasMark && (
        <mesh ref={ringRef} position={[0, pickerSize[1] + 0.5, 0]}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial
            color={markColor}
            emissive={markColor}
            emissiveIntensity={0.7}
          />
        </mesh>
      )}
    </group>
  );
}

/* ───────────────────────── 플레이어 + 카메라 ───────────────────────── */

import { create } from "zustand";

type PlayerStore = {
  pos: [number, number, number];
  setPos: (p: [number, number, number]) => void;
};
const usePlayerStore = create<PlayerStore>((set) => ({
  pos: [0, 0, 36],
  setPos: (p) => set({ pos: p }),
}));

if (typeof window !== "undefined") {
  // 디버그 / 자동화용 — 콘솔에서 위치 확인·텔레포트 가능
  (window as unknown as { __playerStore?: typeof usePlayerStore }).__playerStore = usePlayerStore;
}

type Controls = "forward" | "backward" | "left" | "right" | "boost" | "interact" | "toggleView" | "toggleLook" | "toggleDrive";

type ViewMode = "first" | "third";

const useViewStore = create<{ mode: ViewMode; setMode: (m: ViewMode) => void; locked: boolean; setLocked: (b: boolean) => void }>((set) => ({
  mode: "third",
  setMode: (m) => set({ mode: m }),
  locked: false,
  setLocked: (b) => set({ locked: b }),
}));

// 가구 만지는 모션 트리거 — HotspotMesh.onClick 등에서 trigger() 호출
const useTouchStore = create<{ at: number; trigger: () => void }>((set) => ({
  at: 0,
  trigger: () => set({ at: performance.now() / 1000 }),
}));
export const triggerTouch = () => useTouchStore.getState().trigger();

// 도어 상태(휘발성). open[id] === true 면 열림.
const useDoorStore = create<{
  open: Record<string, boolean>;
  toggle: (id: string) => void;
}>((set) => ({
  open: Object.fromEntries(DOORS_3D.map((d) => [d.id, false])),
  toggle: (id) =>
    set((s) => ({ open: { ...s.open, [id]: !s.open[id] } })),
}));

// ───── 차 운전 상태(휘발성) ─────
// pos: 차 중심 (x, z). heading: y축 회전(라디안). 0=+x 정면, π/2=+z 정면.
// 초기값은 가라지 안, 헤드라이트가 가라지 도어(+z)를 향함.
type VehicleState = {
  driving: boolean;
  pos: [number, number];
  heading: number;
  speed: number;
  setDriving: (v: boolean) => void;
  setKinematic: (pos: [number, number], heading: number, speed: number) => void;
};
const CAR_INIT_POS: [number, number] = [-37, 10];
const CAR_INIT_HEADING = Math.PI / 2; // +z 방향(가라지 도어 쪽)
const CAR_HALF = { x: 2.2, z: 1.0 }; // 충돌용 박스 반쪽 (4.4 × 2.0)
const useVehicleStore = create<VehicleState>((set) => ({
  driving: false,
  pos: CAR_INIT_POS,
  heading: CAR_INIT_HEADING,
  speed: 0,
  setDriving: (v) => set({ driving: v }),
  setKinematic: (pos, heading, speed) => set({ pos, heading, speed }),
}));


function Player({
  onAreaChange,
}: {
  onAreaChange: (id: AreaId | null, name: string) => void;
}) {
  const meshRef = useRef<THREE.Group>(null);
  const [sub, get] = useKeyboardControls<Controls>();
  const { camera, gl } = useThree();
  const setPos = usePlayerStore((s) => s.setPos);
  const lastArea = useRef<AreaId | null>(null);

  // 카메라 yaw/pitch (마우스 회전)
  // yaw=0 일 때 forward = (0, 0, -1) (-z 방향, 집을 바라봄)
  const yaw = useRef(0);
  const pitch = useRef(-0.25);
  const viewMode = useRef<ViewMode>("third");
  const setMode = useViewStore((s) => s.setMode);
  const setLocked = useViewStore((s) => s.setLocked);

  // 애니메이션용 부품 ref + 상태
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const walkPhase = useRef(0);
  const movingAmt = useRef(0); // 0~1 부드러운 이동 강도
  const touchAt = useTouchStore((s) => s.at);

  // 시점 토글 (V 키) — 1인칭 진입 시 잠금 해제, 3인칭 진입 시 잠금 강제 해제
  useEffect(() => {
    const unsub = sub(
      (state) => state.toggleView,
      (pressed) => {
        if (!pressed) return;
        viewMode.current = viewMode.current === "third" ? "first" : "third";
        setMode(viewMode.current);
        if (document.pointerLockElement) document.exitPointerLock();
      }
    );
    return unsub;
  }, [sub, setMode]);

  // 1인칭 전용: T 키로 마우스 잠금(=시야 회전 모드) 토글
  useEffect(() => {
    const unsub = sub(
      (state) => state.toggleLook,
      (pressed) => {
        if (!pressed) return;
        if (viewMode.current !== "first") return;
        const canvas = gl.domElement;
        if (document.pointerLockElement === canvas) {
          document.exitPointerLock();
        } else {
          canvas.requestPointerLock();
        }
      }
    );
    return unsub;
  }, [sub, gl]);

  // E 키: 가장 가까운 문 토글 (인터랙트)
  useEffect(() => {
    const unsub = sub(
      (state) => state.interact,
      (pressed) => {
        if (!pressed) return;
        const p = meshRef.current?.position;
        if (!p) return;
        const near = nearestDoor(p.x, p.z);
        if (near) {
          useDoorStore.getState().toggle(near.d.id);
          triggerTouch();
        }
      }
    );
    return unsub;
  }, [sub]);

  // F 키: 차 탑승/하차 토글
  useEffect(() => {
    const unsub = sub(
      (state) => state.toggleDrive,
      (pressed) => {
        if (!pressed) return;
        const v = useVehicleStore.getState();
        if (v.driving) {
          // 하차: 캐릭터를 차의 좌측(차 진행방향 기준 +90°) 1.8m에 배치
          const sideX = -Math.sin(v.heading) * 1.8 + v.pos[0];
          const sideZ =  Math.cos(v.heading) * 1.8 + v.pos[1];
          if (meshRef.current) {
            meshRef.current.position.set(sideX, 0, sideZ);
          }
          useVehicleStore.getState().setDriving(false);
        } else {
          // 탑승: 차에 6m 이내일 때만
          const p = meshRef.current?.position;
          if (!p) return;
          const dx = p.x - v.pos[0];
          const dz = p.z - v.pos[1];
          if (Math.hypot(dx, dz) <= 6) {
            useVehicleStore.getState().setDriving(true);
          }
        }
      }
    );
    return unsub;
  }, [sub]);

  // 마우스 입력: 3인칭=우클릭 hold, 1인칭=pointerLock 상태에서만 회전
  useEffect(() => {
    const canvas = gl.domElement;
    let rightHold = false;

    const onContext = (e: MouseEvent) => e.preventDefault();
    const onDown = (e: MouseEvent) => {
      if (e.button === 2) rightHold = true;
    };
    const onUp = (e: MouseEvent) => {
      if (e.button === 2) rightHold = false;
    };
    const onLockChange = () => {
      setLocked(document.pointerLockElement === canvas);
    };
    const onMove = (e: MouseEvent) => {
      const sens = 0.0022;
      const isFP = viewMode.current === "first";
      const isLocked = document.pointerLockElement === canvas;
      const active = isFP ? isLocked : rightHold;
      if (!active) return;
      yaw.current -= e.movementX * sens;
      pitch.current -= e.movementY * sens;
      const lim = Math.PI / 2 - 0.05;
      pitch.current = Math.max(-lim, Math.min(lim, pitch.current));
    };

    canvas.addEventListener("contextmenu", onContext);
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("mousemove", onMove);
    return () => {
      canvas.removeEventListener("contextmenu", onContext);
      canvas.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("mousemove", onMove);
    };
  }, [gl, setLocked]);

  useEffect(() => {
    camera.position.set(0, 12, 50);
    camera.lookAt(0, 0, 36);
  }, [camera]);

  useFrame((state, dt) => {
    if (!meshRef.current) return;
    const k = get();
    const veh = useVehicleStore.getState();

    // ── 운전 모드 ──
    if (veh.driving) {
      // 가속: W=가속, S=감속/후진. boost(Shift)는 최대 속도 부스트.
      const accel = 14;
      const maxFwd = k.boost ? 22 : 14;
      const maxRev = -7;
      const friction = 1.6;
      let speed = veh.speed;
      const throttle = (k.forward ? 1 : 0) - (k.backward ? 1 : 0);
      if (throttle !== 0) {
        speed += throttle * accel * dt;
      } else {
        // 마찰 감속
        const sign = Math.sign(speed);
        speed -= sign * Math.min(Math.abs(speed), friction * dt);
      }
      speed = Math.max(maxRev, Math.min(maxFwd, speed));

      // 조향 — 속도에 비례한 yaw 변화. 후진 시 반대로.
      const steer = (k.left ? 1 : 0) - (k.right ? 1 : 0);
      const turnRate = 1.8; // rad/s @ full steer
      let heading = veh.heading + steer * turnRate * dt * Math.min(1, Math.abs(speed) / 8) * Math.sign(speed || 1);

      // 이동 시도 — 충돌 시 그 축 정지
      let nx = veh.pos[0] + Math.cos(heading) * speed * dt;
      let nz = veh.pos[1] + Math.sin(heading) * speed * dt;
      const openDoors = useDoorStore.getState().open;
      const R = 1.6; // 차 충돌 반경(보수적)
      const inWorld =
        nx >= WORLD_BOUNDS.minX + R && nx <= WORLD_BOUNDS.maxX - R &&
        nz >= WORLD_BOUNDS.minZ + R && nz <= WORLD_BOUNDS.maxZ - R;
      if (!inWorld || isBlocked(nx, veh.pos[1], R, openDoors)) {
        nx = veh.pos[0];
        speed *= 0.3;
      }
      if (!inWorld || isBlocked(nx, nz, R, openDoors)) {
        nz = veh.pos[1];
        speed *= 0.3;
      }
      useVehicleStore.getState().setKinematic([nx, nz], heading, speed);

      // 캐릭터 위치를 차에 부착 (안 보이게 하긴 하지만 area 판정용)
      meshRef.current.position.set(nx, 0, nz);

      // 카메라: 차 뒤 (heading 반대), 위로. 차고/창고 안이면 더 높이.
      const carArea = pickArea(nx, nz);
      const inCovered = carArea?.id === "garage" || carArea?.id === "warehouse";
      const camDist = inCovered ? 6 : 8;
      const camHeight = inCovered ? 7 : 4;
      const cx = nx - Math.cos(heading) * camDist;
      const cz = nz - Math.sin(heading) * camDist;
      const target = new THREE.Vector3(cx, camHeight, cz);
      camera.position.lerp(target, 0.18);
      camera.lookAt(nx, 1.2, nz);

      // 영역 판정
      const cur = pickArea(nx, nz);
      if (cur?.id !== lastArea.current) {
        lastArea.current = cur?.id ?? null;
        onAreaChange(cur?.id ?? null, cur?.name ?? "외부");
      }
      if (Math.floor(state.clock.elapsedTime * 10) % 2 === 0) {
        setPos([nx, 0, nz]);
      }
      return;
    }

    // 입력(forward/backward/left/right) — yaw 기준 이동
    const moveF = (k.forward ? 1 : 0) - (k.backward ? 1 : 0);
    const moveR = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    let vx = 0;
    let vz = 0;
    if (moveF !== 0 || moveR !== 0) {
      // forward = -z when yaw=0; rotated by yaw
      const fx = -Math.sin(yaw.current);
      const fz = -Math.cos(yaw.current);
      const rx = Math.cos(yaw.current);
      const rz = -Math.sin(yaw.current);
      vx = fx * moveF + rx * moveR;
      vz = fz * moveF + rz * moveR;
      const len = Math.hypot(vx, vz);
      if (len > 0) {
        vx /= len;
        vz /= len;
      }
    }

    let actualSpeed = 0;
    if (vx !== 0 || vz !== 0) {
      const speed = (k.boost ? 12 : 6) * dt;
      const cur = meshRef.current.position;
      const R = 0.5;
      const STEPS = 4;
      const stepX = (vx * speed) / STEPS;
      const stepZ = (vz * speed) / STEPS;
      const beforeX = cur.x;
      const beforeZ = cur.z;
      const openDoors = useDoorStore.getState().open;
      for (let i = 0; i < STEPS; i++) {
        const tryX = cur.x + stepX;
        if (
          tryX >= WORLD_BOUNDS.minX &&
          tryX <= WORLD_BOUNDS.maxX &&
          !isBlocked(tryX, cur.z, R, openDoors)
        ) {
          cur.x = tryX;
        }
        const tryZ = cur.z + stepZ;
        if (
          tryZ >= WORLD_BOUNDS.minZ &&
          tryZ <= WORLD_BOUNDS.maxZ &&
          !isBlocked(cur.x, tryZ, R, openDoors)
        ) {
          cur.z = tryZ;
        }
      }
      actualSpeed = Math.hypot(cur.x - beforeX, cur.z - beforeZ) / Math.max(dt, 1e-4);
    }
    // 캐릭터는 항상 yaw 방향(앞)을 봄
    meshRef.current.rotation.y = yaw.current;

    // ── 사지 애니메이션 ──
    const moving = actualSpeed > 0.5;
    const targetMov = moving ? Math.min(1, actualSpeed / 7) : 0;
    movingAmt.current = THREE.MathUtils.lerp(movingAmt.current, targetMov, 0.18);
    const cycleSpeed = 9 + actualSpeed * 0.6;
    walkPhase.current += dt * cycleSpeed * movingAmt.current;
    const swing = Math.sin(walkPhase.current) * 0.7 * movingAmt.current;
    const armSwing = Math.sin(walkPhase.current) * 0.55 * movingAmt.current;
    if (leftLegRef.current)  leftLegRef.current.rotation.x  =  swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current)  leftArmRef.current.rotation.x  = -armSwing;
    if (rightArmRef.current) rightArmRef.current.rotation.x =  armSwing;
    // 살짝 위아래 바운스
    if (bodyRef.current) {
      const bob = Math.abs(Math.sin(walkPhase.current * 2)) * 0.05 * movingAmt.current;
      bodyRef.current.position.y = bob;
    }

    // ── 만지는 모션 (touchAt 후 0.6초간 우팔 앞으로 뻗기) ──
    const TOUCH_DUR = 0.6;
    const tNow = state.clock.elapsedTime;
    if (touchAt > 0 && rightArmRef.current) {
      const elapsed = tNow - touchAt;
      if (elapsed >= 0 && elapsed <= TOUCH_DUR) {
        const t = elapsed / TOUCH_DUR; // 0~1
        // 0→1→0 곡선 (앞으로 뻗었다 돌아옴)
        const reach = Math.sin(t * Math.PI);
        // 음수 = 앞(-z) 방향으로 뻗음 (캐릭터가 -z 봄)
        rightArmRef.current.rotation.x = -armSwing * (1 - reach) - (Math.PI / 2) * reach;
        // 살짝 안쪽으로 모음
        rightArmRef.current.rotation.z = -0.15 * reach;
      } else {
        rightArmRef.current.rotation.z = 0;
      }
    }

    // 카메라
    const p = meshRef.current.position;
    if (viewMode.current === "first") {
      // 1인칭: 캐릭터 머리 위치
      camera.position.set(p.x, 1.65, p.z);
      const dirX = -Math.sin(yaw.current) * Math.cos(pitch.current);
      const dirY = Math.sin(pitch.current);
      const dirZ = -Math.cos(yaw.current) * Math.cos(pitch.current);
      camera.lookAt(p.x + dirX, 1.65 + dirY, p.z + dirZ);
    } else {
      // 3인칭: 캐릭터 뒤 + 위 (yaw 기준). 벽이 가리면 카메라 거리 단축.
      // 차고/창고는 천장이 없으므로 카메라가 위로 올라가도록 height min 보정.
      const inGarageOrShed = (() => {
        const a = pickArea(p.x, p.z);
        return a?.id === "garage" || a?.id === "warehouse";
      })();
      let dist = 6.5;
      const stepBack = 0.4;
      const openDoors = useDoorStore.getState().open;
      for (let d = dist; d >= 1.6; d -= stepBack) {
        const tx = p.x + Math.sin(yaw.current) * d;
        const tz = p.z + Math.cos(yaw.current) * d;
        const inWorld =
          tx >= WORLD_BOUNDS.minX &&
          tx <= WORLD_BOUNDS.maxX &&
          tz >= WORLD_BOUNDS.minZ &&
          tz <= WORLD_BOUNDS.maxZ;
        if (inWorld && !isBlocked(tx, tz, 0.3, openDoors)) {
          dist = d;
          break;
        }
      }
      let height = 2.6 - pitch.current * 3;
      if (inGarageOrShed) height = Math.max(height, 4.5); // 차고/창고 벽(3m) 위로
      const ox = Math.sin(yaw.current) * dist;
      const oz = Math.cos(yaw.current) * dist;
      const camTarget = new THREE.Vector3(p.x + ox, 1.4 + height, p.z + oz);
      camera.position.lerp(camTarget, 0.25);
      camera.lookAt(p.x, 1.4, p.z);
    }

    // 영역 판정
    const cur = pickArea(p.x, p.z);
    if (cur?.id !== lastArea.current) {
      lastArea.current = cur?.id ?? null;
      onAreaChange(cur?.id ?? null, cur?.name ?? "외부");
    }

    // 위치 스토어 동기화 (10Hz)
    if (Math.floor(state.clock.elapsedTime * 10) % 2 === 0) {
      setPos([p.x, p.y, p.z]);
    }
  });

  // 1인칭 또는 운전 중에는 캐릭터 메시 숨김
  const mode = useViewStore((s) => s.mode);
  const driving = useVehicleStore((s) => s.driving);
  return (
    <group ref={meshRef} position={[0, 0, 36]} visible={mode === "third" && !driving}>
      {/* 그림자/바운스를 받는 내부 그룹 (걸을 때 위아래 살짝 흔들림) */}
      <group ref={bodyRef}>
        <Character
          leftArmRef={leftArmRef}
          rightArmRef={rightArmRef}
          leftLegRef={leftLegRef}
          rightLegRef={rightLegRef}
        />
      </group>
    </group>
  );
}

/* ───────────────────────── 캐릭터(사람형) ───────────────────────── */

const SKIN = "#f6d6b4";
const SHIRT = "#3a6ea5";
const PANTS = "#2a3344";
const SHOE = "#1a1a1a";
const HAIR = "#4a3225";

function Character({
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
}: {
  leftArmRef: MutableRefObject<THREE.Group | null>;
  rightArmRef: MutableRefObject<THREE.Group | null>;
  leftLegRef: MutableRefObject<THREE.Group | null>;
  rightLegRef: MutableRefObject<THREE.Group | null>;
}) {
  // 정면(코) 방향 = -z (yaw=0 일 때 캐릭터가 -z 향함)
  return (
    <group>
      {/* 다리 (hip) — 회전축이 hip 위치 (y=0.6) */}
      <group ref={leftLegRef} position={[-0.16, 0.6, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <boxGeometry args={[0.22, 0.55, 0.22]} />
          <meshStandardMaterial color={PANTS} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, -0.58, -0.05]}>
          <boxGeometry args={[0.26, 0.1, 0.4]} />
          <meshStandardMaterial color={SHOE} roughness={0.7} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.16, 0.6, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <boxGeometry args={[0.22, 0.55, 0.22]} />
          <meshStandardMaterial color={PANTS} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, -0.58, -0.05]}>
          <boxGeometry args={[0.26, 0.1, 0.4]} />
          <meshStandardMaterial color={SHOE} roughness={0.7} />
        </mesh>
      </group>

      {/* 골반 / 허리 (벨트) */}
      <mesh castShadow position={[0, 0.62, 0]}>
        <boxGeometry args={[0.55, 0.1, 0.32]} />
        <meshStandardMaterial color="#222" roughness={0.7} />
      </mesh>

      {/* 몸통 (셔츠) */}
      <mesh castShadow position={[0, 1.08, 0]}>
        <boxGeometry args={[0.7, 0.85, 0.36]} />
        <meshStandardMaterial color={SHIRT} roughness={0.78} />
      </mesh>
      {/* 셔츠 칼라/지퍼 라인 */}
      <mesh position={[0, 1.4, 0.181]}>
        <boxGeometry args={[0.32, 0.18, 0.005]} />
        <meshStandardMaterial color="#284f7a" />
      </mesh>
      <mesh position={[0, 1.05, 0.182]}>
        <boxGeometry args={[0.02, 0.55, 0.005]} />
        <meshStandardMaterial color="#1a3454" />
      </mesh>

      {/* 팔 (어깨) — 회전축이 어깨 위치 */}
      <group ref={leftArmRef} position={[-0.45, 1.45, 0]}>
        {/* 상박 (소매: 셔츠색) */}
        <mesh castShadow position={[0, -0.25, 0]}>
          <boxGeometry args={[0.18, 0.55, 0.18]} />
          <meshStandardMaterial color={SHIRT} roughness={0.78} />
        </mesh>
        {/* 손목/손 (살색) */}
        <mesh castShadow position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.45, 1.45, 0]}>
        <mesh castShadow position={[0, -0.25, 0]}>
          <boxGeometry args={[0.18, 0.55, 0.18]} />
          <meshStandardMaterial color={SHIRT} roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
      </group>

      {/* 목 */}
      <mesh castShadow position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.09, 0.1, 0.14, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.9} />
      </mesh>

      {/* 머리 */}
      <group position={[0, 1.85, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.21, 24, 24]} />
          <meshStandardMaterial color={SKIN} roughness={0.85} />
        </mesh>
        {/* 머리카락 (위쪽 + 옆 약간 흘러내림) */}
        <mesh castShadow position={[0, 0.06, 0.0]} scale={[1.05, 0.95, 1.1]}>
          <sphereGeometry args={[0.225, 22, 18, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
          <meshStandardMaterial color={HAIR} roughness={0.92} />
        </mesh>
        {/* 앞머리 (살짝 비스듬) */}
        <mesh castShadow position={[0.03, 0.13, -0.18]} rotation={[0.4, -0.1, 0]}>
          <boxGeometry args={[0.27, 0.06, 0.12]} />
          <meshStandardMaterial color={HAIR} roughness={0.92} />
        </mesh>
        {/* 귀 좌/우 */}
        <mesh castShadow position={[-0.21, 0.0, 0.02]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0.21, 0.0, 0.02]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        {/* 눈 — 흰자 + 동공 */}
        <mesh position={[-0.07, 0.025, -0.188]}>
          <sphereGeometry args={[0.034, 12, 12]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.07, 0.025, -0.188]}>
          <sphereGeometry args={[0.034, 12, 12]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.07, 0.025, -0.213]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0.07, 0.025, -0.213]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        {/* 눈썹 */}
        <mesh position={[-0.07, 0.085, -0.205]} rotation={[0, 0, -0.1]}>
          <boxGeometry args={[0.075, 0.014, 0.01]} />
          <meshStandardMaterial color="#3a2818" />
        </mesh>
        <mesh position={[0.07, 0.085, -0.205]} rotation={[0, 0, 0.1]}>
          <boxGeometry args={[0.075, 0.014, 0.01]} />
          <meshStandardMaterial color="#3a2818" />
        </mesh>
        {/* 코 */}
        <mesh position={[0, -0.015, -0.21]}>
          <coneGeometry args={[0.028, 0.07, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        {/* 입 (살짝 미소 — 두 작은 박스로 곡선 느낌) */}
        <mesh position={[0, -0.085, -0.197]}>
          <boxGeometry args={[0.06, 0.014, 0.008]} />
          <meshStandardMaterial color="#7c3a3a" />
        </mesh>
        <mesh position={[-0.038, -0.078, -0.197]}>
          <boxGeometry args={[0.018, 0.012, 0.008]} />
          <meshStandardMaterial color="#7c3a3a" />
        </mesh>
        <mesh position={[0.038, -0.078, -0.197]}>
          <boxGeometry args={[0.018, 0.012, 0.008]} />
          <meshStandardMaterial color="#7c3a3a" />
        </mesh>
      </group>

      {/* 셔츠 단추 3개 */}
      {[1.2, 1.05, 0.9].map((y, i) => (
        <mesh key={i} position={[0, y, 0.183]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#e8e2d0" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function pickArea(x: number, z: number) {
  for (const a of AREAS) {
    const [x1, z1, x2, z2] = a.rect;
    if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return a;
  }
  return null;
}

"use client";

import * as THREE from "three";
import { Component, Suspense, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import type { Hotspot3D } from "@/data/world3d";
import { getRugTexture } from "./textures";

/**
 * GLB 자산이 있으면 우선 사용. 없으면 절차적 메시(아래 FallbackMesh).
 *
 * 사용법(예: 소파를 GLB로 교체):
 *   1) public/models/sofa.glb 파일 추가 (CC0 자산 권장: Quaternius / Kenney 등)
 *   2) 아래 GLB_MAP에 한 줄 추가:
 *        "lv-sofa": { url: "/models/sofa.glb", scale: 1, yOffset: 0 },
 *
 * 안전: GLB 로드 실패 시 ErrorBoundary가 절차적 메시로 자동 폴백.
 */
const GLB_MAP: Record<string, { url: string; scale?: number; yOffset?: number }> = {
  // "lv-sofa": { url: "/models/sofa.glb", scale: 1, yOffset: 0 },
  // "ga-car":  { url: "/models/car.glb",  scale: 1, yOffset: 0 },
  // "bd-bed":  { url: "/models/bed.glb",  scale: 1, yOffset: 0 },
};

class GLBBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { errored: boolean }> {
  state = { errored: false };
  static getDerivedStateFromError() {
    return { errored: true };
  }
  componentDidCatch() {
    /* swallow */
  }
  render() {
    return this.state.errored ? this.props.fallback : this.props.children;
  }
}

/**
 * 핫스팟 id별 전용 메시.
 * 모든 컴포넌트는 핫스팟의 anchor(바닥 중심)에서 (0,0,0)을 기준으로 그린다.
 * 회전이 필요한 가구는 hotspot 데이터에 추가 회전을 두지 않고 여기서 자체 회전.
 */
export default function FurnitureMesh({ hs }: { hs: Hotspot3D }) {
  const glb = GLB_MAP[hs.id];
  if (glb) {
    return (
      <GLBBoundary fallback={<FallbackMesh hs={hs} />}>
        <Suspense fallback={<FallbackMesh hs={hs} />}>
          <GLBModel url={glb.url} scale={glb.scale ?? 1} yOffset={glb.yOffset ?? 0} />
        </Suspense>
      </GLBBoundary>
    );
  }
  return <FallbackMesh hs={hs} />;
}

function GLBModel({
  url,
  scale,
  yOffset,
}: {
  url: string;
  scale: number;
  yOffset: number;
}) {
  // 모델이 없으면 useGLTF가 throw → Suspense fallback으로 자동 폴백
  const { scene } = useGLTF(url);
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return <primitive object={scene.clone(true)} scale={scale} position={[0, yOffset, 0]} />;
}

function FallbackMesh({ hs }: { hs: Hotspot3D }) {
  switch (hs.id) {
    /* ─── 거실 ─── */
    case "lv-sofa":     return <Sofa />;
    case "lv-tv":       return <TV />;
    case "lv-rug":      return <Rug />;
    case "lv-lamp":     return <FloorLamp />;
    case "lv-plant":    return <Plant big />;
    case "lv-speaker":  return <Soundbar />;

    /* ─── 다이닝 ─── */
    case "dn-table":    return <DiningTable />;
    case "dn-wine":     return <WineCabinet />;

    /* ─── 주방 ─── */
    case "kt-fridge":   return <Fridge />;
    case "kt-sink":     return <KitchenSink />;
    case "kt-stove":    return <Stove />;
    case "kt-pantry":   return <Pantry />;
    case "kt-coffee":   return <CoffeeMachine />;
    case "kt-pot":      return <Pot />;

    /* ─── 욕실 ─── */
    case "bt-toilet":   return <Toilet />;
    case "bt-sink":     return <BathSink />;
    case "bt-shower":   return <Shower />;
    case "bt-tissue":   return <ToiletPaper />;
    case "bt-mirror":   return <Mirror />;

    /* ─── 안방 ─── */
    case "bd-bed":      return <Bed />;
    case "bd-dresser":  return <Dresser />;
    case "bd-lamp":     return <MoodLamp />;
    case "bd-diffuser": return <Diffuser />;

    /* ─── 서재 ─── */
    case "of-desk":     return <Desk />;
    case "of-chair":    return <OfficeChair />;
    case "of-monitor":  return <Monitor />;

    /* ─── 정원 ─── */
    case "gd-fountain": return <Fountain />;
    case "gd-bench":    return <Bench />;
    case "gd-grill":    return <Grill />;
    case "gd-plant":    return <Plant />;
    case "gd-tent":     return <Tent />;

    /* ─── 진입로 ─── */
    case "dr-mailbox":  return <Mailbox />;

    /* ─── 차고 ─── */
    // 차는 별도 DriveableCar 컴포넌트가 store 위치 기반으로 그림. 핫스팟 트리거만 유지.
    case "ga-car":      return null;
    case "ga-bike":     return <Bike />;
    case "ga-tools":    return <ToolBox />;

    /* ─── 창고 ─── */
    case "wh-boxes":    return <StorageBoxes />;
    case "wh-cleaner":  return <Broom />;
    case "wh-camp":     return <CampGear />;

    /* ─── 현관 ─── */
    case "en-shoes":    return <ShoeRack />;
    case "en-umbrella": return <UmbrellaStand />;
  }
  // 매핑 없을 때만 fallback
  return (
    <mesh castShadow position={[0, 0.4, 0]}>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color="#aaa" />
    </mesh>
  );
}

/* ============================ 공통 헬퍼 ============================ */

const M = (props: {
  pos?: [number, number, number];
  rot?: [number, number, number];
  size: [number, number, number];
  color: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) => (
  <mesh
    position={props.pos ?? [0, 0, 0]}
    rotation={props.rot ?? [0, 0, 0]}
    castShadow
    receiveShadow
  >
    <boxGeometry args={props.size} />
    <meshStandardMaterial
      color={props.color}
      roughness={props.rough ?? 0.7}
      metalness={props.metal ?? 0}
      emissive={props.emissive ?? "#000"}
      emissiveIntensity={props.emissiveIntensity ?? 0}
    />
  </mesh>
);

const Cyl = (props: {
  pos?: [number, number, number];
  rot?: [number, number, number];
  rTop: number;
  rBot: number;
  h: number;
  color: string;
  segments?: number;
  metal?: number;
  rough?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) => (
  <mesh
    position={props.pos ?? [0, 0, 0]}
    rotation={props.rot ?? [0, 0, 0]}
    castShadow
    receiveShadow
  >
    <cylinderGeometry args={[props.rTop, props.rBot, props.h, props.segments ?? 16]} />
    <meshStandardMaterial
      color={props.color}
      roughness={props.rough ?? 0.6}
      metalness={props.metal ?? 0}
      emissive={props.emissive ?? "#000"}
      emissiveIntensity={props.emissiveIntensity ?? 0}
    />
  </mesh>
);

const Sph = (props: {
  pos?: [number, number, number];
  r: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  rough?: number;
}) => (
  <mesh position={props.pos ?? [0, 0, 0]} castShadow receiveShadow>
    <sphereGeometry args={[props.r, 16, 16]} />
    <meshStandardMaterial
      color={props.color}
      roughness={props.rough ?? 0.6}
      emissive={props.emissive ?? "#000"}
      emissiveIntensity={props.emissiveIntensity ?? 0}
    />
  </mesh>
);

/* ============================ 거실 ============================ */

function Sofa() {
  const C = "#b07b56";
  const Cs = "#8e6242";
  return (
    <group>
      {/* 좌판 */}
      <M pos={[0, 0.45, 0]} size={[3.6, 0.5, 1.2]} color={C} />
      {/* 등받이 */}
      <M pos={[0, 0.95, -0.5]} size={[3.6, 0.9, 0.25]} color={Cs} />
      {/* 팔걸이 */}
      <M pos={[-1.85, 0.7, 0]} size={[0.25, 0.7, 1.2]} color={Cs} />
      <M pos={[1.85, 0.7, 0]} size={[0.25, 0.7, 1.2]} color={Cs} />
      {/* 쿠션 */}
      <M pos={[-1.1, 0.78, 0.1]} size={[1.2, 0.25, 1]} color={C} />
      <M pos={[1.1, 0.78, 0.1]} size={[1.2, 0.25, 1]} color={C} />
      {/* 다리 */}
      {[-1.6, 1.6].map((x) =>
        [-0.5, 0.5].map((z) => (
          <M
            key={`${x}-${z}`}
            pos={[x, 0.1, z]}
            size={[0.15, 0.2, 0.15]}
            color="#222"
          />
        ))
      )}
    </group>
  );
}

function TV() {
  // 콘솔은 STATIC_FURNITURE의 tvConsole이 그림. 여기는 벽걸이형 화면.
  return (
    <group>
      {/* 베젤 */}
      <M pos={[0, 1.8, 0.04]} size={[2.6, 1.5, 0.05]} color="#111" />
      {/* 화면 */}
      <M
        pos={[0, 1.8, 0.08]}
        size={[2.4, 1.35, 0.04]}
        color="#0a0a0a"
        emissive="#1f3b6b"
        emissiveIntensity={0.4}
      />
      {/* 화면 안 분할(콘텐츠 흉내) */}
      <M pos={[-0.6, 2.2, 0.1]} size={[0.8, 0.4, 0.01]} color="#5b8bd0" emissive="#3a6ab0" emissiveIntensity={0.3} />
      <M pos={[0.6, 1.5, 0.1]} size={[0.6, 0.3, 0.01]} color="#5bd09b" emissive="#3aa06a" emissiveIntensity={0.3} />
    </group>
  );
}

function Rug() {
  const tex = getRugTexture();
  return (
    <mesh
      position={[0, 0.02, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <circleGeometry args={[2.4, 64]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
}

function FloorLamp() {
  return (
    <group>
      <Cyl rBot={0.35} rTop={0.35} h={0.06} color="#444" pos={[0, 0.03, 0]} />
      <Cyl rBot={0.04} rTop={0.04} h={1.8} color="#555" pos={[0, 0.95, 0]} />
      <Cyl rBot={0.35} rTop={0.5} h={0.5} color="#f3e6b3" pos={[0, 2.05, 0]} emissive="#fff2a8" emissiveIntensity={0.6} />
    </group>
  );
}

function Plant({ big = false }: { big?: boolean }) {
  const s = big ? 1 : 0.7;
  return (
    <group scale={[s, s, s]}>
      {/* 화분 */}
      <Cyl rBot={0.3} rTop={0.4} h={0.5} color="#8a4f2c" pos={[0, 0.25, 0]} />
      {/* 잎 */}
      <Sph r={0.45} color="#2f7a3a" pos={[0, 0.95, 0]} />
      <Sph r={0.35} color="#3a8a45" pos={[0.25, 1.15, 0.1]} />
      <Sph r={0.3} color="#3a8a45" pos={[-0.2, 1.1, -0.1]} />
    </group>
  );
}

function Soundbar() {
  return (
    <group>
      <M pos={[0, 0.3, 0]} size={[2.4, 0.25, 0.35]} color="#222" />
      {/* 그릴 점들 */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x) => (
        <Sph key={x} r={0.04} color="#444" pos={[x, 0.3, 0.18]} />
      ))}
    </group>
  );
}

/* ============================ 다이닝 ============================ */

function DiningTable() {
  return (
    <group>
      {/* 상판 */}
      <M pos={[0, 0.75, 0]} size={[3, 0.1, 1.6]} color="#7c5a3a" />
      {/* 다리 4개 */}
      {[-1.3, 1.3].map((x) =>
        [-0.7, 0.7].map((z) => (
          <M key={`${x}-${z}`} pos={[x, 0.35, z]} size={[0.12, 0.7, 0.12]} color="#5a3f24" />
        ))
      )}
      {/* 식기 */}
      <Cyl rBot={0.25} rTop={0.25} h={0.03} color="#fff" pos={[-0.7, 0.82, 0]} />
      <Cyl rBot={0.25} rTop={0.25} h={0.03} color="#fff" pos={[0.7, 0.82, 0]} />
    </group>
  );
}

function WineCabinet() {
  return (
    <group>
      <M pos={[0, 0.9, 0]} size={[0.9, 1.8, 0.7]} color="#3a1f1f" />
      {/* 유리 도어 */}
      <M pos={[0, 0.9, 0.36]} size={[0.7, 1.6, 0.05]} color="#7ea7b3" rough={0.1} metal={0.3} />
      {/* 와인 라인 */}
      {[-0.4, -0.1, 0.2, 0.5].map((y) => (
        <M key={y} pos={[0, 0.6 + y, 0.4]} size={[0.6, 0.04, 0.04]} color="#222" />
      ))}
    </group>
  );
}

/* ============================ 주방 ============================ */

function Fridge() {
  return (
    <group>
      <M pos={[0, 1.1, 0]} size={[1.6, 2.2, 1.4]} color="#eaeaea" rough={0.3} metal={0.3} />
      {/* 위·아래 도어 분리선 */}
      <M pos={[0, 1.6, 0.71]} size={[1.6, 0.04, 0.02]} color="#bbb" />
      {/* 손잡이 */}
      <M pos={[0.6, 1.85, 0.72]} size={[0.06, 0.5, 0.06]} color="#888" metal={0.6} />
      <M pos={[0.6, 1.0, 0.72]} size={[0.06, 0.7, 0.06]} color="#888" metal={0.6} />
    </group>
  );
}

function KitchenSink() {
  // 이제 카운터 위에 놓이는 부분만 그림 (카운터는 STATIC_FURNITURE에서 제공)
  return (
    <group>
      {/* 싱크볼 림 */}
      <M pos={[0, 0.04, 0]} size={[1.2, 0.08, 0.8]} color="#cfcfcf" metal={0.6} rough={0.2} />
      {/* 싱크볼 안 (조금 음각) */}
      <M pos={[0, -0.05, 0]} size={[1.0, 0.18, 0.6]} color="#1a1a1a" />
      {/* 수도꼭지 받침 */}
      <Cyl rBot={0.06} rTop={0.06} h={0.06} color="#aaa" metal={0.8} pos={[0, 0.07, -0.3]} />
      {/* 수도꼭지 기둥 */}
      <Cyl rBot={0.035} rTop={0.035} h={0.45} color="#aaa" metal={0.8} pos={[0, 0.32, -0.3]} />
      {/* 토수구 */}
      <Cyl rBot={0.03} rTop={0.03} h={0.32} color="#aaa" metal={0.8} pos={[0, 0.5, -0.15]} rot={[Math.PI / 2, 0, 0]} />
      {/* 핸들 */}
      <M pos={[0, 0.55, -0.3]} size={[0.18, 0.04, 0.04]} color="#aaa" metal={0.8} />
    </group>
  );
}

function Stove() {
  // 인덕션: 카운터 위 평면 + 버너 4 + 노브 4
  return (
    <group>
      {/* 평면 유리 상판 */}
      <M pos={[0, 0.025, 0]} size={[1.2, 0.05, 1]} color="#0a0a0a" rough={0.2} metal={0.3} />
      {/* 버너 링 */}
      {[
        [-0.3, -0.25],
        [0.3, -0.25],
        [-0.3, 0.25],
        [0.3, 0.25],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.13, 0.18, 24]} />
          <meshStandardMaterial color="#a31621" emissive="#a31621" emissiveIntensity={0.25} />
        </mesh>
      ))}
      {/* 노브 4 */}
      {[-0.45, -0.15, 0.15, 0.45].map((x) => (
        <Cyl key={x} rBot={0.05} rTop={0.05} h={0.03} color="#888" metal={0.6} pos={[x, 0.06, 0.45]} />
      ))}
    </group>
  );
}

function Pantry() {
  return (
    <group>
      <M pos={[0, 1.1, 0]} size={[1.4, 2.2, 1]} color="#a98763" />
      {/* 손잡이 */}
      <Sph r={0.08} color="#222" pos={[0.6, 1.4, 0.51]} />
      <Sph r={0.08} color="#222" pos={[-0.6, 1.4, 0.51]} />
      {/* 분할선 */}
      <M pos={[0, 0.8, 0.51]} size={[1.4, 0.03, 0.02]} color="#5e4326" />
      <M pos={[0, 1.6, 0.51]} size={[1.4, 0.03, 0.02]} color="#5e4326" />
    </group>
  );
}

function CoffeeMachine() {
  return (
    <group>
      <M pos={[0, 0.35, 0]} size={[0.6, 0.7, 0.5]} color="#3a2a22" />
      <M pos={[0, 0.75, 0.05]} size={[0.4, 0.04, 0.4]} color="#222" />
      <Cyl rBot={0.06} rTop={0.06} h={0.2} color="#888" metal={0.6} pos={[0, 0.4, 0.27]} />
      <Cyl rBot={0.12} rTop={0.12} h={0.18} color="#fff" pos={[0, 0.18, 0.27]} />
    </group>
  );
}

function Pot() {
  return (
    <group>
      <Cyl rBot={0.3} rTop={0.32} h={0.4} color="#444" pos={[0, 0.2, 0]} metal={0.3} />
      <Cyl rBot={0.34} rTop={0.34} h={0.04} color="#222" pos={[0, 0.42, 0]} />
      <M pos={[0.4, 0.25, 0]} size={[0.2, 0.05, 0.05]} color="#222" />
      <M pos={[-0.4, 0.25, 0]} size={[0.2, 0.05, 0.05]} color="#222" />
    </group>
  );
}

/* ============================ 욕실 ============================ */

function Toilet() {
  return (
    <group>
      {/* 탱크 */}
      <M pos={[0, 0.7, -0.35]} size={[0.7, 0.7, 0.25]} color="#fafafa" />
      {/* 본체 */}
      <M pos={[0, 0.3, 0.05]} size={[0.7, 0.35, 0.7]} color="#fafafa" />
      {/* 시트 */}
      <Cyl rBot={0.32} rTop={0.32} h={0.06} color="#fff" pos={[0, 0.5, 0.05]} />
    </group>
  );
}

function BathSink() {
  return (
    <group>
      {/* 카운터 */}
      <M pos={[0, 0.45, 0]} size={[1.2, 0.9, 0.7]} color="#e6e0d0" />
      {/* 볼 */}
      <Cyl rBot={0.3} rTop={0.35} h={0.2} color="#fafafa" pos={[0, 1, 0]} />
      {/* 수도꼭지 */}
      <Cyl rBot={0.03} rTop={0.03} h={0.3} color="#aaa" metal={0.7} pos={[0, 1.2, -0.25]} />
    </group>
  );
}

function Shower() {
  return (
    <group>
      {/* 유리벽 */}
      <M pos={[-0.8, 1, 0]} size={[0.04, 2, 1.6]} color="#a8d6e6" rough={0.1} metal={0.2} />
      <M pos={[0.8, 1, 0]} size={[0.04, 2, 1.6]} color="#a8d6e6" rough={0.1} metal={0.2} />
      <M pos={[0, 1, -0.8]} size={[1.6, 2, 0.04]} color="#a8d6e6" rough={0.1} metal={0.2} />
      {/* 헤드 */}
      <Cyl rBot={0.04} rTop={0.04} h={0.3} color="#ccc" metal={0.7} pos={[0, 1.85, -0.6]} rot={[Math.PI / 2, 0, 0]} />
      <Cyl rBot={0.18} rTop={0.18} h={0.05} color="#ccc" metal={0.7} pos={[0, 1.7, -0.45]} />
    </group>
  );
}

function ToiletPaper() {
  return (
    <group>
      <Cyl rBot={0.2} rTop={0.2} h={0.18} color="#fff" pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} />
      <Cyl rBot={0.05} rTop={0.05} h={0.25} color="#888" pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} />
    </group>
  );
}

function Mirror() {
  return (
    <group>
      <M pos={[0, 0.6, 0]} size={[1.2, 1.2, 0.08]} color="#5b4a3a" />
      <M pos={[0, 0.6, 0.05]} size={[1.05, 1.05, 0.04]} color="#cfe6ee" rough={0.05} metal={0.5} emissive="#88ccee" emissiveIntensity={0.15} />
    </group>
  );
}

/* ============================ 안방 ============================ */

function Bed() {
  return (
    <group>
      {/* 프레임 */}
      <M pos={[0, 0.25, 0]} size={[3, 0.3, 2]} color="#7c5a3a" />
      {/* 매트리스 */}
      <M pos={[0, 0.55, 0]} size={[2.85, 0.25, 1.9]} color="#f0e6d8" />
      {/* 헤드보드 */}
      <M pos={[-1.55, 0.85, 0]} size={[0.15, 1.2, 2]} color="#5a3f24" />
      {/* 베개 */}
      <M pos={[-1.0, 0.75, -0.45]} size={[0.6, 0.15, 0.4]} color="#fff" />
      <M pos={[-1.0, 0.75, 0.45]} size={[0.6, 0.15, 0.4]} color="#fff" />
      {/* 이불 */}
      <M pos={[0.4, 0.7, 0]} size={[2, 0.05, 1.85]} color="#c5a3c8" />
    </group>
  );
}

function Dresser() {
  return (
    <group>
      <M pos={[0, 0.7, 0]} size={[1.4, 1.4, 0.6]} color="#7c5a3a" />
      {/* 서랍 */}
      <M pos={[0, 1.1, 0.31]} size={[1.3, 0.4, 0.04]} color="#5a3f24" />
      <M pos={[0, 0.6, 0.31]} size={[1.3, 0.4, 0.04]} color="#5a3f24" />
      <Sph r={0.05} color="#222" pos={[0, 1.1, 0.34]} />
      <Sph r={0.05} color="#222" pos={[0, 0.6, 0.34]} />
      {/* 위 거울 */}
      <M pos={[0, 2, 0]} size={[1, 1.2, 0.05]} color="#cfe6ee" rough={0.05} metal={0.5} />
    </group>
  );
}

function MoodLamp() {
  return (
    <group>
      <Cyl rBot={0.18} rTop={0.18} h={0.04} color="#3a2a22" pos={[0, 0.02, 0]} />
      <Cyl rBot={0.04} rTop={0.04} h={0.6} color="#5a3f24" pos={[0, 0.32, 0]} />
      <Cyl rBot={0.18} rTop={0.22} h={0.3} color="#f0d97a" pos={[0, 0.78, 0]} emissive="#fff2a8" emissiveIntensity={0.6} />
    </group>
  );
}

function Diffuser() {
  return (
    <group>
      <Cyl rBot={0.12} rTop={0.1} h={0.3} color="#3a2a22" pos={[0, 0.15, 0]} />
      {/* 스틱 */}
      {[-0.05, 0, 0.05].map((dx, i) => (
        <Cyl
          key={i}
          rBot={0.005}
          rTop={0.005}
          h={0.4}
          color="#a98763"
          pos={[dx, 0.5, 0]}
          rot={[0, 0, (i - 1) * 0.2]}
        />
      ))}
    </group>
  );
}

/* ============================ 서재 ============================ */

function Desk() {
  return (
    <group>
      <M pos={[0, 0.75, 0]} size={[2, 0.08, 1]} color="#7c5a3a" />
      {/* 옆 패널 다리 */}
      <M pos={[-0.95, 0.4, 0]} size={[0.06, 0.75, 0.9]} color="#5a3f24" />
      <M pos={[0.95, 0.4, 0]} size={[0.06, 0.75, 0.9]} color="#5a3f24" />
      {/* 서랍 */}
      <M pos={[0.7, 0.55, 0.25]} size={[0.5, 0.2, 0.5]} color="#5a3f24" />
    </group>
  );
}

function OfficeChair() {
  return (
    <group>
      <Cyl rBot={0.3} rTop={0.3} h={0.05} color="#222" pos={[0, 0.05, 0]} />
      <Cyl rBot={0.04} rTop={0.04} h={0.5} color="#444" pos={[0, 0.3, 0]} />
      <M pos={[0, 0.6, 0]} size={[0.6, 0.08, 0.6]} color="#222" />
      <M pos={[0, 1.0, -0.28]} size={[0.6, 0.8, 0.08]} color="#222" />
    </group>
  );
}

function Monitor() {
  return (
    <group>
      <Cyl rBot={0.18} rTop={0.18} h={0.03} color="#222" pos={[0, 0.02, 0.2]} />
      <Cyl rBot={0.03} rTop={0.03} h={0.4} color="#333" pos={[0, 0.22, 0.2]} />
      <M pos={[0, 0.55, 0]} size={[1.4, 0.8, 0.06]} color="#0a0a0a" emissive="#1f3b6b" emissiveIntensity={0.3} />
      <M pos={[0, 0.55, -0.04]} size={[1.45, 0.85, 0.04]} color="#111" />
    </group>
  );
}

/* ============================ 정원 ============================ */

function Fountain() {
  return (
    <group>
      <Cyl rBot={1.6} rTop={1.6} h={0.4} color="#a39a8a" pos={[0, 0.2, 0]} />
      <Cyl rBot={1.4} rTop={1.4} h={0.3} color="#6a8ea3" pos={[0, 0.45, 0]} emissive="#3a6a85" emissiveIntensity={0.1} />
      <Cyl rBot={0.2} rTop={0.2} h={0.8} color="#a39a8a" pos={[0, 1.0, 0]} />
      <Sph r={0.5} color="#a39a8a" pos={[0, 1.5, 0]} />
      <Sph r={0.18} color="#a8e0f0" pos={[0, 1.85, 0]} emissive="#a8e0f0" emissiveIntensity={0.4} />
    </group>
  );
}

function Bench() {
  return (
    <group>
      <M pos={[0, 0.45, 0]} size={[2.2, 0.1, 0.6]} color="#7c5a3a" />
      <M pos={[0, 0.85, -0.25]} size={[2.2, 0.6, 0.1]} color="#7c5a3a" />
      <M pos={[-1, 0.225, 0]} size={[0.1, 0.45, 0.6]} color="#5a3f24" />
      <M pos={[1, 0.225, 0]} size={[0.1, 0.45, 0.6]} color="#5a3f24" />
    </group>
  );
}

function Grill() {
  return (
    <group>
      <M pos={[0, 0.75, 0]} size={[1.2, 0.3, 0.8]} color="#222" />
      <M pos={[0, 0.95, 0]} size={[1.2, 0.05, 0.8]} color="#444" />
      <M pos={[0, 1.05, -0.4]} size={[1.2, 0.4, 0.05]} color="#a31621" />
      {[-0.5, 0.5].map((x) =>
        [-0.3, 0.3].map((z) => (
          <M key={`${x}-${z}`} pos={[x, 0.3, z]} size={[0.05, 0.6, 0.05]} color="#333" />
        ))
      )}
    </group>
  );
}

function Tent() {
  return (
    <group>
      <mesh position={[0, 0.8, 0]} castShadow>
        <coneGeometry args={[1.6, 1.6, 4]} />
        <meshStandardMaterial color="#d2691e" />
      </mesh>
      <M pos={[0, 0.05, 0.5]} size={[0.6, 0.05, 0.3]} color="#222" />
    </group>
  );
}

/* ============================ 진입로 ============================ */

function Mailbox() {
  return (
    <group>
      <Cyl rBot={0.04} rTop={0.04} h={1.4} color="#444" pos={[0, 0.7, 0]} />
      <M pos={[0, 1.45, 0]} size={[0.4, 0.3, 0.5]} color="#a31621" />
      <M pos={[0.21, 1.45, 0]} size={[0.05, 0.05, 0.1]} color="#fff" />
    </group>
  );
}

/* ============================ 차고 ============================ */

export function Car() {
  const BODY = "#1f6feb";
  const BODY_DARK = "#0f3a8a";
  const WHEEL = "#0d0d0d";
  const RIM = "#c8ccd0";
  return (
    <group>
      {/* 차체 하단 (메탈릭 페인트) */}
      <M pos={[0, 0.55, 0]} size={[4.2, 0.7, 1.9]} color={BODY} rough={0.35} metal={0.55} />
      {/* 차체 측면 라인(스커트) */}
      <M pos={[0, 0.28, 0.96]} size={[4.0, 0.18, 0.04]} color={BODY_DARK} rough={0.5} metal={0.4} />
      <M pos={[0, 0.28, -0.96]} size={[4.0, 0.18, 0.04]} color={BODY_DARK} rough={0.5} metal={0.4} />
      {/* 차체 상단 (캐빈) */}
      <M pos={[-0.2, 1.1, 0]} size={[2.4, 0.7, 1.7]} color={BODY} rough={0.35} metal={0.55} />
      {/* 윈도우 (좌/우/앞/뒤) — 살짝 분할 */}
      <M pos={[-0.2, 1.18, 0.86]} size={[2.1, 0.45, 0.04]} color="#1a2a3a" rough={0.08} metal={0.6} />
      <M pos={[-0.2, 1.18, -0.86]} size={[2.1, 0.45, 0.04]} color="#1a2a3a" rough={0.08} metal={0.6} />
      <M pos={[1.02, 1.18, 0]} size={[0.04, 0.42, 1.55]} color="#1a2a3a" rough={0.08} metal={0.6} />
      <M pos={[-1.42, 1.18, 0]} size={[0.04, 0.42, 1.55]} color="#1a2a3a" rough={0.08} metal={0.6} />
      {/* 도어 라인 */}
      <M pos={[-0.5, 0.55, 0.96]} size={[0.02, 0.55, 0.02]} color={BODY_DARK} />
      <M pos={[-0.5, 0.55, -0.96]} size={[0.02, 0.55, 0.02]} color={BODY_DARK} />
      {/* 도어 손잡이 */}
      <M pos={[0.4, 0.85, 0.97]} size={[0.18, 0.04, 0.04]} color={RIM} rough={0.3} metal={0.7} />
      <M pos={[0.4, 0.85, -0.97]} size={[0.18, 0.04, 0.04]} color={RIM} rough={0.3} metal={0.7} />
      <M pos={[-0.9, 0.85, 0.97]} size={[0.18, 0.04, 0.04]} color={RIM} rough={0.3} metal={0.7} />
      <M pos={[-0.9, 0.85, -0.97]} size={[0.18, 0.04, 0.04]} color={RIM} rough={0.3} metal={0.7} />
      {/* 사이드미러 */}
      <M pos={[0.92, 1.2, 0.95]} size={[0.14, 0.1, 0.16]} color={BODY} rough={0.35} metal={0.55} />
      <M pos={[0.92, 1.2, -0.95]} size={[0.14, 0.1, 0.16]} color={BODY} rough={0.35} metal={0.55} />
      {/* 바퀴 — 타이어 + 림 + 캡 */}
      {[-1.4, 1.4].map((x) =>
        [-0.85, 0.85].map((z) => (
          <group key={`${x}-${z}`} position={[x, 0.4, z]}>
            {/* 타이어 */}
            <Cyl rBot={0.42} rTop={0.42} h={0.32} color={WHEEL} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} />
            {/* 림 */}
            <Cyl rBot={0.28} rTop={0.28} h={0.34} color={RIM} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} />
            {/* 허브캡 */}
            <Cyl rBot={0.1} rTop={0.1} h={0.36} color="#5a5e64" pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} />
            {/* 림 스포크 4개 (간단히) */}
            {[0, 1, 2, 3].map((k) => {
              const a = (k / 4) * Math.PI * 2;
              return (
                <Cyl
                  key={k}
                  rBot={0.025}
                  rTop={0.025}
                  h={0.5}
                  color="#7a8088"
                  pos={[0, 0, z > 0 ? 0.18 : -0.18]}
                  rot={[Math.PI / 2, a, 0]}
                />
              );
            })}
          </group>
        ))
      )}
      {/* 앞 범퍼 */}
      <M pos={[2.05, 0.45, 0]} size={[0.18, 0.4, 1.85]} color="#2a2a2a" rough={0.6} metal={0.3} />
      {/* 라디에이터 그릴 */}
      <M pos={[2.07, 0.7, 0]} size={[0.04, 0.32, 1.0]} color="#0a0a0a" rough={0.5} metal={0.6} />
      {[0, 1, 2, 3].map((i) => (
        <M
          key={i}
          pos={[2.085, 0.62 + i * 0.05, 0]}
          size={[0.02, 0.012, 0.95]}
          color={RIM}
          rough={0.3}
          metal={0.7}
        />
      ))}
      {/* 헤드라이트 베젤 + 발광 */}
      <M pos={[2.06, 0.78, 0.55]} size={[0.04, 0.18, 0.32]} color="#1a1a1a" rough={0.5} />
      <M pos={[2.06, 0.78, -0.55]} size={[0.04, 0.18, 0.32]} color="#1a1a1a" rough={0.5} />
      <Sph r={0.12} color="#fff7b2" pos={[2.09, 0.78, 0.55]} emissive="#fff7b2" emissiveIntensity={1.2} />
      <Sph r={0.12} color="#fff7b2" pos={[2.09, 0.78, -0.55]} emissive="#fff7b2" emissiveIntensity={1.2} />
      {/* 후미등 (빨강 발광) */}
      <M pos={[-2.07, 0.78, 0.6]} size={[0.04, 0.18, 0.36]} color="#3a0a0a" rough={0.5} />
      <M pos={[-2.07, 0.78, -0.6]} size={[0.04, 0.18, 0.36]} color="#3a0a0a" rough={0.5} />
      <Sph r={0.07} color="#ff2222" pos={[-2.085, 0.78, 0.6]} emissive="#ff2222" emissiveIntensity={1.0} />
      <Sph r={0.07} color="#ff2222" pos={[-2.085, 0.78, -0.6]} emissive="#ff2222" emissiveIntensity={1.0} />
      {/* 번호판 (앞/뒤) */}
      <M pos={[2.08, 0.5, 0]} size={[0.02, 0.14, 0.45]} color="#f0f0e8" />
      <M pos={[-2.08, 0.5, 0]} size={[0.02, 0.14, 0.45]} color="#f0f0e8" />
      {/* 머플러 */}
      <Cyl rBot={0.07} rTop={0.07} h={0.18} color={RIM} pos={[-2.05, 0.32, -0.7]} rot={[0, 0, Math.PI / 2]} />
    </group>
  );
}

function Bike() {
  return (
    <group>
      {/* 바퀴 */}
      <Cyl rBot={0.35} rTop={0.35} h={0.06} color="#111" pos={[-0.6, 0.35, 0]} rot={[Math.PI / 2, 0, 0]} />
      <Cyl rBot={0.35} rTop={0.35} h={0.06} color="#111" pos={[0.6, 0.35, 0]} rot={[Math.PI / 2, 0, 0]} />
      {/* 프레임 */}
      <Cyl rBot={0.04} rTop={0.04} h={1} color="#a31621" pos={[0, 0.6, 0]} rot={[0, 0, Math.PI / 2]} />
      <Cyl rBot={0.04} rTop={0.04} h={0.6} color="#a31621" pos={[-0.2, 0.55, 0]} rot={[0, 0, -Math.PI / 4]} />
      <Cyl rBot={0.04} rTop={0.04} h={0.6} color="#a31621" pos={[0.2, 0.55, 0]} rot={[0, 0, Math.PI / 4]} />
      {/* 안장 */}
      <M pos={[-0.2, 0.95, 0]} size={[0.3, 0.05, 0.12]} color="#222" />
      {/* 핸들 */}
      <M pos={[0.6, 0.95, 0]} size={[0.05, 0.4, 0.05]} color="#222" />
      <M pos={[0.6, 1.15, 0]} size={[0.4, 0.05, 0.05]} color="#222" />
    </group>
  );
}

function ToolBox() {
  return (
    <group>
      <M pos={[0, 0.3, 0]} size={[1, 0.6, 0.6]} color="#a31621" />
      <M pos={[0, 0.7, 0]} size={[1, 0.1, 0.6]} color="#a31621" />
      <M pos={[0, 0.85, 0]} size={[0.4, 0.05, 0.05]} color="#444" />
      <M pos={[0, 0.95, 0]} size={[0.05, 0.15, 0.05]} color="#444" />
      <M pos={[-0.3, 0.95, 0]} size={[0.05, 0.15, 0.05]} color="#444" />
      <M pos={[0.3, 0.95, 0]} size={[0.05, 0.15, 0.05]} color="#444" />
    </group>
  );
}

/* ============================ 창고 ============================ */

function StorageBoxes() {
  return (
    <group>
      <M pos={[0, 0.4, 0]} size={[1.2, 0.8, 1]} color="#b08654" />
      <M pos={[0.3, 1, 0.1]} size={[0.9, 0.5, 0.7]} color="#a07444" />
      <M pos={[-0.3, 1.2, -0.2]} size={[0.6, 0.4, 0.6]} color="#c08864" />
      <M pos={[0, 0.45, 0.51]} size={[0.6, 0.05, 0.02]} color="#5a3f24" />
    </group>
  );
}

function Broom() {
  return (
    <group>
      <Cyl rBot={0.04} rTop={0.04} h={1.4} color="#a98763" pos={[0, 0.7, 0]} />
      <M pos={[0, 0.07, 0]} size={[0.35, 0.14, 0.15]} color="#e0c97f" />
      {/* 솔 */}
      {[-0.12, -0.04, 0.04, 0.12].map((x) => (
        <M key={x} pos={[x, -0.05, 0]} size={[0.04, 0.15, 0.03]} color="#c0a060" />
      ))}
    </group>
  );
}

function CampGear() {
  return (
    <group>
      <M pos={[0, 0.3, 0]} size={[1.2, 0.6, 1]} color="#a98763" />
      <mesh position={[0, 0.95, 0]} castShadow>
        <coneGeometry args={[0.7, 0.7, 4]} />
        <meshStandardMaterial color="#d2691e" />
      </mesh>
      <Cyl rBot={0.08} rTop={0.08} h={0.5} color="#444" pos={[0.4, 0.85, 0.4]} />
    </group>
  );
}

/* ============================ 현관 ============================ */

function ShoeRack() {
  return (
    <group>
      <M pos={[0, 0.6, 0]} size={[1.4, 1.2, 0.6]} color="#8b6f4b" />
      {/* 칸 */}
      {[0, 0.4, 0.8].map((y) => (
        <M key={y} pos={[0, 0.2 + y, 0.31]} size={[1.4, 0.04, 0.02]} color="#5a3f24" />
      ))}
      {/* 신발 */}
      <M pos={[-0.4, 0.4, 0.25]} size={[0.3, 0.15, 0.15]} color="#fff" />
      <M pos={[0.3, 0.8, 0.25]} size={[0.3, 0.15, 0.15]} color="#222" />
    </group>
  );
}

function UmbrellaStand() {
  return (
    <group>
      <Cyl rBot={0.18} rTop={0.18} h={0.6} color="#444" pos={[0, 0.3, 0]} />
      {/* 우산 손잡이 */}
      <Cyl rBot={0.03} rTop={0.03} h={0.9} color="#5a3f24" pos={[0.05, 0.7, 0]} rot={[0, 0, 0.1]} />
      <Cyl rBot={0.03} rTop={0.03} h={0.9} color="#a31621" pos={[-0.05, 0.7, 0.04]} rot={[0, 0, -0.08]} />
    </group>
  );
}

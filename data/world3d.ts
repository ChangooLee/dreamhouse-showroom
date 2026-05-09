// 3D 월드: 거대한 저택 + 정원 + 차고 + 창고 단일 씬.
// 좌표계: x(가로) / y(높이) / z(세로). 1 단위 ≈ 1m.

export type AreaId =
  | "garden"
  | "driveway"
  | "garage"
  | "warehouse"
  | "entrance"
  | "living"
  | "dining"
  | "kitchen"
  | "bath"
  | "bedroom"
  | "office"
  | "arcade";

export type Area = {
  id: AreaId;
  name: string;
  // 사각형 영역(시각·내부 판정용). [x1,z1,x2,z2]
  rect: [number, number, number, number];
  indoor: boolean; // 저택 내부면 true (지붕 페이드 대상)
  floorColor: string;
};

// 저택은 x=-22~22, z=-18~14 영역 (1층)
// 외부: 정원(저택 앞), 진입로, 차고(좌측), 창고(우측 뒤)
const FLOOR_INDOOR = "#caa478"; // 모든 실내 바닥 통일 (따뜻한 우드)
const FLOOR_UTILITY = "#a8a39a"; // 차고/창고 콘크리트

export const AREAS: Area[] = [
  { id: "garden",    name: "정원",         rect: [-50,  14,  50,  60], indoor: false, floorColor: "#7fb069" },
  { id: "driveway",  name: "진입로",       rect: [ -8,  14,   8,  40], indoor: false, floorColor: "#a89b86" },
  { id: "garage",    name: "차고",         rect: [-46,   2, -28,  18], indoor: true,  floorColor: FLOOR_UTILITY },
  { id: "warehouse", name: "창고",         rect: [ 28,  -8,  46,   8], indoor: true,  floorColor: FLOOR_UTILITY },

  // 정문 안쪽: 좌(주방) 우(큰 거실)
  { id: "entrance",  name: "현관",         rect: [ -3,  10,   3,  14], indoor: true,  floorColor: FLOOR_INDOOR },
  // 거실: 큰 영역 (정문 안쪽 가운데 ~ 우측 후면까지)
  { id: "living",    name: "거실",         rect: [ -3,  -8,  22,  14], indoor: true,  floorColor: FLOOR_INDOOR },
  { id: "kitchen",   name: "주방·다이닝",  rect: [-22,   4,  -3,  14], indoor: true,  floorColor: FLOOR_INDOOR },
  // 후면
  { id: "bedroom",   name: "안방",         rect: [-22, -18,  -3,  -4], indoor: true,  floorColor: FLOOR_INDOOR },
  { id: "bath",      name: "욕실",         rect: [-10,  -4,  -3,   4], indoor: true,  floorColor: FLOOR_INDOOR },
  { id: "office",    name: "침실2 / 서재", rect: [  3, -18,  22,  -8], indoor: true,  floorColor: FLOOR_INDOOR },
  // 아케이드 룸: 안방과 서재 사이 빈 공간 (x=-3~3, z=-18~-8). 어두운 카펫 바닥.
  { id: "arcade",    name: "아케이드",     rect: [ -3, -18,   3,  -8], indoor: true,  floorColor: "#1a1729" },
];

// 저택 외벽(시각용 박스). 큰 사각형 외곽 + 칸막이 살짝.
export const MANSION = {
  bounds: [-22, -18, 22, 14] as [number, number, number, number],
  height: 6,
  wallColor: "#f4ead8",
  trimColor: "#b39775",
  roofColor: "#7a4b3a",
};

// 외부 경계(맵 밖으로 못 나가게)
export const WORLD_BOUNDS = { minX: -55, maxX: 55, minZ: -25, maxZ: 65 };

// 벽 정의 (시각·충돌 단일 원천). 모든 벽은 축정렬 박스(AABB).
// {x1,z1,x2,z2,height,yBase?}.
// yBase > 0 이면 도어 위 인방(lintel) — 충돌 검사에서 제외(사람 머리 위로 통과).
export type WallBox = {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  height: number;
  yBase?: number;
  color?: string;
};

const T = 0.4; // 벽 두께
const WALL_H = MANSION.height;
const SH_H = 3; // 차고/창고 높이
const DOOR_H = 2.2; // 내부 도어 상단 높이 — lintel 시작점

export const WALLS: WallBox[] = [
  // ── 저택 외벽 (x: -22~22, z: -18~14, 앞면 z=14에 문 -3~3 비움) ──
  { x1: -22, z1: -18 - T / 2, x2: 22, z2: -18 + T / 2, height: WALL_H }, // 뒤
  { x1: -22 - T / 2, z1: -18, x2: -22 + T / 2, z2: 14, height: WALL_H }, // 좌
  { x1: 22 - T / 2, z1: -18, x2: 22 + T / 2, z2: 14, height: WALL_H },   // 우
  { x1: -22, z1: 14 - T / 2, x2: -3, z2: 14 + T / 2, height: WALL_H },   // 앞 좌(문 비움)
  { x1: 3, z1: 14 - T / 2, x2: 22, z2: 14 + T / 2, height: WALL_H },     // 앞 우

  // ── 내부 칸막이 (천장까지 = WALL_H, 도어 자리만 비움). 도어 위는 별도 lintel ──
  // ① 거실-서재 분리 (z=-8) — 입구 x=11.4~12.6
  { x1:  3,    z1: -8 - T / 2, x2: 11.4, z2: -8 + T / 2, height: WALL_H },
  { x1: 12.6, z1: -8 - T / 2, x2: 22,    z2: -8 + T / 2, height: WALL_H },
  // ① 도어 위 인방
  { x1: 11.4, z1: -8 - T / 2, x2: 12.6, z2: -8 + T / 2, height: WALL_H - DOOR_H, yBase: DOOR_H },
  // ①-b 거실-아케이드 분리 (z=-8, x=-3~3) — 입구 x=-0.6~0.6
  { x1: -3,   z1: -8 - T / 2, x2: -0.6, z2: -8 + T / 2, height: WALL_H },
  { x1:  0.6, z1: -8 - T / 2, x2:  3,   z2: -8 + T / 2, height: WALL_H },
  { x1: -0.6, z1: -8 - T / 2, x2:  0.6, z2: -8 + T / 2, height: WALL_H - DOOR_H, yBase: DOOR_H },
  // ② 주방-욕실 분리 (z=4) — 입구 x=-6.1~-4.9
  { x1: -10,  z1: 4 - T / 2, x2: -6.1, z2: 4 + T / 2, height: WALL_H },
  { x1: -4.9, z1: 4 - T / 2, x2: -3,   z2: 4 + T / 2, height: WALL_H },
  { x1: -6.1, z1: 4 - T / 2, x2: -4.9, z2: 4 + T / 2, height: WALL_H - DOOR_H, yBase: DOOR_H },
  // ③ 안방-(욕실/주방좌측) 분리 (z=-4) — 입구 x=-14.1~-12.9
  { x1: -22,   z1: -4 - T / 2, x2: -14.1, z2: -4 + T / 2, height: WALL_H },
  { x1: -12.9, z1: -4 - T / 2, x2:  -3,   z2: -4 + T / 2, height: WALL_H },
  { x1: -14.1, z1: -4 - T / 2, x2: -12.9, z2: -4 + T / 2, height: WALL_H - DOOR_H, yBase: DOOR_H },
  // ④ 욕실-안방 좌측 복도 분리 (x=-10, z: -4 ~ 4) — 통째 벽
  { x1: -10 - T / 2, z1: -4, x2: -10 + T / 2, z2: 4, height: WALL_H },
  // ④-b 욕실-거실 분리 (x=-3, z: -4 ~ 4) — 통째 벽 (욕실 우측 막힘)
  { x1: -3 - T / 2, z1: -4, x2: -3 + T / 2, z2: 4, height: WALL_H },
  // ④-c 서재-안방 후면 빈공간 분리 (x=3, z: -18 ~ -8) — 서재 좌측 벽
  { x1: 3 - T / 2, z1: -18, x2: 3 + T / 2, z2: -8, height: WALL_H },
  // ⑤ 거실-주방 분리는 없음 (오픈 플랜).
  // ⑥ 안방 동측 벽 (x=-3, z=-18~-4)
  { x1: -3 - T / 2, z1: -18, x2: -3 + T / 2, z2: -4, height: WALL_H },

  // ── 차고 (x: -46~-28, z: 2~18, 앞쪽 z=18 가라지 도어 가운데 8m 비움 -41~-33) ──
  { x1: -46 - T / 2, z1: 2, x2: -46 + T / 2, z2: 18, height: SH_H },
  { x1: -28 - T / 2, z1: 2, x2: -28 + T / 2, z2: 18, height: SH_H },
  { x1: -46, z1: 2 - T / 2, x2: -28, z2: 2 + T / 2, height: SH_H },
  // 차고 앞면 — 양옆 벽 (가운데 가라지 도어 자리만 비움)
  { x1: -46, z1: 18 - T / 2, x2: -41, z2: 18 + T / 2, height: SH_H },
  { x1: -33, z1: 18 - T / 2, x2: -28, z2: 18 + T / 2, height: SH_H },

  // ── 창고 (x: 28~46, z: -8~8, 앞쪽 z=8 열림) ──
  { x1: 28 - T / 2, z1: -8, x2: 28 + T / 2, z2: 8, height: SH_H },
  { x1: 46 - T / 2, z1: -8, x2: 46 + T / 2, z2: 8, height: SH_H },
  { x1: 28, z1: -8 - T / 2, x2: 46, z2: -8 + T / 2, height: SH_H },
];

// ───────── 도어(인터랙션 가능한 문) ─────────
// kind === "swing": 일반 회전식 (안방/욕실/서재). hinge는 닫힘 시 한쪽 끝.
// kind === "garage": 위로 슬라이드되는 셔터. hinge는 입구 좌측 하단 모서리.
export type Door3D = {
  id: string;
  label: string;
  hinge: [number, number]; // (x, z) 힌지 위치 (바닥)
  width: number;
  height: number;
  swingSign: 1 | -1; // swing 도어: 열림 회전 부호. garage는 무시.
  kind?: "swing" | "garage";
};

export const DOORS_3D: Door3D[] = [
  // 안방 도어 (z=-4 라인) — 안쪽(-z, 안방)으로 열림
  { id: "door-bedroom", label: "안방 문", hinge: [-14.1, -4], width: 1.2, height: 2.2, swingSign: -1, kind: "swing" },
  // 욕실 도어 (z=4 라인) — 욕실 안쪽(-z)으로 열림
  { id: "door-bath",    label: "욕실 문", hinge: [-6.1,   4], width: 1.2, height: 2.2, swingSign: -1, kind: "swing" },
  // 침실2/서재 도어 (z=-8 라인) — 안쪽(-z)으로 열림
  { id: "door-office",  label: "서재 문", hinge: [11.4,  -8], width: 1.2, height: 2.2, swingSign: -1, kind: "swing" },
  // 아케이드 도어 (z=-8 라인) — 안쪽(-z)으로 열림
  { id: "door-arcade",  label: "아케이드 문", hinge: [-0.6, -8], width: 1.2, height: 2.2, swingSign: -1, kind: "swing" },
  // 차고 가라지 도어 (z=18 라인, x=-41~-33). 위로 슬라이드.
  { id: "door-garage",  label: "차고 문", hinge: [-41,   18], width: 8,   height: 2.8, swingSign: 1,  kind: "garage" },
];

// 닫힘 상태 박스 (충돌용). +x 방향으로 width 만큼 펼쳐진 얇은 박스.
function doorClosedRect(d: Door3D) {
  const t = 0.1;
  const x1 = d.hinge[0];
  const x2 = d.hinge[0] + d.width;
  const z1 = d.hinge[1] - t / 2;
  const z2 = d.hinge[1] + t / 2;
  return { x1, z1, x2, z2 };
}

// 캐릭터-벽 + 캐릭터-닫힌도어 충돌. openDoors는 { id: open? } 맵.
export function isBlocked(x: number, z: number, r = 0.5, openDoors?: Record<string, boolean>): boolean {
  for (const w of WALLS) {
    if (w.yBase && w.yBase > 0) continue; // lintel(도어 위 인방)은 통과 가능
    if (x + r > w.x1 && x - r < w.x2 && z + r > w.z1 && z - r < w.z2) {
      return true;
    }
  }
  for (const d of DOORS_3D) {
    if (openDoors && openDoors[d.id]) continue;
    const rc = doorClosedRect(d);
    if (x + r > rc.x1 && x - r < rc.x2 && z + r > rc.z1 && z - r < rc.z2) {
      return true;
    }
  }
  return false;
}

// 핫스팟: 가구·소품. position은 [x, y(=바닥+높이/2), z].
// hotspotId는 기존 카탈로그/스토어와 매칭되도록 짧게.
export type Hotspot3D = {
  id: string;
  areaId: AreaId;
  label: string;
  emoji: string;
  position: [number, number, number];
  rotationY?: number; // y축 회전(라디안). 0 = 정면 +z 방향(가구 컴포넌트의 기본 정면).
  size?: [number, number, number]; // 박스 크기 (가구 형태)
  color?: string;
};

// 핫스팟. position의 y는 "가구 바닥이 놓일 높이" 의미.
// 0 = 방 바닥, 1.0 = 키친 카운터 위, 0.55 = 협탁 위, 0.83 = 책상 상판 위 등.
// rotationY = y축 회전(라디안). 가구 컴포넌트의 정면은 +z.
export const HOTSPOTS_3D: Hotspot3D[] = [
  // ─── 정원 ───
  { id: "gd-fountain", areaId: "garden",    label: "분수",     emoji: "⛲", position: [-25, 0, 35] },
  { id: "gd-bench",    areaId: "garden",    label: "벤치",     emoji: "🪑", position: [ 22, 0, 30] },
  { id: "gd-grill",    areaId: "garden",    label: "그릴",     emoji: "🍖", position: [ 30, 0, 45] },
  { id: "gd-plant",    areaId: "garden",    label: "화분",     emoji: "🪴", position: [-30, 0, 50] },
  { id: "gd-tent",     areaId: "garden",    label: "캠핑 텐트",emoji: "⛺", position: [-15, 0, 50] },

  // ─── 진입로 ───
  { id: "dr-mailbox",  areaId: "driveway",  label: "우편함",   emoji: "📬", position: [  6, 0, 38] },

  // ─── 차고 ───
  { id: "ga-car",      areaId: "garage",    label: "자동차",   emoji: "🚗", position: [-37, 0, 10], rotationY: Math.PI / 2 },
  { id: "ga-bike",     areaId: "garage",    label: "자전거",   emoji: "🚲", position: [-30, 0,  6] },
  { id: "ga-tools",    areaId: "garage",    label: "공구함",   emoji: "🧰", position: [-44, 0,  5] },

  // ─── 창고 ───
  { id: "wh-boxes",    areaId: "warehouse", label: "보관 박스",emoji: "📦", position: [ 32, 0,  2] },
  { id: "wh-cleaner",  areaId: "warehouse", label: "청소도구", emoji: "🧹", position: [ 38, 0, -4] },
  { id: "wh-camp",     areaId: "warehouse", label: "캠핑용품", emoji: "🏕️", position: [ 42, 0,  4] },

  // ─── 현관 (z=10~14, x=-3~3) ───
  { id: "en-shoes",    areaId: "entrance",  label: "신발장",   emoji: "👟", position: [  2, 0, 12.5] },
  { id: "en-umbrella", areaId: "entrance",  label: "우산꽂이", emoji: "☂️", position: [ -2, 0, 12.5] },

  // ─── 거실 (x: -3~22, z: -8~14, 19x22 큰 거실) — 우측 ───
  // TV: 우측 벽(x=22) 부착, 화면이 -x(거실 안쪽) 향 → rot = -π/2
  { id: "lv-tv",       areaId: "living",    label: "TV",       emoji: "📺", position: [ 21, 0, 4], rotationY: -Math.PI / 2 },
  // 소파: TV 정면. 가구 메시 정면 +z → 사용자 +x 보려면 rot = π/2
  { id: "lv-sofa",     areaId: "living",    label: "소파",     emoji: "🛋️", position: [ 13, 0, 4], rotationY: Math.PI / 2 },
  { id: "lv-rug",      areaId: "living",    label: "러그",     emoji: "🟫", position: [ 17, 0, 4] },
  { id: "lv-lamp",     areaId: "living",    label: "조명",     emoji: "💡", position: [  4, 0, 12] },
  { id: "lv-plant",    areaId: "living",    label: "화분",     emoji: "🪴", position: [ 21, 0, -6] },
  { id: "lv-speaker",  areaId: "living",    label: "사운드바", emoji: "🔊", position: [ 21.5, 0.55, 4], rotationY: -Math.PI / 2 },

  // ─── 주방·다이닝 (x: -22~-3, z: 4~14) — 좌측 ───
  // 카운터(STATIC)는 좌측 벽(x=-22) 가까이 z 방향 일렬, 또는 후면 벽 가까이 x 방향 일렬.
  // 후면 벽(z=4)은 화장실 입구가 있으므로 카운터는 좌측 벽(x=-22)에 z 방향 일렬로 둔다.
  { id: "kt-fridge",   areaId: "kitchen",   label: "냉장고",   emoji: "🧊", position: [-21, 0, 12], rotationY: Math.PI / 2 },
  { id: "kt-pantry",   areaId: "kitchen",   label: "팬트리",   emoji: "🥫", position: [-21, 0, 5], rotationY: Math.PI / 2 },
  { id: "kt-sink",     areaId: "kitchen",   label: "싱크대",   emoji: "🚰", position: [-21, 1.0, 10], rotationY: Math.PI / 2 },
  { id: "kt-stove",    areaId: "kitchen",   label: "인덕션",   emoji: "🍳", position: [-21, 1.0, 8], rotationY: Math.PI / 2 },
  { id: "kt-coffee",   areaId: "kitchen",   label: "커피머신", emoji: "☕", position: [-21, 1.0, 6], rotationY: Math.PI / 2 },
  { id: "kt-pot",      areaId: "kitchen",   label: "주물 냄비",emoji: "🍲", position: [-20.5, 1.05, 8], rotationY: Math.PI / 2 },
  // 식탁: 주방 가운데 (현관 옆)
  { id: "dn-table",    areaId: "kitchen",   label: "식탁",     emoji: "🍽️", position: [-12, 0, 9] },
  // 와인셀러: 식탁 옆 후면 벽
  { id: "dn-wine",     areaId: "kitchen",   label: "와인 셀러",emoji: "🍷", position: [ -5, 0, 5] },

  // ─── 안방 (x: -22~-3, z: -18~-4, 19x14 큰 안방) — 좌측 후면 ───
  // 침대: 좌측 벽 (x=-22) 헤드보드. 메시 헤드보드 -x 그대로
  { id: "bd-bed",      areaId: "bedroom",   label: "침대",     emoji: "🛏️", position: [-19, 0, -10] },
  // 협탁(STATIC) (-15, 0, -10). 무드등 협탁 위
  { id: "bd-lamp",     areaId: "bedroom",   label: "무드등",   emoji: "🪔", position: [-15, 0.55, -10] },
  // 드레서: 안방 동측 벽(x=-3) 옆, 화 -x(안방 안쪽) 향 → rot = -π/2
  { id: "bd-dresser",  areaId: "bedroom",   label: "드레서",   emoji: "🪞", position: [ -4, 0, -16], rotationY: -Math.PI / 2 },
  // 디퓨저: 드레서 위 모서리
  { id: "bd-diffuser", areaId: "bedroom",   label: "디퓨저",   emoji: "🌿", position: [ -4.4, 1.45, -15.6] },

  // ─── 욕실 (x: -10~-3, z: -4~4, 7x8 작은 욕실) — 주방 뒤 ───
  // 변기: 좌측 벽(x=-10) 옆, 사용자가 +x 향 → rot = π/2
  { id: "bt-toilet",   areaId: "bath",      label: "변기",     emoji: "🚽", position: [-9, 0, -2], rotationY: Math.PI / 2 },
  // 휴지: 변기 옆 벽
  { id: "bt-tissue",   areaId: "bath",      label: "휴지",     emoji: "🧻", position: [-9.5, 1.2, -0.5] },
  // 세면대: 욕실 후면 벽(z=-4). 정면 +z 그대로
  { id: "bt-sink",     areaId: "bath",      label: "세면대",   emoji: "🪥", position: [-6, 0, -3] },
  { id: "bt-mirror",   areaId: "bath",      label: "거울",     emoji: "🪞", position: [-6, 1.6, -3.85] },
  // 샤워: 우측 후면 코너
  { id: "bt-shower",   areaId: "bath",      label: "샤워부스", emoji: "🚿", position: [-4, 0, -2.5] },

  // ─── 침실2 / 서재 (x: 3~22, z: -18~-8, 19x10) — 우측 후면 (거실 뒤) ───
  // 책상: 후면 벽(z=-18) 따라
  { id: "of-desk",     areaId: "office",    label: "책상",     emoji: "🖥️", position: [  8, 0, -16] },
  { id: "of-chair",    areaId: "office",    label: "사무용 의자",emoji: "🪑", position: [  8, 0, -14], rotationY: Math.PI },
  { id: "of-monitor",  areaId: "office",    label: "모니터",   emoji: "🖥️", position: [  8, 0.83, -16.4] },
];

/* ─────────────── 받침이 되는 정적 가구 (핫스팟 X) ─────────────── */

export type StaticFurniture =
  | { kind: "kitchenCounter"; pos: [number, number, number]; size: [number, number, number]; rotY?: number }
  | { kind: "nightstand"; pos: [number, number, number]; rotY?: number }
  | { kind: "tvConsole"; pos: [number, number, number]; size: [number, number, number]; rotY?: number }
  | { kind: "step"; pos: [number, number, number]; size: [number, number, number] };

export const STATIC_FURNITURE: StaticFurniture[] = [
  // 주방 카운터 — 좌측 벽 옆, z 방향(5~13)으로 길게. 회전 π/2
  { kind: "kitchenCounter", pos: [-21, 0, 9], size: [10, 1.0, 1.4], rotY: Math.PI / 2 },
  // 침대 머리맡 협탁 (안방)
  { kind: "nightstand", pos: [-15, 0, -10] },
  // TV 콘솔 — 거실 우측 벽(x=22) 앞, z 방향. 회전 -π/2
  { kind: "tvConsole", pos: [21.5, 0, 4], size: [4.5, 0.5, 0.6], rotY: -Math.PI / 2 },
  // 현관 계단
  { kind: "step", pos: [0, 0, 14.7], size: [6, 0.18, 0.6] },
  { kind: "step", pos: [0, 0.18, 15.3], size: [6, 0.18, 0.6] },
];

/* ─────────────── 창문 (외벽에 시각용 패널) ─────────────── */

export type Window3D = {
  // 벽면 좌표(가로 길이는 width, 두께는 0.05). y는 창문 중심 높이.
  pos: [number, number, number];
  size: [number, number, number]; // 가로, 세로, 두께
  rot?: [number, number, number];
};

export const WINDOWS: Window3D[] = [
  // 앞면 (z=14) - 문(-3~3) 좌우
  { pos: [-12, 2.6, 14.05], size: [3.6, 1.6, 0.05] }, // 주방 앞
  { pos: [ 12, 2.6, 14.05], size: [3.6, 1.6, 0.05] }, // 거실 앞
  // 뒷면 (z=-18) - 안방·침실2 후면
  { pos: [-17, 2.6, -18.05], size: [3.6, 1.6, 0.05] }, // 안방
  { pos: [-10, 2.6, -18.05], size: [2.4, 1.6, 0.05] }, // 안방
  { pos: [ 12, 2.6, -18.05], size: [3.6, 1.6, 0.05] }, // 침실2
  // 좌측 (x=-22) - 주방, 안방 두 개
  { pos: [-22.05, 2.6,   9], size: [3.6, 1.6, 0.05], rot: [0, Math.PI / 2, 0] },
  { pos: [-22.05, 2.6, -10], size: [3.6, 1.6, 0.05], rot: [0, Math.PI / 2, 0] },
  // 우측 (x=22) - 큰 거실 두 개
  { pos: [22.05, 2.6,  10], size: [3.6, 1.6, 0.05], rot: [0, Math.PI / 2, 0] },
  { pos: [22.05, 2.6,  -3], size: [3.6, 1.6, 0.05], rot: [0, Math.PI / 2, 0] },
];

// (구) 핫스팟 ID와의 호환을 위해, 카탈로그가 가리키는 ID는 위 ID 체계로 이미 일치.

// 나무 위치 — 잔디(외곽)에만 배치. 저택/차고/창고/진입로 영역과 겹치지 않게 미리 지정.
export const TREE_POSITIONS: Array<[number, number]> = [
  // 진입로 양옆 (앞 정원)
  [-14, 22], [-16, 30], [-18, 42], [-22, 52], [-30, 58],
  [14, 22], [16, 30], [18, 42], [22, 52], [30, 58],
  // 정원 앞 가장자리
  [-40, 55], [40, 55], [0, 60], [-8, 58], [8, 58],
  // 좌측 (차고 옆 잔디)
  [-50, 24], [-52, 32], [-50, 42], [-52, -2], [-50, -14],
  // 우측 (창고 옆 잔디)
  [52, 18], [50, 28], [52, 38], [52, -10], [50, -20],
  // 후면 (저택 뒤)
  [-30, -22], [-15, -22], [0, -22], [15, -22], [30, -22],
];

// 진입로 가로등 위치
export const LAMP_POSITIONS: Array<[number, number]> = [
  [-10, 18], [10, 18],
  [-10, 26], [10, 26],
  [-10, 34], [10, 34],
];

/* ─────────────── 데코(시각용 꾸밈 — 충돌 X) ─────────────── */

export type DecorKind =
  // 외부
  | "flower"        // 단일 꽃 (color)
  | "flowerBed"     // 꽃밭(직사각형 mulch + 꽃 무리)
  | "bush"          // 둥근 관목
  | "rock"          // 돌
  | "doorMat"       // 현관 매트
  | "mailbox"       // 우편함
  | "gardenChair"   // 정원 의자
  | "potPlant"      // 화분
  // 내부
  | "rug"           // 카펫
  | "wallFrame"     // 액자 (벽걸이)
  | "bookshelf"     // 책장
  | "wallClock"     // 벽시계
  | "tableLamp"     // 탁상 램프
  | "diningPlate"   // 식탁 위 접시 세트
  | "towelRack"     // 욕실 수건걸이
  | "wardrobe"      // 옷장
  | "armChair"      // 안락의자
  | "deskBooks"     // 책상 위 책더미
  // 아케이드
  | "arcadeMachine" // 직립형 아케이드 캐비닛
  | "pinball"       // 핀볼 머신
  | "dartBoard"     // 다트보드 (벽걸이)
  | "neonSign";     // 네온 사인 (벽걸이)

export type Decor3D = {
  kind: DecorKind;
  pos: [number, number, number];
  rotY?: number;
  size?: [number, number, number];
  color?: string;
  variant?: number;
};

// 외부 — 진입로 양옆 화단, 정원 모서리, 분수 주변, 차고 앞
const FLOWER_COLORS = ["#ff5577", "#ffcc44", "#ff8844", "#cc66ff", "#ffffff", "#ff3344", "#ffaa00"];
function flower(x: number, z: number, color: string, scale = 1): Decor3D {
  return { kind: "flower", pos: [x, 0, z], color, variant: scale };
}
function bush(x: number, z: number, s = 1): Decor3D {
  return { kind: "bush", pos: [x, 0, z], variant: s };
}

export const DECOR_3D: Decor3D[] = [
  // ─── 외부: 진입로 양옆 화단 (z=15~33, 폭 2.4) ───
  { kind: "flowerBed", pos: [-8, 0, 24], rotY: 0, size: [2.4, 0.05, 18] },
  { kind: "flowerBed", pos: [ 8, 0, 24], rotY: 0, size: [2.4, 0.05, 18] },
  // 좌측 화단 — 2열 × 9행 = 18송이 (가지런히 정렬, 색상 행마다 통일)
  ...Array.from({ length: 9 }).flatMap((_, row): Decor3D[] => {
    const z = 15.5 + row * 2;
    const c = FLOWER_COLORS[row % FLOWER_COLORS.length];
    return [flower(-8.5, z, c), flower(-7.5, z, c)];
  }),
  // 우측 화단 — 동일 패턴, 색만 시프트
  ...Array.from({ length: 9 }).flatMap((_, row): Decor3D[] => {
    const z = 15.5 + row * 2;
    const c = FLOWER_COLORS[(row + 3) % FLOWER_COLORS.length];
    return [flower(7.5, z, c), flower(8.5, z, c)];
  }),

  // 현관 옆 큰 화분 (저택 정문 z=14, x=±2)
  { kind: "potPlant", pos: [-2.4, 0, 14.4], variant: 1 },
  { kind: "potPlant", pos: [ 2.4, 0, 14.4], variant: 1 },
  // 현관 매트
  { kind: "doorMat", pos: [0, 0.02, 14.6] },
  // 우편함 (진입로 옆 화단 끝)
  { kind: "mailbox", pos: [-9.5, 0, 33] },

  // ─── 외부: 분수 주변 — fountain 핫스팟 (-25,0,35). 둥근 화단 ───
  // 분수 둘레 8송이 (정렬된 원형)
  ...Array.from({ length: 8 }).map((_, i): Decor3D => {
    const a = (i / 8) * Math.PI * 2;
    return flower(Math.cos(a) * 3 + (-25), Math.sin(a) * 3 + 35, FLOWER_COLORS[i % FLOWER_COLORS.length]);
  }),
  // 분수 둘레 관목 4개 (대각선 위치)
  bush(-22, 32), bush(-28, 32), bush(-22, 38), bush(-28, 38),

  // ─── 외부: 정원 의자 (분수 옆 잔디) ───
  { kind: "gardenChair", pos: [-20, 0, 35], rotY: Math.PI / 2 },
  { kind: "gardenChair", pos: [-30, 0, 35], rotY: -Math.PI / 2 },

  // ─── 외부: 저택 외벽 옆 관목 (정렬된 줄) ───
  bush(-22.8, 12, 1.2), bush(-22.8, 6, 1.2), bush(-22.8, 0, 1.2), bush(-22.8, -6, 1.2), bush(-22.8, -12, 1.2),
  bush( 22.8, 12, 1.2), bush( 22.8, 6, 1.2), bush( 22.8, 0, 1.2), bush( 22.8, -6, 1.2), bush( 22.8, -12, 1.2),
  // 저택 정면 옆
  bush(-6, 14.6), bush(6, 14.6),

  // ─── 외부: 후면 꽃밭 (저택 뒤 z=-19.5에 가지런한 화단) ───
  { kind: "flowerBed", pos: [0, 0, -19.5], size: [40, 0.05, 1.4] },
  ...Array.from({ length: 21 }).map((_, i): Decor3D =>
    flower(-20 + i * 2, -19.5, FLOWER_COLORS[i % FLOWER_COLORS.length], 0.9)
  ),

  // ─── 외부: 차고 앞 화단 (양옆 정돈) ───
  { kind: "flowerBed", pos: [-43.5, 0, 19.5], size: [4, 0.05, 1.4] },
  { kind: "flowerBed", pos: [-30.5, 0, 19.5], size: [4, 0.05, 1.4] },
  flower(-44.5, 19.5, "#ffcc44"), flower(-43, 19.5, "#ff5577"), flower(-41.5, 19.5, "#cc66ff"),
  flower(-31.5, 19.5, "#ffcc44"), flower(-30, 19.5, "#cc66ff"), flower(-28.5, 19.5, "#ffaa00"),

  // ─── 외부: 돌 ───
  { kind: "rock", pos: [-35, 0, 28], variant: 1 },
  { kind: "rock", pos: [ 38, 0, 26], variant: 1.2 },
  { kind: "rock", pos: [-30, 0, 50], variant: 0.8 },
  { kind: "rock", pos: [ 30, 0, 50], variant: 1.1 },

  // ─── 내부: 거실 (x=-3~22, z=-8~14) ───
  // 카펫 - 소파-TV 사이
  { kind: "rug", pos: [10, 0.01, 4], size: [10, 0.02, 5] },
  // TV 옆 책장 (우측 벽 x=22)
  { kind: "bookshelf", pos: [21.3, 0, 9], rotY: -Math.PI / 2, size: [0.4, 2.0, 1.6] },
  { kind: "bookshelf", pos: [21.3, 0, -1], rotY: -Math.PI / 2, size: [0.4, 2.0, 1.6] },
  // 거실 벽시계
  { kind: "wallClock", pos: [21.7, 2.4, 4], rotY: -Math.PI / 2 },
  // 액자 - 거실 후면 (z=-8 라인 인테리어 벽 위)
  { kind: "wallFrame", pos: [6, 1.9, -7.7], rotY: 0 },
  { kind: "wallFrame", pos: [9, 2.1, -7.7], rotY: 0, variant: 2 },
  // 안락의자 (거실 코너)
  { kind: "armChair", pos: [3, 0, 11], rotY: -Math.PI / 4 },

  // ─── 내부: 주방 (x=-22~-3, z=4~14) ───
  // 식탁 위 접시 (식탁 STATIC 가정 위치)
  { kind: "diningPlate", pos: [-12, 0.78, 9] },
  { kind: "diningPlate", pos: [-12, 0.78, 9.6] },
  // 주방 벽시계 (앞벽 z=14 안쪽)
  { kind: "wallClock", pos: [-12, 2.4, 13.7], rotY: Math.PI },

  // ─── 내부: 안방 (x=-22~-3, z=-18~-4) ───
  // 카펫
  { kind: "rug", pos: [-13, 0.01, -10], size: [6, 0.02, 4], color: "#9aa9c5" },
  // 옷장 (좌측 벽 x=-22) — 정면 +x 향
  { kind: "wardrobe", pos: [-21.4, 0, -16], rotY: Math.PI / 2 },
  // 액자 - 후면 벽 z=-18
  { kind: "wallFrame", pos: [-19, 2, -17.7] },
  // 책장 (안방 동측 벽 x=-3, 안방 안쪽 -x 향)
  { kind: "bookshelf", pos: [-3.6, 0, -16], rotY: -Math.PI / 2, size: [0.4, 2.0, 1.6] },

  // ─── 내부: 욕실 (x=-10~-3, z=-4~4) ───
  // 수건걸이 (좌측 벽 x=-10, 욕실 안쪽 +x 향)
  { kind: "towelRack", pos: [-9.75, 1.2, 1], rotY: Math.PI / 2 },

  // ─── 내부: 서재 (x=3~22, z=-18~-8) ───
  // 카펫
  { kind: "rug", pos: [13, 0.01, -13], size: [5, 0.02, 4], color: "#a89070" },
  // 큰 책장 (좌측 벽 x=3 등에 대고 정면 +x = 서재 안쪽 향)
  { kind: "bookshelf", pos: [3.4, 0, -12], rotY: 0, size: [0.4, 2.2, 2.0] },
  { kind: "bookshelf", pos: [3.4, 0, -15], rotY: 0, size: [0.4, 2.2, 2.0] },
  // 후면 벽 z=-18에도 책장 하나 (정면 +z = 서재 안쪽 향)
  { kind: "bookshelf", pos: [18, 0, -17.6], rotY: Math.PI / 2, size: [0.4, 2.2, 2.0] },
  // 안락의자
  { kind: "armChair", pos: [16, 0, -12], rotY: Math.PI },
  // 책상 위 책더미 (책상 STATIC: of-desk 위치 [8, 0, -16])
  { kind: "deskBooks", pos: [7.2, 0.83, -16] },
  { kind: "deskBooks", pos: [9.0, 0.83, -16], variant: 2 },
  // 책상 위 탁상 램프
  { kind: "tableLamp", pos: [9.5, 0.83, -16.3] },
  // 액자 - 후면 벽 z=-18 (책장 옆)
  { kind: "wallFrame", pos: [12, 1.9, -17.7], variant: 2 },
  { kind: "wallFrame", pos: [6, 2.1, -17.7], variant: 1 },
  // 서재 벽시계 (정면 벽 z=-8, 서재 안쪽 -z 향)
  { kind: "wallClock", pos: [16, 2.4, -8.2], rotY: Math.PI },

  // ─── 내부: 아케이드 룸 (x=-3~3, z=-18~-8) ───
  // 어두운 카펫 (가운데)
  { kind: "rug", pos: [0, 0.01, -13], size: [4.5, 0.02, 6], color: "#5a1a2c" },
  // 직립형 아케이드 캐비닛 2대 (후면벽 z=-18 등에 대고 정면 +z)
  { kind: "arcadeMachine", pos: [-1.6, 0, -17.4], rotY: 0, color: "#d62828", variant: 1 },
  { kind: "arcadeMachine", pos: [ 1.6, 0, -17.4], rotY: 0, color: "#1d4ed8", variant: 2 },
  // 핀볼 머신 (좌측벽 x=-3 등에 대고 정면 +x = 방 안쪽 향)
  { kind: "pinball", pos: [-2.55, 0, -12], rotY: Math.PI / 2 },
  // 다트보드 (우측벽 x=3 안쪽 면, 정면 -x)
  { kind: "dartBoard", pos: [2.92, 1.7, -13], rotY: -Math.PI / 2 },
  // 네온 사인 "ARCADE" (후면벽 위쪽, 정면 +z)
  { kind: "neonSign", pos: [0, 3.4, -17.85], rotY: 0 },
];

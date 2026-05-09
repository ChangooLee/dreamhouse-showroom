export type RoomId = "living" | "kitchen" | "bath" | "bedroom";

export type Hotspot = {
  id: string;
  roomId: RoomId;
  label: string;
  x: number; // %
  y: number; // %
  emoji: string;
  size?: number; // px
};

export type Room = {
  id: RoomId;
  name: string;
  bg: string; // tailwind gradient
  floor: string;
  description: string;
};

export const ROOMS: Room[] = [
  {
    id: "living",
    name: "거실",
    bg: "from-[#f6e7d2] via-[#f1d9bd] to-[#ecc9a3]",
    floor: "#d9b48a",
    description: "라이프스타일의 얼굴. 소파에 앉아 무드를 잡아보세요.",
  },
  {
    id: "kitchen",
    name: "주방",
    bg: "from-[#e9f2e3] via-[#d8ead0] to-[#c5dfb8]",
    floor: "#b8c9a3",
    description: "냉장고·싱크대 주변에서 까먹은 생필품이 자주 발견됩니다.",
  },
  {
    id: "bath",
    name: "욕실",
    bg: "from-[#dfeef4] via-[#c8e3ee] to-[#a9d3e3]",
    floor: "#a8c9d6",
    description: "소모품의 본거지. 주기적으로 들러주세요.",
  },
  {
    id: "bedroom",
    name: "안방",
    bg: "from-[#efe3f1] via-[#e2d0e8] to-[#cdb6d9]",
    floor: "#c4a9d0",
    description: "잠을 위한 공간. 침구·향·조명이 분위기를 만듭니다.",
  },
];

export const HOTSPOTS: Hotspot[] = [
  // 거실
  { id: "lv-sofa",    roomId: "living",  label: "소파",     x: 30, y: 62, emoji: "🛋️", size: 88 },
  { id: "lv-tv",      roomId: "living",  label: "TV",       x: 70, y: 50, emoji: "📺", size: 78 },
  { id: "lv-rug",     roomId: "living",  label: "러그",     x: 50, y: 78, emoji: "🟫", size: 70 },
  { id: "lv-lamp",    roomId: "living",  label: "조명",     x: 18, y: 38, emoji: "💡", size: 56 },
  { id: "lv-plant",   roomId: "living",  label: "화분",     x: 86, y: 70, emoji: "🪴", size: 56 },
  { id: "lv-speaker", roomId: "living",  label: "사운드바", x: 70, y: 66, emoji: "🔊", size: 60 },

  // 주방
  { id: "kt-fridge",  roomId: "kitchen", label: "냉장고",   x: 22, y: 50, emoji: "🧊", size: 88 },
  { id: "kt-sink",    roomId: "kitchen", label: "싱크대",   x: 50, y: 60, emoji: "🚰", size: 78 },
  { id: "kt-stove",   roomId: "kitchen", label: "가스레인지", x: 75, y: 56, emoji: "🍳", size: 72 },
  { id: "kt-pantry",  roomId: "kitchen", label: "팬트리",   x: 88, y: 38, emoji: "🥫", size: 60 },
  { id: "kt-pot",     roomId: "kitchen", label: "냄비",     x: 60, y: 78, emoji: "🍲", size: 56 },
  { id: "kt-coffee",  roomId: "kitchen", label: "커피머신", x: 38, y: 38, emoji: "☕", size: 56 },

  // 욕실
  { id: "bt-toilet",  roomId: "bath",    label: "변기",     x: 28, y: 60, emoji: "🚽", size: 80 },
  { id: "bt-sink",    roomId: "bath",    label: "세면대",   x: 55, y: 50, emoji: "🪥", size: 72 },
  { id: "bt-shower",  roomId: "bath",    label: "샤워부스", x: 80, y: 55, emoji: "🚿", size: 80 },
  { id: "bt-tissue",  roomId: "bath",    label: "휴지걸이", x: 45, y: 78, emoji: "🧻", size: 56 },
  { id: "bt-mirror",  roomId: "bath",    label: "거울",     x: 55, y: 28, emoji: "🪞", size: 60 },

  // 안방
  { id: "bd-bed",     roomId: "bedroom", label: "침대",     x: 35, y: 62, emoji: "🛏️", size: 100 },
  { id: "bd-dresser", roomId: "bedroom", label: "드레서",   x: 75, y: 50, emoji: "🪞", size: 70 },
  { id: "bd-lamp",    roomId: "bedroom", label: "무드등",   x: 70, y: 70, emoji: "🪔", size: 56 },
  { id: "bd-diffuser",roomId: "bedroom", label: "디퓨저",   x: 18, y: 38, emoji: "🌿", size: 56 },
  { id: "bd-clock",   roomId: "bedroom", label: "시계",     x: 50, y: 25, emoji: "⏰", size: 52 },
];

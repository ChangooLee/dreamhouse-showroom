// B(디스커버리) 슬롯: 운영자 큐레이션 카탈로그.
// 실제 서비스에서는 본인의 쿠팡 파트너스 링크로 교체하세요.
// 데모용으로 쿠팡 검색 URL을 사용합니다 (수수료 발생 X).

import type { RoomId } from "./rooms";

export type CatalogItem = {
  id: string;
  name: string;
  hotspotId: string;
  roomId: RoomId;
  themeTags: string[];
  partnerUrl: string;
  badge: "추천";
  emoji: string;
  copy: string; // B 카드 멘트
  priceHint?: string; // 안내용 (실제 가격 아님)
};

const search = (q: string) =>
  `https://www.coupang.com/np/search?q=${encodeURIComponent(q)}`;

export const CATALOG: CatalogItem[] = [
  // 거실
  { id: "c-sofa-1",    name: "패브릭 3인 소파",    hotspotId: "lv-sofa",   roomId: "living",  themeTags: ["minimal","living"], partnerUrl: search("패브릭 3인 소파"),    badge: "추천", emoji: "🛋️", copy: "이 거실, 소파 한 번 바꿀 때 됐어요." },
  { id: "c-tv-1",      name: "55인치 4K TV",       hotspotId: "lv-tv",     roomId: "living",  themeTags: ["nordic","living"],  partnerUrl: search("55인치 4K TV"),     badge: "추천", emoji: "📺", copy: "주말 영화관, 화면부터 키워볼까요?" },
  { id: "c-soundbar-1",name: "사운드바",           hotspotId: "lv-speaker",roomId: "living",  themeTags: ["nordic","living"],  partnerUrl: search("사운드바"),         badge: "추천", emoji: "🔊", copy: "이 거실, 사운드바 하나면 완성인데?" },
  { id: "c-rug-1",     name: "북유럽 러그 200x300",hotspotId: "lv-rug",    roomId: "living",  themeTags: ["nordic","living"],  partnerUrl: search("북유럽 러그"),      badge: "추천", emoji: "🟫", copy: "발끝의 분위기는 러그가 다 합니다." },
  { id: "c-lamp-1",    name: "플로어 스탠드 조명", hotspotId: "lv-lamp",   roomId: "living",  themeTags: ["minimal","living"], partnerUrl: search("플로어 스탠드 조명"), badge: "추천", emoji: "💡", copy: "간접 조명 하나로 카페가 됩니다." },
  { id: "c-plant-1",   name: "몬스테라 화분",      hotspotId: "lv-plant",  roomId: "living",  themeTags: ["nordic","living"],  partnerUrl: search("몬스테라 화분"),    badge: "추천", emoji: "🪴", copy: "초록 한 줌, 공간이 살아납니다." },

  // 주방
  { id: "c-fridge-1",  name: "4도어 냉장고",       hotspotId: "kt-fridge", roomId: "kitchen", themeTags: ["family","kitchen"], partnerUrl: search("4도어 냉장고"),     badge: "추천", emoji: "🧊", copy: "넉넉한 냉장고, 장보기가 즐거워져요." },
  { id: "c-coffee-1",  name: "캡슐 커피머신",      hotspotId: "kt-coffee", roomId: "kitchen", themeTags: ["minimal","kitchen"],partnerUrl: search("캡슐 커피머신"),    badge: "추천", emoji: "☕", copy: "아침의 5분, 커피머신이 만들어줍니다." },
  { id: "c-pot-1",     name: "주물 냄비 24cm",     hotspotId: "kt-pot",    roomId: "kitchen", themeTags: ["family","kitchen"], partnerUrl: search("주물 냄비"),        badge: "추천", emoji: "🍲", copy: "이 냄비 하나면 국·찜·밥까지." },
  { id: "c-stove-1",   name: "전기 인덕션 3구",    hotspotId: "kt-stove",  roomId: "kitchen", themeTags: ["minimal","kitchen"],partnerUrl: search("전기 인덕션"),      badge: "추천", emoji: "🍳", copy: "가스 대신 인덕션, 청소가 쉬워요." },
  { id: "c-pantry-1",  name: "팬트리 정리 바스켓", hotspotId: "kt-pantry", roomId: "kitchen", themeTags: ["minimal","kitchen"],partnerUrl: search("팬트리 정리함"),    badge: "추천", emoji: "🥫", copy: "보관이 보이면 까먹지 않아요." },

  // 욕실
  { id: "c-toilet-1",  name: "비데",               hotspotId: "bt-toilet", roomId: "bath",    themeTags: ["family","bath"],    partnerUrl: search("비데"),             badge: "추천", emoji: "🚽", copy: "한 번 쓰면 못 돌아가는 그것." },
  { id: "c-shower-1",  name: "절수 샤워헤드",      hotspotId: "bt-shower", roomId: "bath",    themeTags: ["minimal","bath"],   partnerUrl: search("절수 샤워헤드"),    badge: "추천", emoji: "🚿", copy: "수압 ↑ 수도세 ↓." },
  { id: "c-mirror-1",  name: "조명거울",           hotspotId: "bt-mirror", roomId: "bath",    themeTags: ["minimal","bath"],   partnerUrl: search("조명거울"),         badge: "추천", emoji: "🪞", copy: "메이크업·면도, 빛이 다 합니다." },
  { id: "c-tissue-1",  name: "3겹 화장지 30롤",    hotspotId: "bt-tissue", roomId: "bath",    themeTags: ["family","bath"],    partnerUrl: search("화장지 3겹 30롤"),  badge: "추천", emoji: "🧻", copy: "떨어지면 곤란한 그것, 미리 쟁여요." },

  // 안방
  { id: "c-bed-1",     name: "Q 매트리스",         hotspotId: "bd-bed",    roomId: "bedroom", themeTags: ["minimal","bedroom"],partnerUrl: search("퀸 매트리스"),      badge: "추천", emoji: "🛏️", copy: "삶의 1/3을 바꾸는 가장 빠른 방법." },
  { id: "c-bedding-1", name: "사계절 차렵이불 Q",  hotspotId: "bd-bed",    roomId: "bedroom", themeTags: ["nordic","bedroom"], partnerUrl: search("사계절 차렵이불"),  badge: "추천", emoji: "🛌", copy: "이불 한 채로 분위기가 바뀝니다." },
  { id: "c-diffuser-1",name: "리드 디퓨저",        hotspotId: "bd-diffuser",roomId:"bedroom", themeTags: ["minimal","bedroom"],partnerUrl: search("리드 디퓨저"),      badge: "추천", emoji: "🌿", copy: "방의 첫인상은 향이 만듭니다." },
  { id: "c-moodlamp-1",name: "무드등",             hotspotId: "bd-lamp",   roomId: "bedroom", themeTags: ["minimal","bedroom"],partnerUrl: search("무드등"),           badge: "추천", emoji: "🪔", copy: "잠들기 30분 전, 빛을 낮춰요." },
  { id: "c-clock-1",   name: "무소음 벽시계",      hotspotId: "bd-clock",  roomId: "bedroom", themeTags: ["minimal","bedroom"],partnerUrl: search("무소음 벽시계"),    badge: "추천", emoji: "⏰", copy: "초침 소리에 깨는 분께." },
];

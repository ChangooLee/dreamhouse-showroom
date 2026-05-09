// A(리마인드) 슬롯: 신규 사용자에게 미리 들어가 있는 예시 아이템들.
// 사용자는 자유롭게 추가/삭제/수정할 수 있습니다.

import type { RoomId } from "./rooms";

export type SeedItem = {
  name: string;
  hotspotId: string;
  roomId: RoomId;
  cycleDays?: number;
  status: "ok" | "soon" | "out";
  partnerUrl?: string;
};

const search = (q: string) =>
  `https://www.coupang.com/np/search?q=${encodeURIComponent(q)}`;

export const SEED_USER_ITEMS: SeedItem[] = [
  { name: "케찹",     hotspotId: "kt-fridge", roomId: "kitchen", cycleDays: 30, status: "out",  partnerUrl: search("케찹") },
  { name: "치약",     hotspotId: "bt-sink",   roomId: "bath",    cycleDays: 60, status: "soon", partnerUrl: search("치약") },
  { name: "휴지",     hotspotId: "bt-tissue", roomId: "bath",    cycleDays: 45, status: "soon", partnerUrl: search("화장지") },
  { name: "원두",     hotspotId: "kt-coffee", roomId: "kitchen", cycleDays: 21, status: "out",  partnerUrl: search("원두") },
  { name: "건전지 AA",hotspotId: "lv-lamp",   roomId: "living",  cycleDays: 90, status: "soon", partnerUrl: search("건전지 AA") },
];

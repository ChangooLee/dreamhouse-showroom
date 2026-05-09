import type { CatalogItem } from "@/data/catalog";
import { CATALOG } from "@/data/catalog";
import type { UserItem } from "./store";

export type HotspotLike = { id: string; label: string; emoji: string };

export type ResolvedSlot =
  | { kind: "A"; item: UserItem }
  | { kind: "B"; item: CatalogItem }
  | { kind: "none" };

export function resolveSlot(
  hotspot: HotspotLike,
  items: UserItem[],
  showroomMode: boolean,
  dismissed: Record<string, number>
): ResolvedSlot {
  // A 우선: 같은 핫스팟에 status != ok 인 사용자 아이템이 있으면 A
  const aCandidate = items.find(
    (i) => i.hotspotId === hotspot.id && i.status !== "ok"
  );
  if (aCandidate) return { kind: "A", item: aCandidate };

  // B: 쇼룸 모드일 때만 (또는 모드 OFF여도 가끔 보여주고 싶다면 여기 정책 변경)
  if (!showroomMode) return { kind: "none" };

  const candidates = CATALOG.filter((c) => c.hotspotId === hotspot.id);
  if (candidates.length === 0) return { kind: "none" };

  // dismiss 가중치: 많이 닫은 항목은 뒤로
  const sorted = [...candidates].sort(
    (a, b) => (dismissed[a.id] ?? 0) - (dismissed[b.id] ?? 0)
  );
  return { kind: "B", item: sorted[0] };
}

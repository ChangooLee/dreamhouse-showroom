"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { ROOMS, HOTSPOTS, type Hotspot, type RoomId } from "@/data/rooms";
import { useApp, RULES } from "@/lib/store";
import { resolveSlot, type ResolvedSlot } from "@/lib/selectors";
import HotspotCard from "./HotspotCard";

const ROOM_ORDER: RoomId[] = ["living", "kitchen", "bath", "bedroom"];

export default function World() {
  const { items, session, showroomMode, hydrated } = useApp();
  const [roomIdx, setRoomIdx] = useState(0);
  const room = ROOMS[ROOM_ORDER.indexOf(ROOM_ORDER[roomIdx])];
  const roomId = ROOM_ORDER[roomIdx];

  const hotspots = useMemo(
    () => HOTSPOTS.filter((h) => h.roomId === roomId),
    [roomId]
  );

  const sceneRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 70 }); // % 좌표 (캐릭터)
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [activeSlot, setActiveSlot] = useState<ResolvedSlot>({ kind: "none" });
  const [bubble, setBubble] = useState<string | null>(null);

  // 방 이동 시 캐릭터 위치 리셋
  useEffect(() => {
    setPos({ x: 50, y: 72 });
    setBubble(null);
    setActiveHotspot(null);
  }, [roomId]);

  // 키보드 이동
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeHotspot) return; // 모달 떠 있으면 무시
      const STEP = 4;
      let dx = 0, dy = 0;
      if (e.key === "ArrowLeft" || e.key === "a") dx = -STEP;
      else if (e.key === "ArrowRight" || e.key === "d") dx = STEP;
      else if (e.key === "ArrowUp" || e.key === "w") dy = -STEP;
      else if (e.key === "ArrowDown" || e.key === "s") dy = STEP;
      else if (e.key === "[") setRoomIdx((i) => (i - 1 + ROOM_ORDER.length) % ROOM_ORDER.length);
      else if (e.key === "]") setRoomIdx((i) => (i + 1) % ROOM_ORDER.length);
      else return;
      e.preventDefault();
      setPos((p) => ({
        x: Math.max(4, Math.min(96, p.x + dx)),
        y: Math.max(20, Math.min(92, p.y + dy)),
      }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeHotspot]);

  // 바닥 클릭 → 캐릭터 이동
  const onSceneClick = useCallback((e: React.MouseEvent) => {
    if (!sceneRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-hotspot]")) return;
    const r = sceneRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setPos({ x: Math.max(4, Math.min(96, x)), y: Math.max(20, Math.min(92, y)) });
  }, []);

  // 근접 핫스팟 자동 말풍선
  const nearestHotspot = useMemo(() => {
    let best: { h: Hotspot; d: number } | null = null;
    for (const h of hotspots) {
      const d = Math.hypot(h.x - pos.x, h.y - pos.y);
      if (!best || d < best.d) best = { h, d };
    }
    return best && best.d < 12 ? best.h : null;
  }, [hotspots, pos]);

  useEffect(() => {
    if (!hydrated) return;
    if (!nearestHotspot) {
      setBubble(null);
      return;
    }
    // 쿨다운/캡 체크
    const last = session.lastShownAt[nearestHotspot.id] ?? 0;
    if (Date.now() - last < RULES.hotspotCooldownMs) {
      setBubble(null);
      return;
    }
    const slot = resolveSlot(
      nearestHotspot,
      items,
      showroomMode,
      session.dismissed
    );
    if (slot.kind === "none") {
      setBubble(null);
      return;
    }
    if (slot.kind === "A" && session.shownA >= RULES.maxA) {
      setBubble(null);
      return;
    }
    if (slot.kind === "B" && session.shownB >= RULES.maxB) {
      setBubble(null);
      return;
    }
    if (slot.kind === "A") {
      setBubble(`어? ${slot.item.name} ${slot.item.status === "out" ? "다 떨어졌네" : "곧 필요할 것 같아"}`);
    } else {
      setBubble(slot.item.copy);
    }
  }, [nearestHotspot, items, session, showroomMode, hydrated]);

  const openHotspot = useCallback(
    (h: Hotspot) => {
      const slot = resolveSlot(h, items, showroomMode, session.dismissed);
      setActiveHotspot(h);
      setActiveSlot(slot);
    },
    [items, showroomMode, session.dismissed]
  );

  if (!hydrated) {
    return (
      <div className="h-[70vh] grid place-items-center text-ink/60">
        불러오는 중…
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4">
      {/* 미니맵 / 방 전환 */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-2">
          {ROOMS.map((r, i) => (
            <button
              key={r.id}
              onClick={() => setRoomIdx(i)}
              className={`px-3 py-1.5 rounded-full text-sm border transition ${
                i === roomIdx
                  ? "bg-ink text-cream border-ink"
                  : "bg-white/70 border-black/10 hover:bg-white"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
        <ShowroomToggle />
      </div>

      <p className="text-xs text-ink/60 mb-2">
        방향키/WASD로 이동 · 바닥 클릭으로 점프 · [ / ] 키로 방 전환 · 가구 클릭하면 카드가 펼쳐집니다.
      </p>

      <div
        ref={sceneRef}
        onClick={onSceneClick}
        className={`relative w-full aspect-[16/9] rounded-2xl overflow-hidden shadow-inner border border-black/10 bg-gradient-to-b ${room.bg} select-none`}
      >
        {/* 벽지 패턴 */}
        <div className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#000_1px,transparent_1px)] [background-size:14px_14px]" />

        {/* 바닥 */}
        <div
          className="absolute left-0 right-0 bottom-0 h-[28%]"
          style={{ background: room.floor, opacity: 0.55 }}
        />

        {/* 핫스팟들 */}
        {hotspots.map((h) => {
          const slot = resolveSlot(h, items, showroomMode, session.dismissed);
          const hasA = slot.kind === "A";
          const hasB = slot.kind === "B";
          const size = h.size ?? 64;
          return (
            <button
              key={h.id}
              data-hotspot
              onClick={(e) => {
                e.stopPropagation();
                openHotspot(h);
              }}
              className="absolute group"
              style={{
                left: `${h.x}%`,
                top: `${h.y}%`,
                transform: "translate(-50%, -50%)",
                width: size,
                height: size,
              }}
              title={h.label}
            >
              <div className="relative w-full h-full">
                <div
                  className={`absolute inset-0 rounded-2xl bg-white/80 group-hover:bg-white shadow-md flex items-center justify-center text-3xl border border-black/10 transition`}
                  style={{ fontSize: Math.max(28, size * 0.45) }}
                >
                  <span>{h.emoji}</span>
                </div>
                {(hasA || hasB) && (
                  <span
                    className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full animate-twinkle ${
                      hasA ? "bg-accent" : "bg-wishGold"
                    } shadow`}
                    aria-label={hasA ? "필요 알림" : "추천"}
                  />
                )}
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[11px] text-ink/70 whitespace-nowrap">
                  {h.label}
                </span>
              </div>
            </button>
          );
        })}

        {/* 캐릭터 */}
        <div
          className="absolute transition-all duration-200 ease-out"
          style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: "translate(-50%, -90%)" }}
        >
          {bubble && (
            <div className="mb-1 max-w-[220px] px-3 py-1.5 rounded-2xl bg-white border border-black/10 text-xs shadow animate-pop">
              {bubble}
            </div>
          )}
          <div className="w-10 h-10 rounded-full bg-ink text-cream grid place-items-center shadow-lg text-xl">
            🙂
          </div>
          <div className="w-10 h-1.5 mt-0.5 mx-auto rounded-full bg-black/30 blur-[1px]" />
        </div>
      </div>

      <div className="mt-2 flex justify-between text-xs text-ink/60">
        <span>{room.description}</span>
        <span>
          알림 사용량 — A {session.shownA}/{RULES.maxA} · B {session.shownB}/{RULES.maxB}
        </span>
      </div>

      {activeHotspot && (
        <HotspotCard
          hotspot={activeHotspot}
          slot={activeSlot}
          onClose={() => setActiveHotspot(null)}
        />
      )}
    </div>
  );
}

function ShowroomToggle() {
  const { showroomMode, toggleShowroomMode } = useApp();
  return (
    <button
      onClick={toggleShowroomMode}
      className={`text-xs px-3 py-1.5 rounded-full border transition ${
        showroomMode
          ? "bg-wishGold/20 border-wishGold text-ink"
          : "bg-white/70 border-black/10 text-ink/60"
      }`}
      title="OFF 시 추천(B) 카드가 거의 뜨지 않습니다."
    >
      쇼룸 모드 {showroomMode ? "ON" : "OFF"}
    </button>
  );
}

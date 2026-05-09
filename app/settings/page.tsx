"use client";

import Link from "next/link";
import { useApp, RULES } from "@/lib/store";

export default function SettingsPage() {
  const {
    showroomMode,
    toggleShowroomMode,
    resetSession,
    items,
    wish,
    events,
    hydrated,
  } = useApp();

  if (!hydrated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-ink/60">불러오는 중…</div>
    );
  }

  const wipe = () => {
    if (typeof window === "undefined") return;
    if (!confirm("모든 로컬 데이터를 삭제할까요? (되돌릴 수 없습니다)")) return;
    window.localStorage.removeItem("dreamhouse:v1");
    window.location.reload();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-end justify-between mb-4">
        <h1 className="text-xl font-bold">설정</h1>
        <Link
          href="/"
          className="text-sm px-3 py-1.5 rounded-full border border-black/10 hover:bg-white"
        >
          ← 월드로
        </Link>
      </div>

      <section className="rounded-2xl bg-white border border-black/10 p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">쇼룸 모드</div>
            <div className="text-xs text-ink/60">
              ON: 추천(B) 카드도 함께 노출 · OFF: 내가 등록한 물건(A)만 알림
            </div>
          </div>
          <button
            onClick={toggleShowroomMode}
            className={`text-xs px-3 py-1.5 rounded-full border transition ${
              showroomMode
                ? "bg-wishGold/20 border-wishGold"
                : "bg-cream border-black/10 text-ink/60"
            }`}
          >
            {showroomMode ? "ON" : "OFF"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-black/10 p-4 mb-4">
        <div className="text-sm font-semibold mb-2">알림 규칙</div>
        <ul className="text-xs text-ink/70 space-y-1">
          <li>· 세션당 A 최대 {RULES.maxA}건, B 최대 {RULES.maxB}건</li>
          <li>· 같은 핫스팟 쿨다운 {Math.round(RULES.hotspotCooldownMs / 1000)}초</li>
          <li>· 닫은 추천은 노출 가중치가 낮아집니다</li>
        </ul>
        <button
          onClick={resetSession}
          className="mt-3 text-xs px-3 py-1.5 rounded-full border border-black/10 hover:bg-cream"
        >
          이번 세션 카운터 초기화
        </button>
      </section>

      <section className="rounded-2xl bg-white border border-black/10 p-4 mb-4">
        <div className="text-sm font-semibold mb-2">데이터 요약</div>
        <ul className="text-xs text-ink/70 grid grid-cols-3 gap-2">
          <li className="rounded-xl bg-cream p-3">내 물건 <b className="block text-base text-ink">{items.length}</b></li>
          <li className="rounded-xl bg-cream p-3">위시 <b className="block text-base text-ink">{wish.length}</b></li>
          <li className="rounded-xl bg-cream p-3">최근 이벤트 <b className="block text-base text-ink">{events.length}</b></li>
        </ul>
        <button
          onClick={wipe}
          className="mt-3 text-xs px-3 py-1.5 rounded-full border border-accent text-accent hover:bg-accent/10"
        >
          모든 로컬 데이터 삭제
        </button>
      </section>

      <section className="rounded-2xl bg-white border border-black/10 p-4">
        <div className="text-sm font-semibold mb-1">법적 고지</div>
        <p className="text-xs text-ink/70">
          본 사이트는 쿠팡 파트너스 활동의 일환으로 일부 링크를 통해 발생하는 수수료를 제공받을 수 있습니다.
          상품 정보·가격은 쿠팡 사이트의 표시를 우선합니다.
        </p>
        <div className="mt-2 text-xs flex gap-3">
          <Link href="/legal/privacy" className="hover:underline">개인정보처리방침</Link>
          <Link href="/legal/terms" className="hover:underline">이용약관</Link>
        </div>
      </section>
    </div>
  );
}

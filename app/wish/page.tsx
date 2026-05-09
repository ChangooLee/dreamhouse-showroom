"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";

export default function WishPage() {
  const { wish, removeWish, clearWish, logEvent, hydrated } = useApp();

  if (!hydrated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-ink/60">불러오는 중…</div>
    );
  }

  const openAll = () => {
    if (wish.length === 0) return;
    wish.forEach((w) => {
      logEvent({ type: "checkout", refType: w.source, refId: w.refId });
      window.open(w.partnerUrl, "_blank", "noopener,noreferrer");
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-end justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">위시박스</h1>
          <p className="text-sm text-ink/60 mt-1">
            발견한 항목을 모아두는 곳. 한 번에 쿠팡으로 떠나거나 개별로 확인하세요.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm px-3 py-1.5 rounded-full border border-black/10 hover:bg-white"
        >
          ← 월드로
        </Link>
      </div>

      {wish.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 p-10 text-center text-ink/60 bg-white/60">
          아직 담은 항목이 없습니다. 집을 둘러보다가 마음에 드는 가구·소품을 담아보세요.
        </div>
      ) : (
        <>
          <ul className="grid sm:grid-cols-2 gap-3">
            {wish.map((w) => (
              <li
                key={w.id}
                className="rounded-2xl bg-white border border-black/10 p-4 flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-cream grid place-items-center text-2xl">
                  {w.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{w.name}</div>
                  <div className="text-[11px] text-ink/60">
                    {w.source === "A" ? "내 물건" : "추천(광고)"}
                  </div>
                </div>
                <a
                  href={w.partnerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logEvent({
                      type: "click",
                      refType: w.source,
                      refId: w.refId,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-ink text-cream text-xs hover:opacity-90"
                >
                  쿠팡 ↗
                </a>
                <button
                  onClick={() => removeWish(w.id)}
                  className="text-ink/50 hover:text-ink text-sm px-1"
                  aria-label="삭제"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={clearWish}
              className="text-sm text-ink/60 hover:text-ink underline"
            >
              모두 비우기
            </button>
            <button
              onClick={openAll}
              className="px-4 py-2 rounded-xl bg-ink text-cream text-sm hover:opacity-90"
            >
              모두 쿠팡에서 열기 ({wish.length}) ↗
            </button>
          </div>

          <p className="mt-3 text-[11px] text-ink/50">
            ※ 일괄 열기는 새 탭들을 한 번에 띄웁니다. 브라우저의 팝업 차단을 잠시 허용해 주세요.
            일부 링크는 쿠팡 파트너스 활동의 일환으로 수수료가 발생할 수 있습니다.
          </p>
        </>
      )}
    </div>
  );
}

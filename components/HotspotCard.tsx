"use client";

import { useEffect } from "react";
import type { HotspotLike, ResolvedSlot } from "@/lib/selectors";
import { useApp } from "@/lib/store";

export default function HotspotCard({
  hotspot,
  slot,
  onClose,
}: {
  hotspot: HotspotLike;
  slot: ResolvedSlot;
  onClose: () => void;
}) {
  const {
    addWish,
    logEvent,
    markBought,
    noteSessionShown,
    noteHotspotShown,
    noteDismiss,
  } = useApp();

  useEffect(() => {
    noteHotspotShown(hotspot.id);
    if (slot.kind === "A") {
      noteSessionShown("A");
      logEvent({ type: "impression", refType: "A", refId: slot.item.id });
    } else if (slot.kind === "B") {
      noteSessionShown("B");
      logEvent({ type: "impression", refType: "B", refId: slot.item.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    if (slot.kind === "B") noteDismiss(slot.item.id);
    if (slot.kind !== "none") {
      logEvent({
        type: "dismiss",
        refType: slot.kind,
        refId: slot.item.id.toString(),
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm grid place-items-center p-4"
      onClick={close}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-2 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">{hotspot.emoji}</span>
            <div>
              <div className="text-xs text-ink/60">{hotspot.label}</div>
              {slot.kind === "A" && (
                <div className="text-[11px] inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full bg-accent/10 text-accent">
                  ● 내 물건
                </div>
              )}
              {slot.kind === "B" && (
                <div className="text-[11px] inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full bg-wishGold/15 text-wishGold">
                  ● 추천 · 광고
                </div>
              )}
            </div>
          </div>
          <button
            onClick={close}
            className="text-ink/60 hover:text-ink text-lg"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        <div className="px-5 pb-4">
          {slot.kind === "none" && (
            <EmptyBody onClose={onClose} hotspotLabel={hotspot.label} />
          )}
          {slot.kind === "A" && (
            <ABody
              onWish={() => {
                addWish({
                  source: "A",
                  refId: slot.item.id,
                  name: slot.item.name,
                  partnerUrl:
                    slot.item.partnerUrl ??
                    `https://www.coupang.com/np/search?q=${encodeURIComponent(
                      slot.item.name
                    )}`,
                  emoji: hotspot.emoji,
                });
                logEvent({ type: "wish", refType: "A", refId: slot.item.id });
                onClose();
              }}
              onBuyNow={() => {
                logEvent({ type: "click", refType: "A", refId: slot.item.id });
                logEvent({ type: "checkout", refType: "A", refId: slot.item.id });
                window.open(
                  slot.item.partnerUrl ??
                    `https://www.coupang.com/np/search?q=${encodeURIComponent(
                      slot.item.name
                    )}`,
                  "_blank",
                  "noopener,noreferrer"
                );
              }}
              onMarkBought={() => {
                markBought(slot.item.id);
                onClose();
              }}
              name={slot.item.name}
              status={slot.item.status}
            />
          )}
          {slot.kind === "B" && (
            <BBody
              onWish={() => {
                addWish({
                  source: "B",
                  refId: slot.item.id,
                  name: slot.item.name,
                  partnerUrl: slot.item.partnerUrl,
                  emoji: slot.item.emoji,
                });
                logEvent({ type: "wish", refType: "B", refId: slot.item.id });
                onClose();
              }}
              onBuyNow={() => {
                logEvent({ type: "click", refType: "B", refId: slot.item.id });
                logEvent({ type: "checkout", refType: "B", refId: slot.item.id });
                window.open(slot.item.partnerUrl, "_blank", "noopener,noreferrer");
              }}
              name={slot.item.name}
              copy={slot.item.copy}
              emoji={slot.item.emoji}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ABody({
  name,
  status,
  onWish,
  onBuyNow,
  onMarkBought,
}: {
  name: string;
  status: "ok" | "soon" | "out";
  onWish: () => void;
  onBuyNow: () => void;
  onMarkBought: () => void;
}) {
  return (
    <div>
      <div className="rounded-xl bg-cream p-4 mb-3">
        <div className="text-sm text-ink/70">까먹은 물건 알림</div>
        <div className="text-lg font-semibold mt-0.5">{name}</div>
        <div className="text-xs mt-1">
          상태:{" "}
          <span
            className={
              status === "out"
                ? "text-accent"
                : status === "soon"
                ? "text-wishGold"
                : "text-emerald-600"
            }
          >
            {status === "out" ? "다 떨어짐" : status === "soon" ? "곧 필요" : "충분"}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={onMarkBought}
          className="px-3 py-2 rounded-xl border border-black/10 hover:bg-cream text-sm"
        >
          이미 샀어요
        </button>
        <button
          onClick={onWish}
          className="px-3 py-2 rounded-xl border border-wishGold bg-wishGold/10 hover:bg-wishGold/20 text-sm"
        >
          위시박스에 담기
        </button>
        <button
          onClick={onBuyNow}
          className="px-3 py-2 rounded-xl bg-ink text-cream text-sm hover:opacity-90"
        >
          쿠팡에서 보기 ↗
        </button>
      </div>
      <p className="mt-3 text-[11px] text-ink/50">
        ※ 외부 링크는 새 탭으로 열립니다. 일부는 쿠팡 파트너스 활동의 일환으로 수수료가 발생할 수 있습니다.
      </p>
    </div>
  );
}

function BBody({
  name,
  copy,
  emoji,
  onWish,
  onBuyNow,
}: {
  name: string;
  copy: string;
  emoji: string;
  onWish: () => void;
  onBuyNow: () => void;
}) {
  return (
    <div>
      <div className="rounded-xl bg-cream p-4 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-white grid place-items-center text-2xl border border-black/10">
            {emoji}
          </div>
          <div>
            <div className="text-sm text-ink/60">이 공간에 어울리는</div>
            <div className="text-lg font-semibold">{name}</div>
          </div>
        </div>
        <p className="mt-3 text-sm text-ink/80">{copy}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onWish}
          className="px-3 py-2 rounded-xl border border-wishGold bg-wishGold/10 hover:bg-wishGold/20 text-sm"
        >
          위시박스에 담기
        </button>
        <button
          onClick={onBuyNow}
          className="px-3 py-2 rounded-xl bg-ink text-cream text-sm hover:opacity-90"
        >
          쿠팡에서 보기 ↗
        </button>
      </div>
      <p className="mt-3 text-[11px] text-ink/50">
        ※ 추천(광고) 항목입니다. 쿠팡 파트너스 활동의 일환으로 일정 수수료가 발생할 수 있습니다.
      </p>
    </div>
  );
}

function EmptyBody({
  onClose,
  hotspotLabel,
}: {
  onClose: () => void;
  hotspotLabel: string;
}) {
  return (
    <div>
      <div className="rounded-xl bg-cream p-4 mb-3">
        <div className="text-sm text-ink/70">
          이 {hotspotLabel} 자리에는 지금 알림이 없습니다.
        </div>
        <p className="text-xs mt-1 text-ink/60">
          “내 물건” 페이지에서 자주 까먹는 품목을 등록해 두면, 이 자리에서 알려드릴게요.
        </p>
      </div>
      <div className="text-right">
        <button
          onClick={onClose}
          className="px-3 py-2 rounded-xl bg-ink text-cream text-sm hover:opacity-90"
        >
          닫기
        </button>
      </div>
    </div>
  );
}

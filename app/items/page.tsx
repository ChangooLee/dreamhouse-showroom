"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp, type ItemStatus } from "@/lib/store";
import { HOTSPOTS, ROOMS, type RoomId } from "@/data/rooms";

const STATUS_LABEL: Record<ItemStatus, string> = {
  ok: "충분",
  soon: "곧 필요",
  out: "다 떨어짐",
};

export default function ItemsPage() {
  const { items, addItem, updateItem, removeItem, hydrated } = useApp();
  const [name, setName] = useState("");
  const [hotspotId, setHotspotId] = useState(HOTSPOTS[0].id);
  const [status, setStatus] = useState<ItemStatus>("out");
  const [cycle, setCycle] = useState<number | "">("");

  if (!hydrated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-ink/60">불러오는 중…</div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const hs = HOTSPOTS.find((h) => h.id === hotspotId)!;
    addItem({
      name: name.trim(),
      hotspotId,
      roomId: hs.roomId,
      status,
      cycleDays: cycle === "" ? undefined : Number(cycle),
      partnerUrl: `https://www.coupang.com/np/search?q=${encodeURIComponent(
        name.trim()
      )}`,
    });
    setName("");
    setStatus("out");
    setCycle("");
  };

  const grouped: Record<RoomId, typeof items> = {
    living: [],
    kitchen: [],
    bath: [],
    bedroom: [],
  };
  items.forEach((i) => grouped[i.roomId].push(i));

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-end justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">내 물건 관리 (A)</h1>
          <p className="text-sm text-ink/60 mt-1">
            자주 까먹는 물건을 방·가구에 등록해두세요. 가까이 가면 캐릭터가 알려줍니다.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm px-3 py-1.5 rounded-full border border-black/10 hover:bg-white"
        >
          ← 월드로
        </Link>
      </div>

      <form
        onSubmit={submit}
        className="rounded-2xl bg-white border border-black/10 p-4 grid sm:grid-cols-5 gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예) 케찹"
          className="sm:col-span-2 px-3 py-2 rounded-lg border border-black/10 bg-cream text-sm"
        />
        <select
          value={hotspotId}
          onChange={(e) => setHotspotId(e.target.value)}
          className="px-3 py-2 rounded-lg border border-black/10 bg-cream text-sm"
        >
          {ROOMS.map((r) => (
            <optgroup key={r.id} label={r.name}>
              {HOTSPOTS.filter((h) => h.roomId === r.id).map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ItemStatus)}
          className="px-3 py-2 rounded-lg border border-black/10 bg-cream text-sm"
        >
          <option value="out">다 떨어짐</option>
          <option value="soon">곧 필요</option>
          <option value="ok">충분</option>
        </select>
        <input
          value={cycle}
          onChange={(e) =>
            setCycle(e.target.value === "" ? "" : Number(e.target.value))
          }
          placeholder="주기(일)"
          type="number"
          min={1}
          className="px-3 py-2 rounded-lg border border-black/10 bg-cream text-sm"
        />
        <button
          type="submit"
          className="sm:col-span-5 px-3 py-2 rounded-lg bg-ink text-cream text-sm hover:opacity-90"
        >
          추가
        </button>
      </form>

      <div className="mt-6 space-y-6">
        {ROOMS.map((r) => (
          <section key={r.id}>
            <h2 className="text-sm font-semibold mb-2">{r.name}</h2>
            {grouped[r.id].length === 0 ? (
              <div className="text-xs text-ink/50">등록된 물건이 없습니다.</div>
            ) : (
              <ul className="grid sm:grid-cols-2 gap-2">
                {grouped[r.id].map((it) => {
                  const hs = HOTSPOTS.find((h) => h.id === it.hotspotId);
                  return (
                    <li
                      key={it.id}
                      className="rounded-xl bg-white border border-black/10 p-3 flex items-center gap-3"
                    >
                      <div className="text-xl">{hs?.emoji ?? "📦"}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {it.name}{" "}
                          <span className="text-[11px] text-ink/50">
                            · {hs?.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-ink/60">
                          상태: {STATUS_LABEL[it.status]}
                          {it.cycleDays ? ` · ${it.cycleDays}일 주기` : ""}
                        </div>
                      </div>
                      <select
                        value={it.status}
                        onChange={(e) =>
                          updateItem(it.id, {
                            status: e.target.value as ItemStatus,
                            lastCheckedAt: Date.now(),
                          })
                        }
                        className="text-xs px-2 py-1 rounded border border-black/10 bg-cream"
                      >
                        <option value="ok">충분</option>
                        <option value="soon">곧 필요</option>
                        <option value="out">다 떨어짐</option>
                      </select>
                      <button
                        onClick={() => removeItem(it.id)}
                        className="text-ink/50 hover:text-ink text-sm px-1"
                        aria-label="삭제"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

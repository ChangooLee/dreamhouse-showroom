"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RoomId } from "@/data/rooms";
import { SEED_USER_ITEMS } from "@/data/seedItems";

export type ItemStatus = "ok" | "soon" | "out";

export type UserItem = {
  id: string;
  name: string;
  hotspotId: string;
  roomId: RoomId;
  cycleDays?: number;
  status: ItemStatus;
  partnerUrl?: string;
  createdAt: number;
  lastCheckedAt: number;
};

export type WishItem = {
  id: string;
  source: "A" | "B";
  refId: string; // UserItem.id or CatalogItem.id
  name: string;
  partnerUrl: string;
  emoji: string;
  addedAt: number;
};

export type EventLog = {
  type: "impression" | "click" | "wish" | "dismiss" | "checkout";
  refType: "A" | "B";
  refId: string;
  ts: number;
};

type SessionState = {
  shownA: number;
  shownB: number;
  lastShownAt: Record<string, number>; // hotspotId -> ts
  dismissed: Record<string, number>;   // catalog id -> count
};

type AppState = {
  items: UserItem[];
  wish: WishItem[];
  events: EventLog[];
  showroomMode: boolean;
  session: SessionState;
  hydrated: boolean;

  addItem: (i: Omit<UserItem, "id" | "createdAt" | "lastCheckedAt">) => void;
  updateItem: (id: string, patch: Partial<UserItem>) => void;
  removeItem: (id: string) => void;
  markBought: (id: string) => void;

  addWish: (w: Omit<WishItem, "id" | "addedAt">) => void;
  removeWish: (id: string) => void;
  clearWish: () => void;

  logEvent: (e: Omit<EventLog, "ts">) => void;

  toggleShowroomMode: () => void;

  noteHotspotShown: (hotspotId: string) => void;
  noteSessionShown: (kind: "A" | "B") => void;
  noteDismiss: (catalogId: string) => void;
  resetSession: () => void;

  setHydrated: () => void;
};

const SESSION_INIT: SessionState = {
  shownA: 0,
  shownB: 0,
  lastShownAt: {},
  dismissed: {},
};

const uid = () =>
  (globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2) + Date.now().toString(36));

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      items: [],
      wish: [],
      events: [],
      showroomMode: true,
      session: SESSION_INIT,
      hydrated: false,

      addItem: (i) =>
        set((s) => ({
          items: [
            ...s.items,
            {
              ...i,
              id: uid(),
              createdAt: Date.now(),
              lastCheckedAt: Date.now(),
            },
          ],
        })),

      updateItem: (id, patch) =>
        set((s) => ({
          items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        })),

      removeItem: (id) =>
        set((s) => ({ items: s.items.filter((it) => it.id !== id) })),

      markBought: (id) =>
        set((s) => ({
          items: s.items.map((it) =>
            it.id === id
              ? { ...it, status: "ok", lastCheckedAt: Date.now() }
              : it
          ),
        })),

      addWish: (w) =>
        set((s) => {
          if (s.wish.some((x) => x.refId === w.refId && x.source === w.source))
            return s;
          return {
            wish: [...s.wish, { ...w, id: uid(), addedAt: Date.now() }],
          };
        }),

      removeWish: (id) =>
        set((s) => ({ wish: s.wish.filter((w) => w.id !== id) })),

      clearWish: () => set({ wish: [] }),

      logEvent: (e) =>
        set((s) => ({
          events: [...s.events.slice(-499), { ...e, ts: Date.now() }],
        })),

      toggleShowroomMode: () =>
        set((s) => ({ showroomMode: !s.showroomMode })),

      noteHotspotShown: (hotspotId) =>
        set((s) => ({
          session: {
            ...s.session,
            lastShownAt: { ...s.session.lastShownAt, [hotspotId]: Date.now() },
          },
        })),

      noteSessionShown: (kind) =>
        set((s) => ({
          session: {
            ...s.session,
            shownA: s.session.shownA + (kind === "A" ? 1 : 0),
            shownB: s.session.shownB + (kind === "B" ? 1 : 0),
          },
        })),

      noteDismiss: (catalogId) =>
        set((s) => ({
          session: {
            ...s.session,
            dismissed: {
              ...s.session.dismissed,
              [catalogId]: (s.session.dismissed[catalogId] ?? 0) + 1,
            },
          },
        })),

      resetSession: () => set({ session: SESSION_INIT }),

      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "dreamhouse:v1",
      partialize: (s) => ({
        items: s.items,
        wish: s.wish,
        events: s.events.slice(-200),
        showroomMode: s.showroomMode,
        // session은 영속화하지 않음 (방문마다 초기화)
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // 첫 사용자라면 시드 아이템 주입
        if (state.items.length === 0) {
          state.items = SEED_USER_ITEMS.map((i) => ({
            ...i,
            id: uid(),
            createdAt: Date.now(),
            lastCheckedAt: Date.now(),
          }));
        }
        state.session = SESSION_INIT;
        state.hydrated = true;
      },
    }
  )
);

// 알림 규칙 (피로도 통제)
export const RULES = {
  maxA: 3,
  maxB: 2,
  hotspotCooldownMs: 45_000,
  dismissDecayThreshold: 2, // 같은 카탈로그 2번 닫으면 노출 차감
};

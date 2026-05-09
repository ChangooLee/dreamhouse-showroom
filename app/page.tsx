"use client";

import dynamic from "next/dynamic";

const World3D = dynamic(() => import("@/components/world3d/World3D"), {
  ssr: false,
  loading: () => (
    <div className="h-[80vh] grid place-items-center text-ink/60">
      3D 월드를 불러오는 중…
    </div>
  ),
});

export default function HomePage() {
  return <World3D />;
}

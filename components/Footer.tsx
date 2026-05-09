import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-black/10 bg-cream/80 mt-8">
      <div className="max-w-6xl mx-auto px-4 py-4 text-xs text-ink/70 flex flex-wrap items-center gap-x-4 gap-y-1 justify-between">
        <p>
          본 사이트의 일부 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의
          수수료를 제공받을 수 있습니다.
        </p>
        <div className="flex gap-3">
          <Link href="/legal/privacy" className="hover:underline">개인정보처리방침</Link>
          <Link href="/legal/terms" className="hover:underline">이용약관</Link>
        </div>
      </div>
    </footer>
  );
}

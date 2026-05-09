import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "드림하우스 쇼룸",
  description:
    "쇼핑몰처럼 보이지 않는 쇼룸. 가상의 큰 집을 돌아다니며, 까먹은 생필품과 갖고 싶은 물건을 발견하세요.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-cream text-ink min-h-screen flex flex-col">
        <header className="border-b border-black/10 bg-cream/90 backdrop-blur sticky top-0 z-30">
          <nav className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between text-sm">
            <Link href="/" className="font-bold tracking-tight">
              🏠 드림하우스 쇼룸
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/" className="hover:underline">월드</Link>
              <Link href="/wish" className="hover:underline">위시박스</Link>
              <Link href="/items" className="hover:underline">내 물건</Link>
              <Link href="/settings" className="hover:underline">설정</Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

export default function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-8 prose prose-sm">
      <h1 className="text-xl font-bold mb-2">이용약관 (요약)</h1>
      <p className="text-sm text-ink/70">
        본 서비스는 가상의 집을 탐색하며 생활용품·가구를 발견하는 콘텐츠 사이트입니다.
        “추천(광고)”으로 표시된 항목은 쿠팡 파트너스 등 제휴 링크를 포함합니다.
      </p>
      <h2 className="text-base font-semibold mt-4">광고 표시</h2>
      <p className="text-sm text-ink/70">
        모든 추천 카드는 <b>‘추천 · 광고’ 배지</b>를 상시 노출하며, 푸터에도 제휴 고지 문구가 노출됩니다.
      </p>
      <h2 className="text-base font-semibold mt-4">상품 정보 책임</h2>
      <p className="text-sm text-ink/70">
        실제 상품·가격·재고·배송은 쿠팡의 표시를 우선합니다. 본 서비스는 쇼핑 중개자가 아닙니다.
      </p>
      <h2 className="text-base font-semibold mt-4">금지 행위</h2>
      <ul className="list-disc pl-5 text-sm text-ink/70">
        <li>자동화 도구로 부당한 클릭/노출을 유발하는 행위</li>
        <li>본 서비스 콘텐츠의 무단 수집·재배포</li>
      </ul>
    </article>
  );
}

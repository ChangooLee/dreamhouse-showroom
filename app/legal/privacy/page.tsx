export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-8 prose prose-sm">
      <h1 className="text-xl font-bold mb-2">개인정보처리방침 (요약)</h1>
      <p className="text-sm text-ink/70">
        드림하우스 쇼룸은 회원가입 없이 동작하며, 사용자가 등록하는 물건 목록·위시박스·세션 카운터는
        <b> 사용자 브라우저의 로컬 저장소(localStorage)</b>에만 저장합니다. 서버로 전송하지 않습니다.
      </p>
      <h2 className="text-base font-semibold mt-4">수집 항목</h2>
      <ul className="list-disc pl-5 text-sm text-ink/70">
        <li>사용자가 입력한 물건명, 핫스팟 위치, 상태, 주기 (선택)</li>
        <li>위시박스 항목, 알림 노출/클릭/닫기 이벤트 (로컬 저장)</li>
      </ul>
      <h2 className="text-base font-semibold mt-4">제3자 전송</h2>
      <p className="text-sm text-ink/70">
        없음. 단, “쿠팡에서 보기” 클릭 시 쿠팡 사이트로 이동하며, 이후 처리는 쿠팡의 정책을 따릅니다.
      </p>
      <h2 className="text-base font-semibold mt-4">데이터 삭제</h2>
      <p className="text-sm text-ink/70">
        설정 페이지의 “모든 로컬 데이터 삭제” 또는 브라우저의 사이트 데이터 삭제로 즉시 제거됩니다.
      </p>
    </article>
  );
}

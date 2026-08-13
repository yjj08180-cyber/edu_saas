function normalizeOrigin(value: string): string {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return withProtocol.replace(/\/+$/, "");
}

export function getAuthRedirectOrigin(browserOrigin: string): string {
  return normalizeOrigin(browserOrigin);
}

/**
 * 로그인 후 돌아갈 경로를 내부 경로로만 좁힌다.
 *
 * 이 값은 프록시가 `?next=`로 붙이고, 매직링크 이메일에 실려 나갔다가
 * `/auth/confirm`에서 리다이렉트 대상이 된다. 외부로 나갈 수 있는 형태를
 * 하나라도 통과시키면 그대로 오픈 리다이렉트가 된다.
 *
 * `//evil.com`은 프로토콜 상대 URL이고, `/\evil.com`은 일부 브라우저가
 * 역슬래시를 슬래시로 정규화해 같은 결과를 낸다. 둘 다 막는다.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/today"): string {
  if (!value || !value.startsWith("/")) return fallback;

  // URL 파서는 탭·개행 같은 C0 제어문자를 정규화 과정에서 제거한다. 파싱 전에
  // 원문과 퍼센트 디코딩된 각 층을 검사해야 `/%09/evil.example` 같은 값이
  // 프로토콜 상대 URL로 다시 해석되는 경로를 닫을 수 있다.
  let decoded = value;
  for (let index = 0; index < 5; index += 1) {
    if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(decoded)) {
      return fallback;
    }
    try {
      const nextDecoded = decodeURIComponent(decoded);
      if (nextDecoded === decoded) break;
      decoded = nextDecoded;
    } catch {
      return fallback;
    }
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(decoded)) {
    return fallback;
  }

  try {
    const base = new URL("https://internal.invalid");
    const target = new URL(value, base);
    if (target.origin !== base.origin) return fallback;
    const normalized = `${target.pathname}${target.search}${target.hash}`;
    if (!normalized.startsWith("/") || normalized.startsWith("//")) return fallback;
    return normalized;
  } catch {
    return fallback;
  }
}

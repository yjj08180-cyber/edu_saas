/**
 * 세특 초안 정책 검사.
 *
 * 이전에는 이 검사들이 화면에서 `<CheckItem ok>`로 하드코딩되어 내용과 무관하게
 * 항상 통과를 표시했다. 제품의 핵심 주장이 "근거에 묶인 생성"인데 그것을 화면에서
 * 증명하는 체크리스트가 검사 시늉만 하고 있었고, 교사가 이를 믿고 확정하면
 * 실명이 포함된 초안이 NEIS로 나갈 수 있었다.
 */

/** 생기부 서술에 허용되는 명사형 종결어미. */
const OBSERVATIONAL_ENDINGS = ["함", "됨", "임", "음", "짐", "옴", "감", "탐", "봄"];

/**
 * 초안 본문에 섞여 들어간 학생 실명을 찾는다.
 *
 * 두 글자 미만 이름은 일반 명사와 충돌해 오탐이 크므로 검사 대상에서 제외한다.
 * 가명 운영 모드와 무관하게 항상 원본 실명을 대상으로 한다 — 표시명이 가려져도
 * 본문에 실명이 남아 있으면 내보내기 시 유출되기 때문이다.
 */
export function findRealNames(text: string, names: string[]): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  return names.filter((name) => {
    const trimmed = name?.trim() ?? "";
    if (trimmed.length < 2 || seen.has(trimmed)) return false;
    if (!text.includes(trimmed)) return false;
    seen.add(trimmed);
    return true;
  });
}

/**
 * 관찰체('~함') 종결이 아닌 문장을 찾는다.
 *
 * 마침표·물음표·느낌표 또는 줄바꿈으로 문장을 나눈 뒤 각 문장의 마지막 글자를 본다.
 */
export function findNonObservationalSentences(text: string): string[] {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim().replace(/[.!?]+$/, "").trim())
    .filter(Boolean)
    .filter((sentence) => !OBSERVATIONAL_ENDINGS.includes(sentence.slice(-1)));
}

/** NEIS 세특 입력란은 한글 3바이트 기준으로 바이트 수를 센다. */
export function koreanByteLength(value: string): number {
  return Array.from(value).reduce((total, character) => total + (character.charCodeAt(0) > 127 ? 3 : 1), 0);
}

const CHOSEONG = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

export function getChoseong(value: string): string {
  return Array.from(value)
    .map((char) => {
      const code = char.charCodeAt(0) - 0xac00;
      if (code < 0 || code > 11171) return char;
      return CHOSEONG[Math.floor(code / 588)];
    })
    .join("");
}

export function matchesStudentSearch(name: string, number: number, query: string): boolean {
  const normalized = query.trim();
  if (!normalized) return true;
  if (/^\d+$/.test(normalized)) return String(number) === normalized;
  const isChoseong = Array.from(normalized).every((char) => CHOSEONG.includes(char));
  return isChoseong ? getChoseong(name).includes(normalized) : name.includes(normalized);
}

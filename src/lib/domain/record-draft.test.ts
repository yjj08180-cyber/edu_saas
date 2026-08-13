import { describe, expect, it } from "vitest";
import { findNonObservationalSentences, findRealNames, koreanByteLength } from "./record-draft";

describe("findRealNames", () => {
  const roster = ["박서연", "김민준", "이하", "최수빈"];

  it("본문에 등장한 실명만 찾는다", () => {
    expect(findRealNames("박서연 학생이 발표를 주도함.", roster)).toEqual(["박서연"]);
  });

  it("여러 명이 섞여 있으면 모두 찾는다", () => {
    expect(findRealNames("박서연과 최수빈이 함께 조사함.", roster)).toEqual(["박서연", "최수빈"]);
  });

  it("실명이 없으면 빈 배열", () => {
    expect(findRealNames("조별 활동에서 역할 분담을 주도함.", roster)).toEqual([]);
  });

  it("두 글자 미만 이름은 오탐 방지를 위해 건너뛴다", () => {
    expect(findRealNames("이하 내용을 정리함.", ["이"])).toEqual([]);
  });

  it("빈 본문과 빈 명렬을 견딘다", () => {
    expect(findRealNames("", roster)).toEqual([]);
    expect(findRealNames("아무 문장.", [])).toEqual([]);
  });
});

describe("findNonObservationalSentences", () => {
  it("관찰체 종결만 있으면 통과", () => {
    expect(findNonObservationalSentences("자료를 정리함. 발표에서 근거를 제시함.")).toEqual([]);
  });

  it("관찰체가 아닌 문장을 집어낸다", () => {
    expect(findNonObservationalSentences("자료를 정리했습니다. 발표를 잘함."))
      .toEqual(["자료를 정리했습니다"]);
  });

  it("허용 종결어미 전체를 인정한다", () => {
    expect(findNonObservationalSentences("정리함. 향상됨. 우수임. 보임. 좋아짐.")).toEqual([]);
  });

  it("줄바꿈도 문장 경계로 본다", () => {
    expect(findNonObservationalSentences("정리함\n발표가 훌륭했다")).toEqual(["발표가 훌륭했다"]);
  });

  it("빈 문자열을 견딘다", () => {
    expect(findNonObservationalSentences("")).toEqual([]);
  });
});

describe("koreanByteLength", () => {
  it("한글은 3바이트, ASCII는 1바이트", () => {
    expect(koreanByteLength("가")).toBe(3);
    expect(koreanByteLength("ab")).toBe(2);
    expect(koreanByteLength("가b")).toBe(4);
  });

  it("빈 문자열은 0", () => {
    expect(koreanByteLength("")).toBe(0);
  });

  it("서로게이트 쌍도 실제 UTF-8 바이트로 센다", () => {
    expect(koreanByteLength("😀")).toBe(4);
  });
});

import { describe, expect, it } from "vitest";
import { getChoseong, matchesStudentSearch } from "@/lib/domain/search";

describe("학생 검색", () => {
  it("한글 이름을 초성으로 변환한다", () => {
    expect(getChoseong("박서연")).toBe("ㅂㅅㅇ");
  });

  it("이름·번호·초성으로 검색한다", () => {
    expect(matchesStudentSearch("박서연", 11, "ㅂㅅㅇ")).toBe(true);
    expect(matchesStudentSearch("박서연", 11, "11")).toBe(true);
    expect(matchesStudentSearch("박서연", 11, "서연")).toBe(true);
    expect(matchesStudentSearch("박서연", 11, "김")).toBe(false);
  });
});

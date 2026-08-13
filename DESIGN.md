---
name: 담임수첩
description: 고등학교 담임교사의 학생 기록이 후속 업무와 NEIS 산출물로 이어지는 업무 도구
colors:
  canvas: "#ffffff"
  soft: "#f1f4f7"
  soft-blue: "#eef4ff"
  ink: "#1c1e21"
  deep: "#0a1317"
  steel: "#5d6c7b"
  stone: "#8595a4"
  line: "#dee3e9"
  primary: "#0064e0"
  primary-deep: "#0457cb"
  critical: "#e41e3f"
  success: "#31a24c"
  attention: "#9a6700"
  purple: "#a121ce"
  selection: "#dbeafe"
  tint-critical: "#fef2f2"
  tint-success: "#f0fdf4"
  tint-attention: "#fffbeb"
  tint-purple: "#faf5ff"
  tint-blue: "#eff6ff"
  tint-promo: "#fef3c7"
  on-critical: "#d41939"
  on-success: "#267e3b"
  on-attention: "#916100"
  importance-mid: "#c78008"
  track-off: "#7e91a9"
typography:
  display:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 500
    lineHeight: 1.28
    letterSpacing: "-0.025em"
  display-compact:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "2rem"
    fontWeight: 500
    lineHeight: 1.28
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
  eyebrow:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 720
    letterSpacing: "0.02em"
  micro:
    fontFamily: "Montserrat, Pretendard Variable, Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 700
    letterSpacing: "0.05em"
rounded:
  tile: "12px"
  card: "16px"
  sheet: "24px"
  pill: "9999px"
spacing:
  page-x: "44px"
  page-y: "40px"
  page-x-mobile: "18px"
  page-y-mobile: "24px"
  sidebar: "236px"
  frame: "1060px"
components:
  button-primary:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
    typography: "{typography.body}"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.deep}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-secondary-hover:
    backgroundColor: "{colors.soft}"
  button-ghost:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.deep}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-ghost-hover:
    backgroundColor: "{colors.line}"
  button-danger:
    backgroundColor: "{colors.critical}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-commit:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-commit-hover:
    backgroundColor: "{colors.primary-deep}"
  badge-neutral:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.steel}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
    typography: "{typography.label}"
  card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  nav-item-active:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  nav-item-rest:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
---

# Design System: 담임수첩

## Overview

**Creative North Star: "The Staff Room Notebook"**

교무실 책상에 늘 펼쳐져 있는 수첩. 매일 열리고, 급할 때 한 손으로 넘겨지고, 학기 말에는 한 학기치 근거를 통째로 꺼내 쓰는 물건이다. 수첩은 스스로를 주장하지 않는다. 주인공은 교사가 적어 넣은 내용이고, 인터페이스는 그 내용을 잃어버리지 않게 붙잡아 두는 역할만 한다.

그래서 이 시스템은 표현을 절제하고 밀도에 투자한다. 흰 캔버스 위에 1px 헤어라인으로 구획을 나누고, 상태는 색이 아니라 작고 굵은 라벨로 말한다. 모든 상호작용 요소는 알약형(pill)이라 손끝이 닿는 곳은 둥글고, 정보가 담긴 면은 각지고 촘촘하다. 이 대비가 시스템의 촉감이다. 화려함이 아니라 신뢰가 목표이며, 신뢰는 학기 말 30명분을 몰아서 처리할 때 화면이 무너지지 않는 것으로 증명된다.

거부하는 방향은 명확하다. 교육행정 시스템 특유의 빽빽한 표와 회색 그라데이션 버튼 — 이 제품이 등지고 나온 지점이다. 어린이용 알록달록한 원색과 캐릭터 — 사용자는 교사이지 학생이 아니다. AI 제품의 관례적 연보라·글로우·반짝이는 배지 — "근거에 묶인 생성"이라는 제품의 주장과 정면으로 충돌한다. 다크모드와 터미널 미학 — 교실·교무실 조명과 인쇄 사용을 전제로 라이트 전용을 유지한다.

**Key Characteristics:**
- 흰 캔버스 + 1px 헤어라인. 면은 평면이고, 그림자는 실제로 떠 있는 것에만.
- 알약형 상호작용 요소와 각진 정보 면의 대비.
- 먹색이 일상 주액션, 코발트는 되돌리기 어려운 확정에만.
- 작고 굵은 라벨(11px/700)이 상태를 전달한다. 큰 색면이 아니라.
- 라이트 스킴 전용. 인쇄를 1급 출력으로 취급한다.

## Colors

거의 무채색인 회청 계열 위에, 역할이 엄격하게 정해진 소수의 유채색만 얹는다.

### Primary
- **먹색 (Deep Ink)** (`#0a1317`): 일상 주액션의 색. 기본 버튼, 활성 사이드바 항목, 앱 로고 타일, 빠른 기록 FAB. 파랑이 아니라 먹색이 기본이라는 점이 이 시스템의 첫인상을 결정한다.
- **잉크 (Ink)** (`#1c1e21`): 본문 텍스트, 그리고 먹색 버튼의 hover 상태.

### Secondary
- **코발트 (Cobalt)** (`#0064e0`): 되돌리기 어려운 확정·제출 액션과 모바일 하단 탭의 활성 상태에만. 아껴 쓰는 것이 이 색의 존재 이유다.
- **짙은 코발트 (Cobalt Deep)** (`#0457cb`): 코발트 액션의 hover, 그리고 파란 배지의 글자색.

### Tertiary
- **자주 (Plum)** (`#a121ce`): 분류·주제 구분용 배지에만 등장하는 보조 색. 액션에는 쓰지 않는다.

### Neutral
- **캔버스 (Canvas)** (`#ffffff`): 페이지와 카드의 바탕.
- **연회청 (Soft Mist)** (`#f1f4f7`): 눌린 면, ghost 버튼, 중립 배지, 아바타 바탕.
- **연하늘 (Soft Blue)** (`#eef4ff`): 파란 계열 강조가 필요한 영역 바탕.
- **강청 (Steel)** (`#5d6c7b`): 보조 텍스트, 캡션, 비활성 네비 라벨.
- **돌회색 (Stone)** (`#8595a4`): 가장 약한 텍스트. 섹션 구분 라벨.
- **실선 (Hairline)** (`#dee3e9`): 모든 경계. 이 시스템에서 구조를 만드는 유일한 선.

### 상태색
- **경고 (Critical)** (`#e41e3f`) · **완료 (Success)** (`#31a24c`) · **주의 (Attention)** (`#9a6700`): 흰 배경 위 텍스트와 채운 버튼에 쓰는 원색.
- **옅은 바탕 (Tint)**: 배지와 강조 행의 배경. `tint-critical` / `tint-success` / `tint-attention` / `tint-purple` / `tint-blue` / `tint-promo`. 큰 색면을 채우지 않는다.
- **바탕 위 전경 (On-Tint)**: `on-critical` / `on-success` / `on-attention`. 원색보다 명도만 낮춘 값이며, 같은 계열의 옅은 바탕 위에서만 쓴다.
- **중요도 보통 (Importance Mid)** (`#c78008`): 중요도 표식 전용. Tailwind `amber-500`은 흰 배경 대비 2.15:1로 미달해 대체된 값이다.
- **스위치 꺼짐 (Track Off)** (`#7e91a9`): 토글의 꺼짐 트랙. `line`으로는 상태가 보이지 않는다.

### Named Rules

**The On-Tint Rule.** 옅은 바탕 위 전경에는 원색이 아니라 `on-*` 토큰을 쓴다. 원색은 흰 배경에서는 4.5:1을 넘지만 같은 계열의 옅은 바탕 위에서는 미달한다(예: `success` on `tint-success` = 3.13:1). 배경용과 전경용은 분리된 토큰이며, 새 상태색을 추가할 때도 두 개를 함께 만든다.

**The Ink-First Rule.** 기본 액션은 먹색(`#0a1317`)이다. 코발트를 기본 버튼색으로 승격하지 않는다. 새 화면을 만들 때 "주요 버튼이니까 파랑"이라는 반사를 억제할 것.

**The One Commit Rule.** 코발트(`#0064e0`)는 되돌리기 어려운 확정에만 쓴다. 한 화면에 코발트 CTA는 최대 하나다. 두 개가 필요하다고 느껴지면 둘 중 하나는 확정이 아니다.

**The Quiet Status Rule.** 상태는 옅은 바탕 + 진한 글자의 작은 배지로 말한다. 채도 높은 색면으로 행이나 카드 전체를 칠하지 않는다.

## Typography

**Display Font:** Montserrat (latin subset, `next/font/google`, `--font-montserrat`, `display: swap`)
**Body Font:** Pretendard Variable (자체 호스팅 동적 서브셋, 가변 굵기 45–920, `display: swap`)
**Label Font:** 동일 스택, 크기와 굵기로만 구분

**Character:** Montserrat는 라틴 글리프만 담당하고 한글은 Pretendard가 그린다. 숫자와 영문은 기하학적이고 넓게, 한글은 중립적이고 조밀하게 — 학번·날짜·바이트 수 같은 수치가 한글 본문 사이에서 또렷하게 서는 이유가 이 조합이다.

Pretendard는 `public/fonts/pretendard-1.3.9/`에 92개 유니코드 범위 청크로 자체 호스팅된다(`src/app/pretendard.css`). 브라우저는 화면에 실제 등장한 글리프가 속한 청크만 내려받는다 — `/today` 기준 6개 154KB이며, 한글 전체를 담은 단일 파일 2.0MB를 매번 받는 것과 대비된다. CDN이 아니라 자체 호스팅인 이유는 제품 원칙 4번이다.

### Hierarchy
- **Display** (500, 2.25rem / 36px, line-height 1.28, letter-spacing -0.025em): 페이지 제목. 굵기가 700이 아니라 500이라는 점이 이 시스템의 절제를 압축한다. 860px 이하에서 2rem으로 줄어든다.
- **Title** (700, 1.125rem / 18px, tracking-tight): 모달 제목, 카드 헤더.
- **Body** (400, 0.875rem / 14px, line-height 1.5): 본문과 대부분의 UI 텍스트 기본값.
- **Label** (700, 0.6875rem / 11px): 배지, 상태 칩, 사이드바 카운트. 이 시스템에서 가장 많이 반복되는 타입 역할.
- **Eyebrow** (720, 0.75rem / 12px, letter-spacing 0.02em, 강청): 페이지 제목 위 분류 라벨. 720이라는 비관례적 굵기는 가변 폰트를 전제한 의도적 값이다.
- **Micro** (700, 0.625rem / 10px, tracking-wider, 돌회색): 섹션 구분선 라벨, 모바일 탭 라벨.

### Named Rules

**The Latin-Subset Rule.** Montserrat는 라틴 서브셋만 로드되므로 한글은 항상 Pretendard로 렌더된다. 한글 화면에서 Montserrat의 자간·굵기를 기준으로 타이포를 조정하지 말 것 — 실제로 보이는 것은 Pretendard다. Pretendard가 자체 호스팅되기 전에는 이 규칙이 "Pretendard가 설치된 기기에서만" 참이었다. 폰트 자산을 제거하거나 `pretendard.css` 임포트를 빼면 규칙이 다시 거짓이 되며, 화면은 그럴듯해 보이므로 육안으로는 드러나지 않는다 — `tests/e2e/typography.spec.ts`가 이를 지킨다.

**The Restrained Title Rule.** 페이지 제목은 500 굵기다. 위계를 세우려고 700으로 올리지 않는다. 위계는 크기와 색으로 만든다.

## Layout

1060px 고정 프레임을 가운데 정렬하고, 좌측에 236px 사이드바를 붙인다. 페이지 패딩은 세로 40px / 가로 44px이며 하단은 120px로 크게 열어 모바일 하단 탭과 FAB에 자리를 준다.

밀도는 학기 말 대량 처리를 기준으로 잡혀 있다. 학생 목록은 행 단위로 조밀하게 쌓이고, 세특 편집기는 좌우 2열로 증거와 작성 영역을 동시에 보여준다.

반응형은 **860px 한 지점**에서 전환된다. Tailwind의 `md`를 860px로 재정의해(`--breakpoint-md`) 전역 CSS와 앱 셸이 같은 값을 쓴다. 이 지점에서 사이드바가 숨고 페이지 패딩이 24px / 18px로 줄며, 제목이 2rem으로 내려가고, 2열 편집기가 세로로 쌓인다. 모바일에서는 상단 스티키 헤더(56px, 반투명 흰 배경 + backdrop-blur)와 5칸 하단 탭이 나타난다.

사이드바 폭은 `--spacing-sidebar`(236px) 단일 출처이며 `w-sidebar` / `md:pl-sidebar` 유틸리티로만 쓴다. 하드코딩하지 않는다.

인쇄는 1급 출력이다. `.no-print`가 붙은 요소(헤더, 하단 탭, FAB)는 인쇄에서 제거된다.

### Named Rules

**The One Breakpoint Rule.** 레이아웃 전환 지점은 860px 하나다. `md:` 외의 다른 지점에서 앱 크롬을 전환하지 않으며, 새 값이 필요하면 `--breakpoint-md`를 옮기지 말고 그 필요가 진짜인지 먼저 의심한다. 전역 CSS의 `@media (max-width: 860px)`와 항상 같은 값이어야 한다.

### 화면별 밀도 규칙

**대시보드.** 오늘 처리해야 하는 것(마감·지연)이 전폭으로 맨 위에 오고 나머지가 그 아래 2열로 놓인다. 균등 격자는 긴급도가 다른 항목을 시각적으로 동등하게 만들어 "무엇부터"라는 질문을 사용자에게 되돌려준다. 비어 있을 때도 카드는 남긴다 — 처리할 것이 없다는 사실 자체가 신호다.

**필터.** 목록 화면의 필터는 기본으로 접는다. 화면을 열 때 "거르는 일"이 "하는 일"보다 먼저 눈에 들어오면 안 된다. 접힌 상태에서도 적용된 필터·표시 건수·초기화 경로는 항상 보여, 목록이 왜 짧은지 모르는 상황을 만들지 않는다.

**진척.** 반복 작업 화면은 현재 위치와 남은 양을 그 화면 안에서 알려준다. 목록으로 나가야만 진행률을 확인할 수 있으면 학기 말 30명×과목 처리에서 방향 감각을 잃는다.

### Named Rules

**The 1060 Rule.** 본문 프레임은 1060px를 넘지 않는다. 넓은 표나 편집기가 필요하면 프레임을 넓히는 대신 내부에서 가로 스크롤을 만든다.

## Elevation & Depth

**평면이 기본이다.** 정보를 담은 모든 면 — 카드, 목록 행, 편집기 패널 — 은 그림자가 없고 1px 실선(`#dee3e9`)으로만 구분된다. 깊이는 색면 레이어링(캔버스 → 연회청)과 경계선으로 만든다.

그림자는 물리적으로 떠 있는 레이어에만 허용된다. 이것이 유일한 예외이며, 그림자의 존재 자체가 "이건 페이지 위에 얹힌 것"이라는 신호로 기능한다.

### Shadow Vocabulary
- **부유 (Floating)** (`box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`): 빠른 기록 FAB.
- **시트 (Sheet)** (`box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25)`): 모달. 배경에는 `#0a1317` 30% 오버레이와 2px backdrop-blur가 함께 깔린다.

### Named Rules

**The Flat Surface Rule.** 카드나 목록 행에 그림자를 넣지 않는다. 계층이 부족해 보이면 그림자가 아니라 여백·경계선·배경 톤으로 해결한다.

## Shapes

두 가지 형태 언어가 공존한다.

**상호작용하는 것은 알약이다.** 버튼(모든 변형·모든 크기), 배지, 상태 칩, 사이드바 항목, 아바타, 닫기 버튼, FAB — 전부 완전 원형 radius다. 손이 닿는 곳은 예외 없이 둥글다.

**정보를 담는 것은 각진 사각형이다.** 카드 16px, 모달 24px, 로고 타일 12px. 면이 클수록 radius가 커지되 결코 알약이 되지 않는다.

테두리는 항상 1px 실선 한 종류다. 굵기나 색을 바꿔 강조하지 않으며, 강조가 필요하면 배경 톤을 바꾼다.

포커스는 코발트 32% 혼합색 3px 외곽선 + 2px 오프셋으로 전역 통일되어 있다. 텍스트 선택색은 `#dbeafe`, 스크롤바는 `#cbd5df` 얇은 형태다.

### Named Rules

**The Pill-or-Panel Rule.** 새 요소를 만들 때 물으라: 누르는가, 담는가. 누르면 알약, 담으면 12–24px 사각형. 중간은 없다.

## Components

### Buttons
- **Shape:** 완전 알약형 (`border-radius: 9999px`), 굵기 700, 아이콘과 라벨 사이 8px
- **Sizes:** sm 8px/14px + 12px 텍스트 · md 10px/20px + 14px · lg 14px/24px + 14px
- **Primary:** 먹색 바탕 흰 글자 → hover 시 잉크(`#1c1e21`)
- **Secondary:** 흰 바탕 + 실선 테두리 + 먹색 글자 → hover 시 연회청
- **Ghost:** 연회청 바탕 먹색 글자 → hover 시 실선색 바탕
- **Danger:** 경고색 바탕 흰 글자 → hover 시 `brightness(0.9)`
- **Commit(코발트):** 확정·제출 전용. 코발트 → hover 짙은 코발트
- **Disabled:** `opacity: 0.45` + `cursor: not-allowed`. 색을 따로 바꾸지 않는다.

### Chips / Badges
- **Style:** 알약형, 10px/4px 패딩, 11px/700, 줄바꿈 금지, `max-width: 100%` + 말줄임
- **Tones:** 중립(연회청/강청) · 경고 · 완료 · 주의 · 자주 · 파랑 · 프로모
- **원칙:** `tint-*` 바탕 + `on-*` 글자(The On-Tint Rule). 채도 높은 단색 바탕은 쓰지 않는다.

### 중요도 표식
색만 다른 점으로는 중요도를 표현하지 않는다(WCAG 1.4.1). 색과 **형태**를 함께 달리한다 — 높음은 채운 원(10px), 보통은 테두리 원(10px), 낮음은 작은 빈 원(6px). 스크린리더용 텍스트를 함께 붙인다.

### Cards / Containers
- **Corner:** 16px
- **Background:** 흰색
- **Border:** 1px 실선
- **Shadow:** 없음 (Elevation & Depth 참조)

### Navigation
- **사이드바(236px):** 알약형 항목, 10px/16px 패딩, 14px/600. 활성 시 먹색 바탕 + 흰 글자. 비활성 hover는 연회청. 항목 우측에 카운트 배지가 붙으며 활성 상태에서는 `rgba(255,255,255,0.15)` 바탕으로 반전된다.
- **모바일 하단 탭:** 5칸 그리드, 아이콘 + 10px/700 라벨. 활성 시 코발트 글자(바탕 없음).
- **모바일 헤더:** 56px, `rgba(255,255,255,0.92)` + backdrop-blur, 하단 실선.

### Modal
- 24px radius, 흰 바탕, 1px 실선, 24–28px 패딩, 최대 높이 92vh
- 오버레이: 먹색 30% + 2px blur
- 닫기: 36px 원형, 강청 아이콘, hover 시 연회청 바탕

### 빠른 기록 FAB
이 제품의 시그니처 요소. 56px 원형, 먹색 바탕, 부유 그림자, hover 시 2px 상승. 데스크톱은 우하단 36px, 모바일은 하단 탭 위 80px에 고정된다. 기록 진입 장벽을 낮추는 것이 제품 원칙 1번이므로 모든 화면에서 항상 접근 가능해야 한다.

## Do's and Don'ts

### Do:
- **Do** 기본 액션에 먹색(`#0a1317`)을 쓰고, 코발트는 한 화면에 확정 액션 하나로 제한한다.
- **Do** 누르는 요소는 알약형, 담는 요소는 12–24px 사각형으로 만든다.
- **Do** 상태를 11px/700 배지로 표현한다 — 옅은 바탕 + 진한 글자.
- **Do** 경계는 1px 실선(`#dee3e9`) 한 종류로 통일한다.
- **Do** 한글 타이포를 조정할 때 실제 렌더 폰트인 Pretendard 기준으로 본다.
- **Do** 새 화면을 30명 × 과목의 학기 말 밀도로 먼저 검증한다.
- **Do** 인쇄에서 사라져야 할 떠 있는 요소에 `.no-print`를 붙인다.

### Don't:
- **Don't** 카드나 목록 행에 그림자를 넣지 않는다. 그림자는 모달과 FAB의 것이다.
- **Don't** 페이지 제목 굵기를 700으로 올리지 않는다 (500이 확정값).
- **Don't** 코발트를 일반 버튼색으로 승격하지 않는다.
- **Don't** 채도 높은 색면으로 행·카드 전체를 칠하지 않는다.
- **Don't** 다크모드 변형을 추가하지 않는다. 라이트 전용이 확정 상태다.
- **Don't** 보라·청록 그라데이션, 글로우 테두리, 반짝이는 AI 배지를 쓰지 않는다.
- **Don't** 회색 그라데이션 버튼이나 빽빽한 관공서식 표로 회귀하지 않는다.
- **Don't** 도메인 라벨(생활 / 과제·평가 / 상담 / 학부모 / 진로, 할 일 / 진행 중 / 학생 대기 / 보호자 대기 / 완료)을 시각적 이유로 바꾸지 않는다.
- **Don't** 1060px 프레임을 넓혀서 넓은 콘텐츠를 해결하지 않는다.
- **Don't** 옅은 바탕 위에 원색 상태색을 직접 올리지 않는다 — `on-*` 토큰을 쓴다.
- **Don't** 색만으로 상태·중요도·등급을 구분하지 않는다. 형태나 텍스트를 함께 준다.
- **Don't** Tailwind 기본 팔레트(`bg-red-50`, `bg-amber-500` 등)를 직접 참조하지 않는다. 필요하면 `@theme`에 토큰으로 추가한다.

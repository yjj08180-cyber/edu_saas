# 학생 상세 카드 상단 정렬 QA

- Source visual truth: `/var/folders/cd/sd0h4vpd4cl9shwdx6bqj8tc0000gn/T/orca-paste-1786620271719-b1d11c7e-3943-4b3e-8693-241fcb30ea56.png`
- Implementation screenshot: `tmp/design-qa-student-detail-aligned.png`
- Side-by-side comparison: `tmp/design-qa-student-detail-comparison.png`
- Source pixels: 2986 × 1366
- Implementation viewport / pixels: 1440 × 900 CSS px, device scale factor 1, 1440 × 900 px
- Density normalization: source and implementation were each contained in a 1440 × 900 panel for the combined comparison. The source uses production data and a wider viewport, so only the requested lower-card alignment and unchanged visual tokens were judged precisely.
- State: desktop student detail, empty record list, no incomplete task. The demo student identity differs from the supplied production screenshot.

## Full-view comparison evidence

The supplied screen places the record card below the first right-hand card and stacks the enrollment card lower again. In the revised screen, the filter remains on its own shared row and the record, incomplete-task, and enrollment cards form one three-column row. The surrounding header, navigation, card treatment, and page rhythm remain unchanged.

## Focused-region comparison evidence

Browser geometry after the fix:

- Record card: `y = 290.5px`
- Incomplete-task card: `y = 290.5px`
- Enrollment card: `y = 290.5px`

All three top borders therefore align exactly. A focused crop was unnecessary because the full-page screenshot and measured card bounds make the requested relationship unambiguous.

## Required fidelity surfaces

- Fonts and typography: unchanged; Montserrat/Pretendard hierarchy, weights, and wrapping remain intact.
- Spacing and layout rhythm: fixed; the three target cards now share one top baseline with the existing 20px grid gaps.
- Colors and visual tokens: unchanged; existing `surface-card`, line, soft, steel, ink, and deep tokens are preserved.
- Image quality and asset fidelity: no image assets are present in or affected by the target region.
- Copy and content: unchanged apart from the demo data used for local verification.
- Responsiveness and accessibility: the three-column arrangement applies at the existing desktop threshold; narrow layouts continue to stack. The cards now expose named regions without changing their visible content.

## Comparison history

1. Initial finding — P2: the three lower cards started at three different vertical positions, weakening the relationship between parallel student-summary panels.
2. Fix: moved the record filter into a shared row and placed the three cards in one top-aligned grid.
3. Post-fix evidence: all target card bounds report the same `y` coordinate, and the dedicated Chromium regression test passes.

## Findings

No actionable P0, P1, or P2 visual differences remain for the requested card alignment.

## Implementation checklist

- [x] Align all three lower cards on one desktop baseline.
- [x] Preserve the filter and existing interactions.
- [x] Preserve stacked behavior on narrow screens.
- [x] Add a geometry regression test.
- [x] Verify typecheck, lint, unit tests, production build, and targeted browser test.

## Follow-up polish

No P3 follow-up is required for this scoped change.

final result: passed

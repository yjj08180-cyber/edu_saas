# Design QA — 세특 초안

## Comparison Target

- Source visual truth: `teacher_note_prototype_UI/teacher_note_prototype_UI.html`
- Source list capture: `.artifacts/setuk-reference-final.jpg`
- Implementation list capture: `.artifacts/setuk-implementation-final.jpg`
- Full-view comparison: `.artifacts/setuk-comparison-final.jpg`
- Source editor capture: `.artifacts/setuk-editor-reference-final.jpg`
- Implementation editor capture: `.artifacts/setuk-editor-implementation-final.jpg`
- Focused editor comparison: `.artifacts/setuk-editor-comparison-final.jpg`
- Route: `/student-records`
- Viewport: 1512 × 705 CSS px, device pixel ratio 2
- Captured pixels: source and implementation both 1512 × 705; the browser screenshot API normalized both captures to the same CSS-pixel grid. Comparison boards resize each side equally to 756 × 353 without changing relative density.
- States: initial student list and 박서연(3-2-11) · 진로와 직업 editor.

## Findings

- No actionable P0, P1, or P2 visual differences remain.
- Fonts and typography: Montserrat with the Korean system/Pretendard fallback, 36px medium page title, 11–14px utility text, weights, and line-height hierarchy match the source. The global form-control font shorthand was removed so component-level text utilities apply correctly.
- Spacing and layout rhythm: the 236px sidebar, 1060px page frame, 40px/44px page padding, row density, two-column editor, 16px card radii, dividers, and pill geometry align with the source comparisons.
- Colors and visual tokens: canvas, soft surface, hairline, deep ink, cobalt, purple, success, warning, and critical states map to the supplied design-system tokens. The preview badge and blue confirmation CTA now match their source roles.
- Image quality and asset fidelity: the target contains no raster product imagery. UI icons use the app's existing Lucide icon family; no placeholder imagery, CSS drawings, handcrafted SVGs, or generated approximations were introduced.
- Copy and content: screen titles, helper copy, subject labels, statuses, evidence records, generated blocks, byte counter, checks, and export guardrails match the planning prototype.
- Accessibility and interaction: semantic buttons, headings, labels, disabled states, pressed tag states, focus-visible styling, and status feedback are present. The editor stacks below the desktop breakpoint and list rows wrap without fixed-width clipping; the source itself defines only a desktop comparison target.

## Interaction Verification

- Opened the student 11 draft from the list.
- Selected the `주도적 ×4` evidence tag and generated a grounded block.
- Verified the generated block text and evidence attribution.
- Saved a draft, confirmed it, returned to the list, and verified the confirmed count changed from 12/30 to 13/30.
- Verified previous/next student controls, subject tabs, block removal affordances, disabled zero-evidence tag, and transferred-student disabled states are rendered.
- Revisited `/today`, `/students`, and `/tasks` after the shared token changes; all primary headings rendered.
- Checked browser console after the final reload: no errors or warnings.

## Comparison History

1. Initial comparison found P2 density and token drift: the page frame was 1120px instead of 1060px, the preview badge used purple instead of promo yellow, status chips inherited 16px/400 text and measured 36px high instead of the source's compact 11px/700 treatment, and the editor confirmation CTA was black instead of cobalt.
2. Fixed the page frame and promo badge, replaced the global `font: inherit` shorthand with `font-family: inherit`, mapped the design-system palette and Montserrat font, added the cobalt buy action, and removed the extra generate-button icon.
3. Post-fix list and editor comparisons show matching hierarchy, frame alignment, control density, colors, and source copy. Remaining icon-shape differences are P3 and expected from using the product's existing icon library.

## Implementation Checklist

- [x] Sidebar navigation and live task counts
- [x] Student/subject draft status list
- [x] Student navigation and subject switching
- [x] Evidence-backed tag selection
- [x] Block generation and removal
- [x] Byte and policy checks
- [x] Draft save and confirmation state
- [x] Browser-rendered visual comparison
- [x] Primary interactions and console verification

## Follow-up Polish

- P3: if a mobile-specific source mock is provided later, run a dedicated 390px visual pass against that reference.

final result: passed

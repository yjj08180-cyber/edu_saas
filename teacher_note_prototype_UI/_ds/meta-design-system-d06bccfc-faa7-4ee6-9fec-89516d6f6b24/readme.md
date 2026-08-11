# Meta Design System

A spec-driven recreation of Meta's hardware-commerce design language — the surfaces behind **Quest** VR headsets and **Ray-Ban Meta** AI glasses. The system reads as a confident hardware merchandiser: a stark white canvas, full-bleed product photography, a tight three-tier type hierarchy, and a signature dual-CTA pattern (black marketing pill → cobalt commerce pill).

> **Source.** This system was authored entirely from a written design specification (`Meta-design-analysis`, alpha). No Meta codebase or Figma file was provided. Token values, component recipes, and copy examples come from that spec, which references four captured surfaces: `meta.com/` (homepage), `/ai-glasses/ray-ban-meta-skyler-gen-2/` (PDP), `/quest/quest-3s/buy-now/` (configurator), and `/ai-glasses/prescription/` (lens upsell). Treat the captured pages as the ground truth if you gain access to them.

---

## ⚠️ Substitutions & open questions (please confirm)

- **Font — Optimistic VF → Montserrat.** Meta's proprietary variable display face *Optimistic VF* is not redistributable. The system substitutes **Montserrat** (a spec-listed fallback and the closest geometric-humanist match on Google Fonts), loaded via CDN in `tokens/fonts.css`. The `ss01/ss02` stylistic-set behaviour and exact metrics differ. **If you can supply the real Optimistic VF webfont files, drop them into `assets/fonts/` and replace the `@import` with `@font-face` rules.**
- **Logo.** No brand asset was provided, so `assets/meta-wordmark.svg` and `assets/meta-mark.svg` are clean cobalt-gradient *approximations* of the Meta möbius mark — recognizable but not the official artwork. **Replace with the official SVG when available.**
- **Icons → Lucide (CDN).** No icon set was provided. The system standardizes on **Lucide** line icons (CDN) as the closest match to Meta's thin-stroke style. See ICONOGRAPHY below.
- **Product photography.** UI kits use neutral placeholder tiles where real Quest / Ray-Ban product photography belongs. Supply imagery to make the kits production-faithful.

---

## Content fundamentals

**Voice — confident product merchandiser.** Copy is short, declarative, and benefit-led. It sells the hardware without hype.

- **Casing:** Sentence case for headlines and body. ALL-CAPS only for tiny caption-bold labels (`LIMITED TIME`, `IN STOCK`) and button labels are written normally but tracked tight.
- **Person:** Second-person implied / imperative ("Look forward", "Built for prescriptions", "Add to cart"). Rarely first-person.
- **Headline cadence:** Two-beat fragments, often a period mid-line for rhythm — *"Advanced. Inside and out."*, *"Made for prescriptions. Built for comfort."*
- **Editorial subheads** use the light 300 weight as a quiet lead-in above a heavier display line.
- **No emoji.** The hardware brand is deliberately restrained — never uses emoji in product or marketing copy.
- **Numbers earn their place.** Prices, storage tiers, delivery windows ("Free 2-day delivery", "30-day returns") — concrete, never decorative stats.

Example surface copy: *"Get 25% off the #1 selling AI glasses"* · *"Why buy from Meta"* · *"Worry-free warranty"* · *"Buy now, pay later"*.

---

## Visual foundations

- **Canvas:** Stark white (`--color-canvas` #ffffff) everywhere. The product photography supplies all the colour; chrome stays out of the way.
- **Colour discipline:** Monochrome outside product imagery. **Cobalt `#0064E0` is reserved for buy-now CTAs only** — its weight is meaningful precisely because it never appears on marketing pages. Marketing primaries are **black pills**. The only other sanctioned accent is Oculus purple for Quest category emphasis.
- **Type:** Optimistic VF (→ Montserrat) across the whole system, 64px hero down to 12px caption. Headings carry `ss01, ss02` together (never one alone). Body roles use negative tracking (−0.14 to −0.16px). The 300-weight `heading-md` is the brand's signature "editorial rest" between 500 displays and 400 body.
- **Shape — the pill is the signature.** Every button, tab, badge and chip is `--radius-full` (100px). Photographic showcase cards round at `--radius-xxxl` (32px) or `--radius-feature` (40px); icon/feature tiles at `--radius-xl` (16px); inputs at `--radius-lg` (8px). Squared buttons read as "third-party widget" and are filtered out.
- **Backgrounds:** Full-bleed product photography on rounded cards is the dominant background motif — *the image is the surface treatment*, with no border or shadow on `photo` cards. Dark `promo-strip` cards (ink-deep) appear sparingly for VR/Quest moments.
- **Elevation:** Predominantly flat. Default cards use a hairline border, no shadow. Elevation is a **commerce signal**, not a marketing flourish — only the sticky PDP checkout summary (and mobile checkout bar) carries `--shadow-sticky-panel`. The pill-tab active state gets a 1px hard shadow.
- **Borders:** 1px hairline (`#ced0d4`) on inputs; quieter hairline-soft (`#dee3e9`) on cards and dividers. Outlined buttons use a 2px ink border (secondary) or 12%-ink border (ghost).
- **Transparency & blur:** Used only as legibility overlays on dark hero photography (`rgba(255,255,255,.1)` → `rgba(10,19,23,.12)`). No glassmorphism.
- **Imagery vibe:** Clean, bright, studio-lit product shots on white or soft pastel sweeps — warm and optimistic, never moody or grainy. Decorative pastel tints (soft pink, ice blue, mint) appear behind accessory cutouts but are treated as photographic content, not system tokens.
- **Motion:** Restrained. Recommend 150–250ms ease-out for surface transitions, 300ms ease-in-out for accordion expand/collapse. No bounces or decorative loops.
- **Interaction states (no-hover policy):** The captured surfaces document default + pressed/active only. Pressed primaries darken (black→charcoal, cobalt→deep-cobalt). Selected form controls switch to a 2px deep-cobalt (`#0143b5`) border. Inputs focus to a 2px Facebook-blue border.

---

## Iconography

- **Set:** **Lucide** (CDN: `https://unpkg.com/lucide@latest`) — thin, rounded-cap line icons that approximate Meta's in-product icon style. Substituted because no Meta icon set was provided; **flag for replacement** if the brand's own glyphs become available.
- **Usage:** 20px icons inside circular `IconButton`s (carousel arrows, search, cart, account, share); ~28–32px line icons atop `icon-feature` reassurance tiles. Stroke colour follows the text token (`--color-ink` / `--color-ink-deep`).
- **Load it:** add `<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>` and call `lucide.createIcons()` after render. Place icons with `<i data-lucide="search"></i>` or pass `icon="search"` to `IconButton`.
- **No emoji, no unicode-as-icon.** Brand glyphs only. The logo is the cobalt-gradient möbius mark (`assets/meta-mark.svg`).

---

## Index / manifest

**Root**
- `styles.css` — global entry point (consumers link this). `@import`s the four token files.
- `readme.md` — this guide.
- `SKILL.md` — Agent-Skills-compatible front matter for downloadable use.

**`tokens/`** — `fonts.css` (Montserrat @import) · `colors.css` (brand, surface, text, semantic + aliases) · `typography.css` (scale + `.ds-*` role classes) · `layout.css` (spacing, radius, elevation, container widths).

**`assets/`** — `meta-wordmark.svg`, `meta-mark.svg` (approximations).

**`guidelines/`** — foundation specimen cards (Design System tab): colours (brand, surface, text, semantic), type (display, headings, body, captions), spacing, radius, elevation, logo.

**`components/`** — reusable primitives (namespace `window.MetaDesignSystem_d06bcc`):
- `buttons/` — **Button** (primary · buy · secondary · ghost), **PillTab**, **IconButton**
- `feedback/` — **Badge** (promo · attention · success · critical)
- `surfaces/` — **Card** (feature · photo · promo-strip · icon-feature · checkout · why-buy · warranty)
- `forms/` — **Input**, **RadioOption**, **ColorSwatch**
- `navigation/` — **PromoBanner**, **Breadcrumb**

**`ui_kits/`**
- `marketing/` — homepage / category marketing surface
- `commerce/` — PDP + buy-now configurator

---

## Do's & Don'ts

**Do** — reserve cobalt for buy-now CTAs · use black pills for marketing primaries · apply `--radius-full` to every button/tab/badge · switch `ss01+ss02` on together for headings · use the 300-weight `heading-md` for editorial subheads · keep marketing cards flat.

**Don't** — use cobalt on marketing buttons · introduce accent colours beyond cobalt + Oculus purple · square off any pill · run photographic cards without ≥32px rounding · drop `body-md` line-height below 1.50 · put heavy shadows on marketing cards.

---
name: Raft Design (new brand)
description: Design system for the Raft relaunch. Editorial, typographic, light and colorful. Large Instrument Sans display type, with Instrument Serif reserved for quotes and numbers, full-bleed color sections that change as you scroll.
colors:
  ink: "#171916"
  paper: "#FFFFFF"
  mist: "#F4F4F4"
  lime: "#D7E97B"
  lilac: "#A999EB"
  night: "#111210"
  night-ink: "#F4F3ED"
  legalon: "#190025"
  press-sand: "#E8E5DC"
  reel: "#14271F"
  reel-ink: "#EDF0D5"
typography:
  fontStacks:
    sans: "'Instrument Sans', system-ui, sans-serif"
    serif: "'Instrument Serif', Georgia, serif"
    ja: "'Noto Sans JP', 'Instrument Sans', sans-serif"
  weights: { regular: 400, medium: 500, semibold: 600, bold: 700 }
  scale:
    giant-footer: { size: "clamp(140px, 32vw, 480px)", lineHeight: 0.8, tracking: -0.04em, font: sans }
    giant-reel: { size: "clamp(140px, 25vw, 390px)", lineHeight: 0.8, tracking: -0.04em, font: sans }
    giant-about: { size: "clamp(100px, 19vw, 280px)", lineHeight: 0.8, tracking: -0.04em, font: sans }
    display: { size: "clamp(49px, 6.5vw, 109px)", lineHeight: 1.02, tracking: -0.065em }
    h2-xl: { size: "clamp(46px, 6.7vw, 94px)", lineHeight: 0.98, tracking: -0.05em }
    h2-cta: { size: "clamp(48px, 8vw, 118px)", lineHeight: 0.98, tracking: -0.055em }
    h2-lg: { size: "clamp(40px, 5.7vw, 80px)", lineHeight: 1.04, tracking: -0.05em }
    h2-md: { size: "clamp(36px, 4.8vw, 68px)", lineHeight: 1.06, tracking: -0.045em }
    statement: { size: "clamp(25px, 3vw, 40px)", lineHeight: 1.2, tracking: -0.0385em }
    quote: { size: "clamp(30px, 2.65vw, 48px)" }
    lead: { size: 24px, lineHeight: 1.375, tracking: -0.025em }
    body-lg: { size: 20px, lineHeight: 1.6 }
    body: { size: 16px, lineHeight: 1.625 }
    small: { size: 14px, lineHeight: 1.45 }
    label: { size: 12px, lineHeight: 1.33 }
    eyebrow: { size: 16px, lineHeight: 1, tracking: 0.075em, transform: uppercase }
spacing: { 1: 4px, 2: 8px, 3: 12px, 4: 16px, 6: 24px, 8: 32px, 12: 48px, 16: 64px, 24: 96px, 40: 160px }
layout:
  gutter: 32px (24px below 50rem)
  column-gap: 32px
  min-tap: 44px
  split: "two columns from 50rem, 574fr / 1148fr"
rounded: { media: 12px, pill: 999px }
motion:
  theme-fade: 1000ms
  ui: 300ms
  link-wipe: "350ms cubic-bezier(.65, 0, .35, 1)"
  page-fade-in: "1300ms cubic-bezier(.45, 0, .25, 1)"
source: css/tokens.css, css/components.css
---

# Raft Design: new brand

Use this file when designing or generating UI for the relaunched Raft brand. The source of truth is `css/tokens.css` and `css/components.css`. If this file and the CSS disagree, the CSS wins.

The old green, dark brand (Inter, Fraunces, `#3DE83D`) is documented in `DESIGN-legacy.md`. **Do not mix the two.** No neon green, no Inter, no Fraunces on new-brand pages.

## Brand feel

Editorial and confident, like a magazine for a design studio. Type does most of the work: huge, tightly tracked sans headlines, with oversized sans words used as graphic moments and serif kept for quotes and numbers. Color arrives as whole-page sections, not small accents. Layouts are generous and ruled with thin lines. Nothing is decorative for its own sake.

Voice: plain, direct, short sentences. Say what Raft does for brands (brand launches, websites, apps), not how clever it is.

## Color

| Token | Hex | Use |
|---|---|---|
| ink | `#171916` | Default text on light. Never pure black. |
| paper | `#FFFFFF` | Default page. |
| mist | `#F4F4F4` | Quiet alternate section (work). |
| lime | `#D7E97B` | Signature section color (about). |
| lilac | `#A999EB` | Second signature section color (offer). |
| night | `#111210` | Dark sections (press, footer). |
| night-ink | `#F4F3ED` | Text on night. Warm off-white, not `#FFF`. |
| reel / reel-ink | `#14271F` / `#EDF0D5` | Showreel surface. |
| legalon | `#190025` | Project-specific media surface. |
| press-sand | `#E8E5DC` | Press tile surface. |

Rules:
- **The page color is the section color.** Each `<section>` declares `data-bg` and `data-fg`. A scroll script crossfades `body` background and text over 1000ms, and the sticky header follows. Always pair a `data-bg` with a `data-fg` that has at least 4.5:1 contrast: ink on paper, mist, lime and lilac; night-ink on night.
- Current section order: paper → lime → mist → lilac → night → night. Keep the rhythm light, color, light, color, dark.
- Lime and lilac are backgrounds, not text or button colors. Do not use them as small accents on white.
- Only two derived values exist. Use them instead of inventing grays:
  - `--rule`: current text color at 30% (hairlines)
  - `--muted`: current text color at 55% (secondary text)
- No gradients, no shadows, no glows.

## Typography

- **Instrument Sans** for everything: 400 body, 500 for actions, titles and UI.
- **Instrument Serif** is rare. Use it only for **quotes** (italic, e.g. the testimonial blockquote and pull quotes) and **numbers** (stat figures, gauges, large counts). Regular and italic only, never bold. Tracking `-0.03em`. Do not use it for headlines, labels, body copy or decorative words. The giant "raft" wordmark-sized text is Instrument Sans, not serif.
- Japanese pages add Noto Sans JP, with letter-spacing reset to 0 (negative tracking breaks kana).
- Headlines are weight 400 to 500, not bold. Their punch comes from size and very tight negative tracking (`-0.045em` to `-0.065em`), with line-height near 1.
- Sentence case everywhere. The only uppercase is the eyebrow label.
- Body line length: aim for 60 to 75 characters.

Use the scale in the frontmatter. Do not add intermediate sizes. All large sizes use `clamp()`, so they scale fluidly. Do not set fixed px for headlines.

## Layout

- 32px side gutter (24px on mobile). Content spans full width with a max of the viewport, not a narrow centered column.
- Sections are separated by generous vertical space (96 to 160px) and by `1px solid var(--rule)` lines.
- Section header pattern (`.split`): small label on the left column, big headline or content on the right, 574fr / 1148fr from 50rem, stacked below.
- Spacing steps only: 4, 8, 12, 16, 24, 32, 48, 64, 96, 160.
- Breakpoint: 50rem (800px) is the single desktop/mobile switch. Check 390, 768 and 1440 before shipping.

## Components

**Text action** (`.action`): the primary call to action. It is a text link, not a filled button. Label plus an arrow icon, 30px on desktop (24px mobile), weight 500, tracking `-0.035em`. `.action--sm` is 20px. On hover a 2px underline wipes in left to right, and the diagonal arrow rotates to point right and slides 10px. There are no filled or outlined buttons in this brand.

**Link hover**: all links use the same wipe (2px line, 350ms). Wrapping text uses a background-gradient underline so every line gets it. Article body links keep a faint 35% resting underline.

**Dot label** (`.dot-label`): 6px dot plus 12px label. Use it for section eyebrows and metadata.

**Eyebrow** (`.t-eyebrow`): 16px uppercase, tracking 0.075em. Use sparingly.

**Project card**: image with 12px radius (cover, top-aligned, scales to 1.025 on hover over 700ms), then a title row (24px, weight 500, tracking `-0.0437em`) with an index number at the right, then the project type in 18px muted.

**Accordion** (offerings): rows split by rule lines. Number (12px), title (30px, weight 500), plus icon that rotates 45° when open. Min 44px tap target, 28px vertical padding.

**Pill**: 12px label, 999px radius, 1px border at 40% ink. Used for tags on press tiles.

**Media tile** (press): 1.15:1 aspect, colored surface, giant centered title with tracking `-0.08em`, pill at top right.

**Icons**: 28px, 1.46px stroke, drawn as CSS masks so they inherit `currentColor`. Arrow (diagonal), small arrow (up), plus.

**Language switch**: circular 28px chip, EN | JA, active state fills with current text color.

## Motion

- Page load: content fades in over 1300ms. The header does not.
- Section color crossfade: 1000ms.
- UI transitions: 300ms. Link wipe: 350ms.
- Always honor `prefers-reduced-motion`: remove the fade-in, the arrow shift and the underline transition.

## Imagery

- Real project work, shown large and uncropped as far as possible, 12px radius.
- Showreel and video sit on the reel surface (`#14271F`).
- No stock photography, no illustrations, no icon sets beyond the three above.

## Accessibility

- Min 44px tap targets. Visible focus: `2px solid currentColor`, 3px offset.
- Text contrast 4.5:1 on every section color. `--muted` at 55% is for secondary text only and should be checked on lilac.
- Respect reduced motion. Keep `lang` correct on JA pages.

## Do and don't

Do: use huge type, full-bleed color sections, hairline rules, text-link actions, whitespace.
Don't: use the serif for anything but quotes and numbers, add cards with shadows, filled buttons, gradients, emoji, extra accent colors, bold headlines, centered narrow columns, or any green from the old brand.

## Instructions for AI tools

1. Start from the tokens above. Never invent hex values outside the palette.
2. Build each page as a stack of full-width sections, each with its own `data-bg` and `data-fg`.
3. Set headlines in Instrument Sans at weight 400 to 500 with the tracking from the scale. Use Instrument Serif only for quotes and numbers.
4. Make every CTA a `.action` text link with an arrow.
5. Check the result at 390, 768 and 1440 widths.

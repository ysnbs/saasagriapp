# Troupeau — design system

The interface for one farmer keeping track of their own flock and calves. Read this before changing any UI; build to it.

## Who and where

- **Who**: a farmer or herd manager, often outdoors, on a phone, in bright sun, sometimes with dirty or gloved hands. Also at a PC in the evening to do the books.
- **Verb**: *count and update*. "How many ewes are pregnant?", "This one gave birth to twins", "Sold two calves today", "Vaccinated the whole flock".
- **Feel**: calm, sturdy, legible, like a well-kept stockman's notebook — not a SaaS dashboard. Earthy but not rustic kitsch.

## Domain

Pasture, fleece, ear tags, the stock register (le registre d'élevage), lambing season, straw/hay, olive trees, furrowed soil, the vet's vaccination book.

## Signature: the ear tag

Every animal in the app is shown with an **ear tag** (`.ear-tag`, component `EarTag`): the plastic tag livestock wear, with its punched hole. It carries the category colour (brebis = straw-yellow tag, veau = slate-blue tag) and is how category is shown everywhere: stats, tables, cards, multi-select, birth lists, vaccination lists. Animals are always named by their **description**, never by id.

## Colour tokens (Tailwind v4 `@theme`, in `src/index.css`)

| Token | Hex | Use |
|---|---|---|
| `pasture` | `#EFF1E8` | page background — lichen-tinted off-white, not cream |
| `fleece` | `#FAFBF6` | cards, header, modals (one step above pasture) |
| `trough` | `#E6E9DD` | inputs, inset areas (slightly darker = "type here") |
| `furrow` | `rgba(42,48,30,0.14)` | default border; `furrow-strong` 0.24 for emphasis |
| `soil` | `#20251A` | primary text (13.9:1 on pasture) |
| `bark` | `#454C3A` | secondary text |
| `lichen` | `#666D58` | metadata / muted text (~4.6:1 on pasture) |
| `olive` | `#3B5A27` | the one accent: primary buttons, active nav, focus ring |
| `olive-deep` | `#2E4A1D` | primary hover / pressed |
| `olive-wash` | `#DFE7D3` | selected rows, active nav background |
| `straw` | `#E2B23A` | brebis ear tag (text `soil`) |
| `slate` | `#46637E` | veau ear tag (text white) |
| `rust` | `#A03A26` | destructive actions, errors, "mort" |
| `rust-wash` | `#F4DDD6` | error backgrounds |

État badges (low-saturation wash + darker text, never colour alone — always with the label):
nouveau = neutral trough, acheté = slate wash, enceinte = olive wash, allaitante = straw wash, vendu = bark wash, mort = rust wash.

60/30/10: pasture/fleece surfaces dominate, soil/bark text, olive only on action and "you are here".

## Type

- **IBM Plex Sans Arabic** (self-hosted via `@fontsource`, weights 400/500/600/700) — one family with matched Arabic and Latin glyphs, so FR and AR pages share the same rhythm and weight. Fallback `system-ui`.
- Base **16px** (phone outdoors), ratio ~1.25: `xs 12 · sm 14 · base 16 · lg 20 · xl 25 · 2xl 31 · hero 48`.
- Hierarchy by weight + colour first: value 600/soil, label 500/bark, meta 400/lichen.
- All numbers: `tabular-nums`. Headings: `text-wrap: balance`, slight negative tracking on Latin only (never letter-spacing on Arabic — it breaks joining).
- No all-caps labels.

## Spacing, radius, depth

- 4px base. Component padding 12/16px; section gaps 24/32px. Dense lists breathe less than the stats band.
- Radius: 6px controls, 10px cards, 14px modals. Ear tag has its own shape (rounded top, 4px bottom).
- Depth: **borders + tonal surfaces**. Cards: 1px `furrow` border, no shadow. Only floating layers (modal, toast, mobile menu) get a soft shadow.

## Components

- `Button` — variants `primary` (olive), `secondary` (fleece + border), `ghost`, `danger`. Min height 44px. `:active` scale(0.97).
- `Field` — visible label above, error text below in rust, input bg `trough`, 44px tall.
- `Modal` — native `<dialog>` (focus trap, Escape). Full-height sheet from the bottom on phones, centred on ≥ md.
- `Toast` — bottom-centre stack, `aria-live="polite"`, 4s.
- `AnimalTable` — `<table>` on ≥ md, stacked cards below md. Actions are explicit text buttons (no icon-only actions).
- States: `Loading` (skeleton/spinner + text), `EmptyState` (says what to do next), `ErrorState` (says what failed + "Réessayer").

## RTL rules

- `<html lang dir>` set by the language switcher; `ar` → `rtl`. Choice stored in `localStorage` (`troupeau.lang`).
- Only logical utilities: `ms/me/ps/pe/start/end/text-start/border-s/border-e`. Never `ml/mr/pl/pr/left/right/text-left`.
- Directional glyphs (chevrons/back arrows) flip with `rtl:-scale-x-100`.
- Dates formatted with `Intl` for `fr-FR` / `ar-TN`; numbers and prices always use `fr-FR` grouping ("9 405") so a dot is never read as millimes. Currency label comes from i18n (`DT` / `د.ت`); in prices the number is wrapped in a left-to-right isolate so the minus sign stays in front in Arabic.
- Dates use `Intl.DateTimeFormat` in the current locale; API dates stay `YYYY-MM-DD`.

## Motion

Small and purposeful. Easing `--ease-out: cubic-bezier(0.23,1,0.32,1)`.
- Buttons: transform 140ms on press.
- Modal: opacity + translateY(8px)/scale(0.98) 220ms enter; sheet slides up on phone.
- Toast: opacity + translateY 240ms.
- Birth rows appear with a short fade (they answer the user's change of count).
- `prefers-reduced-motion: reduce` → no transforms, opacity only.
- Hover effects gated behind `@media (hover: hover)`.

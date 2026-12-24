# Design System Mapping

Inputs: `mockups.md`, `interaction-spec.md`, `inception/requirements-analysis/requirements.md` (NFR4, NFR5) and the answers in `refined-mockups-questions.md`. There is no existing design system or component library (rough mockups Q6), so this file defines a small set of tokens and maps each component to native page elements. Adding any outside library or framework needs the owner's yes (project rule).

## Colour Tokens (Q1: classic red and green on warm white)

| Token | Value | Use |
|-------|-------|-----|
| `color-bg` | #FFFBF5 (warm white) | Page background |
| `color-surface` | #FFFFFF | Section cards, dialogs |
| `color-text` | #2B2B2B | Body text |
| `color-text-muted` | #5A5A5A | Hints ("Up to 60 characters") |
| `color-red` | #A4161A (deep red) | Header band, primary buttons, error text and border |
| `color-green` | #1B5E3A (pine green) | Focus outline, success text, info border, links |
| `color-on-red` | #FFFFFF | Text on red buttons and header |
| `color-border` | #8A8A8A | Field borders |
| `color-disabled` | #6B6B6B text on #EDEDED | Disabled buttons |

Every text pair must reach at least 4.5:1 and every border or focus pair 3:1 (NFR4). The values above are chosen to clear those ratios on `color-bg`; the accessibility checklist requires them to be measured with a contrast checker before release. Errors and successes never rely on colour alone: they carry an icon and a word ("Error:", "Saved").

## Type and Spacing

| Token | Value |
|-------|-------|
| `font-family` | The device's system sans-serif font (no web font to download) |
| `font-size-body` | 1 rem (16 px), line height 1.5 |
| `font-size-h1` | 1.75 rem, bold |
| `font-size-h2` | 1.25 rem, bold |
| `space` scale | 4, 8, 16, 24, 32, 48 px |
| `radius` | 6 px |
| `focus-ring` | 3 px solid `color-green`, 2 px offset |
| `touch-target` | at least 44 × 44 px |
| `content-width` | 720 px max |

## Decoration (Q2: light)

- A small star icon in the header, marked decorative so screen readers skip it.
- The header is a `color-red` band; nothing else is decorative.

## Component Mapping

| Component (`interaction-spec.md`) | Native elements | Tokens | CSS class (kebab-case, team practice) |
|-----------------------------------|-----------------|--------|-------------------------------------|
| Page frame | `header`, `main`, skip link | `color-red`, `content-width` | `site-header`, `page-main`, `skip-link` |
| C-01 Autosave field | `label` + `input` / `textarea` | `color-border`, `focus-ring` | `autosave-field` |
| C-02 Copy link field | read-only `input` + `button` | `color-green` | `copy-link` |
| C-03 Question editor | `ol` of `fieldset`, `select` | space scale | `question-editor` |
| C-04 Confirm dialog | `dialog` | `color-surface`, `radius` | `confirm-dialog` |
| C-05 Status message | `div` with `role` | `color-red` / `color-green` | `status-message` |
| C-06 Guest picker | `label` + `select` + `button` | — | `guest-picker` |
| C-07 Draw bar | `section` fixed to the bottom (static on short windows and at 200% zoom) | `color-surface`, shadow | `draw-bar` |
| C-08 Take-part choice | `fieldset` + `legend` + radio `input`s | `focus-ring` | `take-part-choice` |
| Buttons | `button` | primary `color-red`; secondary outlined `color-green` | `button-primary`, `button-secondary` |

Test hooks follow the team's kebab-case `data-testid` convention, for example `data-testid="start-draw-button"`.

## Responsive Breakpoints (NFR5)

| Name | Range | Layout |
|------|-------|--------|
| mobile | 320-767 px | Single column, full-width buttons |
| tablet | 768-1023 px | 720 px column, labels above fields |
| desktop | ≥ 1024 px | 720 px column, labels beside fields on S3/S5 |

## Assumptions & Open Questions

- Hex values are a starting palette; measured contrast in the accessibility checklist decides the final values. Any pair that fails is raised with the owner before the next approval point (project rule).

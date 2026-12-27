# Design system | A + D

Use A’s clear blue controls with D’s navy surfaces and violet AI accents. The visual direction is confirmed. The following values are proposed implementation tokens. The existing review HTML shows individual styles, not a finished hybrid.

## Colour roles

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| canvas | #F3F6FC | #090F24 | Page background |
| surface | #FFFFFF | #141E38 | Panels and dialogs |
| text | #13213A | #F1F5FF | Main copy |
| secondary | #485B76 | #B7C5DF | Metadata |
| divider | #D3DDED | #394966 | Decorative boundaries |
| primary | #2058D8 | #94BBFF | Approval button, selection and focus |
| on-primary | #FFFFFF | #09152D | Filled button text |
| assist | #6435BC | #C6ABFF | AI label and suggestion icon |
| assist-surface | #F3EFFF | #241F46 | Suggestion background |
| urgent | #B42318 | #FFABA5 | Overdue or blocked with text and icon |
| warning | #895000 | #FFD38A | Near deadline and needs review |
| positive | #116543 | #89E7BB | Approved or saved |

Use a subtle navy-to-violet tint only in the AI area. Avoid gradients behind dense text. Blue marks an operator action. Violet indicates advice. Never imply that AI has approved a case.

## Typography and layout

Use Segoe UI, system-ui, sans-serif with local fonts. Use tabular numerals for time and counts.

| Role | Size / line height | Weight |
| --- | --- | --- |
| Page title | 28 / 36 px, 24 / 32 on mobile | 700 |
| Section title | 20 / 28 px | 600 |
| Customer form and body | 16 / 24 px | 400 |
| Queue and buttons | 14 / 20 px | 400 or 600 |
| Supporting label | 12 / 18 px | 600 |

- Use spacing steps of 4, 8, 12, 16, 24 and 32 px. Panel radius 14 px, button radius 8 px. Use a shadow only for floating surfaces.
- Start with a 54% list pane. Allow 40–64% where both panes retain at least 340 px. Stack below 820 px. Use 16 px mobile and 24 px desktop gutters.
- Compact rows show one line with an accessible expansion. Balanced rows use two or three lines. Spacious rows wrap the reply and suggestion.

## Interaction and accessibility targets

Follow device preference until an explicit override. Persist theme, density and divider position locally. Offer “Use device theme” to resume tracking. Use a 2 px focus ring with offset and 44 px minimum touch targets. Target 4.5:1 contrast for normal text and 3:1 for large text and essential controls. Verify both themes, 200% zoom and reduced motion before acceptance. Include visible labels for urgency, selection and disabled reasons.

# Auseklis Studija • design system

## Opening and sequence

A full-width, warm monochrome portrait puts the shoulder study opposite the two-line headline. The portrait moves into the upper part of the frame on phones. A static first frame, manual previous and next controls, and a short cross-light transition keep reading under the visitor’s control. The header becomes opaque on scroll. The eight-ray mark remains a proposed identity.

The homepage follows the working preview with six selected drawings, a matching paper and skin comparison, the sourced artist and style guide, process, consultation and contact details. The gallery is a study collection. No illustration is attributed to the named artist. Deep links remain available at `#home`, `#visualizer`, `#gallery`, `#studio` and `#contact`.

## Palette

| CSS property | Value | Role |
|---|---|---|
| --paper | #F5F1EA | Page and panel background |
| --white | #FAF8F4 | Light type and highlights |
| --cream | #E6DED3 | Secondary paper and selections |
| --ink | #171715 | Primary text and Lab header |
| --dark | #262320 | Lab entrance, rail and address |
| --line | #C6BDAD | Hairlines |
| --accent | #E6D3B8 | Hero italic, focus on dark surfaces and active tools |
| --wine | #54272B | Primary actions and ink controls on paper |
| --bronze | #A18A69 | Canvas focus |

Forms use labelled controls with a baseline, dark buttons and visible inline errors. Ivory primary buttons on photography change to warm sand on hover. Outline controls, icons with accessible names and restrained underlines distinguish secondary actions. Interactive elements retain visible keyboard focus.

## Type and scale

Cormorant Garamond 500 upright and italic handle display text. A visual comparison with Playfair Display favoured the more compact, calligraphic italic for the second line. Manrope variable was selected over Inter for the open shapes of its smaller interface labels. All three faces use local Latin, Latin Extended and Cyrillic WOFF2 subsets. [Glyph evidence](qa/premium/fonts.json) records the decoded character maps. Both licenses ship next to the files.

The lead uses a fluid 9.8vw desktop scale with separate English and Russian sizing. Section headings use a 5.1vw scale and larger treatment at the Lab entrance. Body copy uses generous line spacing. At 940px the navigation collapses. At 730px the homepage switches composition. The Lab has its own 930px breakpoint, bottom toolbar and collapsible inspector. CSS reduced motion overrides transitions and smooth scrolling. No animation runtime is required.

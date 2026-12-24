# Private demo verification · 17 December 2026

**Ready for a private walkthrough. Public release remains pending.** This report supersedes the earlier offline harness notes. All browser tests used loopback addresses. No owner contact, form transport, search submission or deployment took place.

## Execution

Node 22.23.2 and npm 10.9.8 on macOS. Initial `npm install --no-audit --no-fund --fetch-retries=1` added 65 packages in 9 seconds. A later `npm install --no-audit --no-fund` added one package in 319 ms. The resulting lockfile is included. Vite 6.4.6, @vitejs/plugin-react 4.7.0 and React / React DOM 18.3.1 were installed. No application dependency was added.

- `npm run dev -- --host 127.0.0.1 --strictPort` started Vite on port 5173 in 175 ms. The first production build passed with 27 modules in 319 ms. Initial React 18 screenshots were taken at 1440 × 900 and 390 × 844. See [desktop](baseline/1440.png) and [mobile](baseline/390.png).
- The first dev run warned about React 18 receiving fetchPriority. The attribute now uses lowercase and the hero asset is preloaded. The initial comparison had a distracting stripe texture. The former mask exceeded the skin contour toward the wrist. The original chapters included untranslated English and the contact panel repeated unconfirmed hours.
- Final `npm run build` passed with 35 modules in 282 ms. Gzip output was 61.04 kB JS, 5.48 kB CSS and 0.46 kB HTML. See [Vite log](build.log). `npm run preview -- --host 127.0.0.1 --strictPort` served dist on port 4173. The app has no lint or unit-test npm script.
- Chromium 160.0.8195.19 tested the production preview. Development Chromium and preview WebKit 27.2 also passed 390 and 1440 px smoke runs with all locale switches, menu/navigation, inspection, selection, wrist handoff and form outcomes. See [engine runs](engines.json). No console warnings, page errors or failed application requests in the final Chromium checks.
- Firefox remains unverified. Playwright build 1586 reported “Could not find profile folder” with multiple temporary profiles. A separate Firefox 146.0.1 install reported macOS sandbox extension permission errors and failed framebuffer mapping. It was stopped before any site test. WebKit emulation does not establish a physical iOS result.

## Acceptance record

| Gate | Result | Evidence and limits |
|---|---|---|
| G1 Authenticity | Demo provenance checked, owner approval pending | [Manifest](../asset-management/asset-manifest.json) covers all 19 assets. The star and images are proposals. [Source recheck](../research/business-research.md) records listing attribution, address conflict and unconfirmed account ownership. No invented artist work, ratings, hours or prices. |
| G2 Art direction | Reviewed | Original local images, custom SVG edges, star, sprig, new line detail in all six illustrations and warm paper grain. Visual quality is a design judgement. |
| G3 Experiences | Passed browser checks | Zoomable archive, two-region preview, same-motif comparison, style selection and local consultation work. [Action evidence](actions.json). |
| G4 Responsive and touch | Passed in emulation, physical devices pending | [36-case matrix](matrix.json) covers 320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440 and 1920 px in each locale. No horizontal overflow, failed image decode, measured control clipping, overflowing navigation or dialog. Hero headings stayed on two lines and actions on one row. |
| G5 Languages | Browser checks passed, editorial sign-off pending | Key parity, LV on fresh load, persistence after reload, localized document title, description, lang, ranges and controls checked. Native LV/EN/RU review remains open. |
| G6 Interaction and accessibility | Tested flows passed | Chromium 1440 LV used mouse and keyboard. At 390 EN and 320 RU, Chromium received touch start, move and end input via CDP. Recorded pointer capture on both photos and the comparison. Checked filters and counts, zoom, focus loop and return, Escape, backdrop, active gallery link, five keyboard ranges, reset, style handoff, invalid and valid fields, summary editing, removal and clipboard round trip. Contact hrefs were asserted without initiating calls, external navigation or messages. |
| G7 Technical | Passed on tested engines | Successful build, development and preview checks above. No form requests observed during validation, summary creation or clipboard copy. Only the language key remained in storage. |
| G8 Visual QA | Reviewed | The table below links the production captures. Tablet CTA crowding, the mobile photo seam, Russian heading spacing, a comparison capture under the sticky header and edge limits were corrected and checked again. |
| G9 Commercial demo | Private walkthrough ready | [Walkthrough](../commercial/live-demo-script.md) and [release checklist](../asset-management/missing-assets.md). Noindex, robots disallow and form-action restriction remain. No live CMS, booking or production SEO. |
| G10 Refinement | Existing project retained | The original app class, state model, content data, dictionaries, Vite, CSS, photo assets and drawing IDs continue in use. App and Experiences now use JSX. Studio, Consultation and mask geometry have their own modules. |

### Detail checks

- [Geometry and accessibility tree](geometry.json) records 512 px alpha measurements for each motif. The largest observed radius was 0.532 of the SVG width. A 0.54 limit leaves room at any angle. Both extreme horizontal centres were checked for every allowed size at each integer height in each mask. All 4,528 placements passed 360 angular samples each. These checks cover the traced polygons. The photo alignment was judged visually. Preview size is relative to the image and does not predict physical dimensions.
- The six paper/skin image pairs shared identical sources and measured bounds. Home, End, arrows and dragging were exercised. Reduced motion disabled depth and smooth scrolling.
- Eight axe-core 4.14.1 WCAG A/AA scans across six page states and two LV dialogs reported zero violations after fixing accessible language and folio names. Axe marked some image contrast and label comparisons incomplete. Additional checks verified accessible names for visible controls in all locales and seven representative text/background pairs with ratios from 5.63 to 14.03. Human assistive-technology testing and a full accessibility audit remain open.
- Final single-run, unthrottled local Chromium samples at 1440 and 390 recorded largest contentful paint of 64 and 76 ms, layout shift of 0 on both and 178,496 and 178,417 resource transfer bytes in the initial sample. Local measurements exclude the main document and are unsuitable for predicting real-world loading. Below-fold images use lazy loading. No field performance, Lighthouse or production-host test is claimed.

## Inspected screenshots

| State | Desktop | Mobile |
|---|---|---|
| Hero | [1440](refined/1440-hero.png) | [390](refined/390-hero.png) |
| Gallery | [1440](refined/1440-gallery.png) | [390](refined/390-gallery.png) |
| Dialog | [1440](refined/1440-modal.png) | [390](refined/390-modal.png) |
| Forearm | [1440](refined/1440-fit.png) | [390](refined/390-fit.png) |
| Wrist | [1440](refined/1440-wrist.png) | [390](refined/390-wrist.png) |
| Comparison | [1440](refined/1440-comparison.png) | [390](refined/390-comparison.png) |
| Styles | [1440](refined/1440-styles.png) | [390](refined/390-styles.png) |
| Form | [1440](refined/1440-form.png) | [390](refined/390-form.png) |
| Local result | [1440](refined/1440-summary.png) | [390](refined/390-summary.png) |

Hero and dialog images show complete viewports. Other screenshots show the section or element, including content below the fold. Layout tests measured all 36 states programmatically. Principal LV screenshots and selected EN/RU layouts received visual review.

## Rerun

Start both local servers as above. The scripts use external QA-only Playwright 1.66.0 and axe-core 4.14.1. On a machine without those tools, install them in a separate temporary directory. The following commands leave application dependencies unchanged.

```sh
QA_DIR=$(mktemp -d)
npm install --prefix "$QA_DIR" playwright@1.66.0 axe-core@4.14.1
export NODE_PATH="$QA_DIR/node_modules"
"$QA_DIR/node_modules/.bin/playwright" install chromium webkit
node qa/browser.cjs
node qa/browser.cjs actions
node qa/browser.cjs capture
node qa/geometry.cjs
node qa/engines.cjs
```

The commands refresh the matching JSON evidence and captures. The optional QA_FIREFOX=1 flag adds Firefox to engines.cjs if a compatible Playwright browser is available.

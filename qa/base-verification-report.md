> Historical baseline. See the [17 December React 18 and Vite verification](final-verification-report.md) for updated results.

# Base verification — 16 Dec 2026
- npm registry access failed with EAI_AGAIN. No dependency installation, Vite build, or React 18 runtime verification claimed.
- Chromium blocked local HTTP and file navigation. Offline browser harness injected existing React 16 UMD and same app code with imports transformed and assets inlined as data URIs. React 18 pointer events, persistence after reload and actual Vite asset resolution not covered.
- Source JS syntax checked by Node. Chromium render: 12 required widths, LV; no horizontal overflow or broken image reported. EN/RU switching, gallery filter, modal Escape, choosing a motif, size keyboard adjustment, comparison range, form validation, and local consultation summary passed. No page errors reported by harness.
- Desktop, mobile and fit-lab screenshots captured and visually inspected. Mobile screenshot captured after previous section scroll, so top of page may be cropped.
- Must retest all locales across all widths, touch dragging, pointer depth, real storage, clipboard, keyboard tab focus, contact links, reduced motion, actual dependency build, Lighthouse and production deployment.

See offline-test-results.json for evidence. This is a partial verification, not production certification.

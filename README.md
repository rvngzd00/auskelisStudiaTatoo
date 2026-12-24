# Auseklis Studija and Tattoo Lab

Private React 18 and Vite concept. Latvian is the initial language. English and Russian are available throughout. Photography and the 38 drawings are illustrative. No public release, studio endorsement or remote booking is implied.

## Local evaluation

Use Node 22. From this directory run

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5175
```

Open [the homepage](http://127.0.0.1:5175/) or [Tattoo Lab](http://127.0.0.1:5175/tattoo-lab). For the built app run the following in a second terminal.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4187
```

Use [the built preview](http://127.0.0.1:4187/). Projects saved in one origin stay in that origin. Pick a sample or upload a photograph, then draw, import or select a design. The corner handles resize it and the top handle turns it. Export produces a PNG or a consultation handoff. Use sample contact details. The site only prepares a local summary.

## Handoff

- [Design audit](PREMIUM_DESIGN_AUDIT.md) and [design system](PREMIUM_DESIGN_SYSTEM.md)
- [Feature status](TATTOO_LAB_FEATURE_STATUS.md) and [Lab architecture and privacy](TATTOO_LAB_ARCHITECTURE.md)
- [Current asset manifest](ASSET_MANIFEST.json) and [native masters](asset-management/masters/)
- [Browser checks and screenshots](VISUAL_QA_REPORT.md)
- [Production readiness](PRODUCTION_READINESS.md)

The original base status, commercial walkthrough, previous asset inventory and earlier QA reports describe the historical version. Current evidence lives in qa/premium.

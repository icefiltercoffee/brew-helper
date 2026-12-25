# Brew Helper — website

Authoritative source of truth for the Brew Helper site. Static, self-contained,
built to deploy to Cloudflare Pages.

## What's here

```
brew-helper-site/              ← repository root  AND  Pages build output directory
├── index.html                 ← the whole site: pinned café scene + dashboard chapters + flavour wheel
├── assets/
│   ├── frames/                ← 91 desktop frames  (frame-001.jpg … frame-091.jpg, 1366×768)
│   └── frames-mobile/         ← 55 mobile frames   (frame-001.jpg … frame-055.jpg, 600×750, portrait)
├── .gitignore
└── README.md
```

`index.html` is fully self-contained: all CSS and JS are inline; fonts (Google
Fonts) and GSAP + ScrollTrigger load from public CDNs. The only local assets are
the frame images, referenced with **relative paths** so they work from any
Cloudflare Pages domain.

## The background scene

A fixed, full-viewport still (`#bh-scene`): the dusk mountain café. The page's
whole page scrolls over it.

- `assets/background/brew-helper-desktop-4k.webp` — 3840×2160, landscape screens.
- `assets/background/brew-helper-mobile-4k.webp` — 2160×3840, portrait screens,
  cropped around the pour-over stand.
- `assets/background/brew-helper-background-source.png` — the 1672×941 original.
  Both exports are refined from it in overlapping tiles with Codex image
  generation, so their fine detail is redrawn rather than recovered.

The earlier scroll-scrubbed pour sequence is no longer shown. Its frames remain
in `assets/frames/` and `assets/frames-mobile/`; the code is in git history.

### Motion layers

`assets/background/scene-motion.js` draws the still with its moving parts: drifting
clouds, a soft lantern glow, swaying blossoms, the pour-over (coffee over the
gold ball in a steady stream, bobbing ice) and steam at the left wand (landscape only; the wand is
outside the portrait crop). With reduced motion or no WebGL2 the plain still shows.
After replacing the art, run `python3 build/make-motion-mask.py`, which writes
`motion-mask.png` and the two blossom layers (`build/blossom-clean.jpg` is the same
corner painted without the branch). Positions in the script are source-image pixels.

## Scroll chapters

The four functional dashboard steps play as immersive chapters over the scene;
the fifth hands the scene off to the interactive flavour wheel.

| # | Chapter          | Former scene state         | Dashboard content (unchanged)                             |
|---|------------------|---------------------------|-----------------------------------------------------------|
| 1 | New Brew         | dry coffee bed            | coffee input + validation, gear/roast selects             |
| 2 | Coffee           | the bloom                 | bean card, flavour tags, AI read                          |
| 3 | Extraction Goal  | kettle pour · carafe drip | interactive Extraction Radar, presets, Coach              |
| 4 | Brew Plan        | completed carafe          | committed recipe, step "why", Save / Start timer          |
| 5 | After the Brew   | → scene fades out         | **flavour wheel** + sliders, tasting notes, Diagnose, Apply |

### Taste Guide

Between After the Brew and Community: a flavour map, a processing line map and a
note tracer. Reference only; it never touches the brew session.

- `assets/taste/taste.js` — content and behaviour (add café picks under `PLACES`).
- `assets/taste/taste.css` — styles, all scoped to `#taste-guide`.
- `assets/taste/world.js` — country outlines (Natural Earth), loaded only when the section is near.
- `assets/cafe/cafe.js` / `cafe.css` — café menu labels (positions under `SPOT`), the site menu and the pour line.

Below the story, Community and the design-system appendix render normally on the
warm-paper background (no scene).

The animation is a scene layer only. It never submits a form, generates a recipe,
starts a timer, changes radar values, saves a recipe, diagnoses a cup, or defines
brew-session progress. The dashboard workflow stays stateful; scroll only drives
the cinematic frame sequence.

## Frame assets — folders & naming convention

Two sets, both zero-padded to three digits and 1-indexed, contiguous with no gaps.
If you re-export the sequence, keep these exact names and counts (or update the
`CFG` block near the bottom of `index.html`):

| Set     | Folder                  | Pattern         | Count | Dimensions | ~Size  |
|---------|-------------------------|-----------------|-------|------------|--------|
| Desktop | `assets/frames/`        | `frame-NNN.jpg` | 91    | 1366×768   | 6.7 MB |
| Mobile  | `assets/frames-mobile/` | `frame-NNN.jpg` | 55    | 600×750    | 2.2 MB |

- `NNN` runs `001 … <count>`; frame `001` is the resting dry-bed state, the last
  frame is the fullest carafe.
- Source was 300 JPG frames (`ezgif-frame-001 … 300`, 1920×1080). The forward
  brew (frames 1–271, where the carafe visibly fills) was resampled — every 3rd
  frame for desktop, every 5th for mobile — to cut file size while keeping the
  scrub smooth. The looping tail (272–300) was dropped so the carafe never
  appears to empty at the end.
- Mobile frames are a 4:5 portrait crop centred on the brewer, so the dripper,
  sphere, and carafe stay sharp and centred on phones.

To change the frame set, regenerate the JPGs into those folders with the same
naming, then set `CFG.count` for desktop/mobile in the scene-controller `<script>`.

## Cloudflare Pages configuration

| Setting                  | Value                                      |
|--------------------------|--------------------------------------------|
| Production branch        | `main`                                     |
| Framework preset         | None                                       |
| Build command            | `exit 0`                                   |
| Build output directory   | `/` (this folder — it contains index.html) |
| Root directory           | repository root                            |

If this folder is committed as a subfolder of a larger repo, set the Pages
**Root directory** to that subfolder.

## Local preview

```bash
npx serve .
# or
python3 -m http.server 8000
```

## CoffeeDB live lookup

When a coffee is logged, the page asks `/api/coffeedb/similar` (a Cloudflare
Pages Function in `functions/`) for coffees sharing its tasting notes. They feed
the engine's context and the "Similar flavour profiles" card. No copy of the
catalogue is kept: CoffeeDB's terms (2 Dec 2026) forbid it. Answers are cached
for up to 24 hours.

- Secret: `COFFEEDB_KEY`, set in Cloudflare Pages → brew-helper → Settings →
  Variables and Secrets. Without it the card says CoffeeDB is unavailable and
  the plan still builds.
- Photos: own Lume/farm photos first, then CoffeeDB's, and only for
  recommended coffees. Never for the logged coffee or saved brews.
- Credits are required: "Data by coffeeDB" on each record, "Powered by
  coffeeDB" once in the footer, and the roaster named beside each photo.

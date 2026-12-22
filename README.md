# Pink Palace Vintage Boutique — Fort Myers, FL

A single-page site for Pink Palace Vintage Boutique at 4135 Dr Martin Luther
King Jr Blvd, Fort Myers, FL 33916 — vintage clothing, jewelry, handbags, dolls,
collectibles and home décor, inside Fleamasters Flea Market.

Plain static HTML, CSS and one JS file. No build step, no dependencies.
Fonts are self-hosted in `assets/fonts`.

```
index.html               the page
og.html                  1200x630 social card, screenshotted to assets/og-image.png
icon.html                180x180 iOS touch icon, screenshotted to assets/apple-touch-icon.png
assets/css/site.css      all styling
assets/js/site.js        header, menu, reveal, parallax, hero film, opening-day status
assets/img/poster.svg    the hero's first frame, and the no-JS fallback
favicon.svg              the arch mark
assets/logo.svg          mark plus wordmark, for structured data
.github/workflows/deploy.yml   renders the images, then publishes to Pages
```

## The hero film

The hero is a canvas film rather than an encoded video file: a plum-dark room at
dusk, one warm arched window, three garments on a rail, dust in the beam, film
grain. Everything that moves is a function of loop position, so the 22-second
cycle joins without a seam.

- `assets/img/poster.svg` paints immediately and stays underneath, so the hero is
  never empty if the script is blocked or the network is slow.
- `data-depth` on `.hero__depth` layers (0.06 film, 0.16 arch, 0.40 flare/grain)
  drives transform-only parallax; nothing is animated on the main thread's
  layout.
- `prefers-reduced-motion: reduce` draws one still frame and removes every
  transform, including the parallax.
- The loop pauses when the hero scrolls out of view or the tab is hidden.

## Content notes

The brief supplied the address, phone, category, merchandise, shopping days,
accessibility and payment facts. It supplied **no** review text — only that one
directory carries a five-star rating from a single review and another lists no
Google reviews. So:

- no review is quoted or paraphrased as if it were a quotation; the ratings
  section states the position plainly instead, and invites a real review;
- no prices, founding dates, awards or ownership details are invented;
- opening and closing times are not published anywhere reliable, so the hours
  section names the shopping days and asks visitors to phone first;
- `openingHours` in the JSON-LD is the day range only (`Fr-Su`), which is what is
  actually known.

## Live

https://kauanvilela2011-svg.github.io/pinkpalacevintage/

Published straight from the `main` branch — no build step, so Pages needs only a
source, not a workflow:

1. Repository **Settings → Pages**
2. **Build and deployment → Source: Deploy from a branch**
3. **Branch: `main` / `/ (root)`**, then **Save**

The site is live about a minute later.

`.github/workflows/og-image.yml` screenshots `og.html` and `icon.html` and
commits `assets/og-image.png` and `assets/apple-touch-icon.png` whenever the
page changes, so the social card stays in step with the design. Those are the
only files the workflow writes; nothing else is generated.

# CLAUDE.md

Instructions for Claude Code working in this repo. Read this before making changes.

## What this is

An interactive 3D tribute to **Hubba Hideout**, the San Francisco skate spot demolished in January 2011. It's the first site in NBD Finder's spot series, and the Carlsbad Gap, China Banks, LOVE Park and Wallenberg sites grew out of this code.

**Status: live** at https://hubba.nbdfinder.com. **Every push to `main` goes live.** The spot page is `nbdfinder.com/spot/hubba-hideout`.

The site owner is Tyler, who works on two computers, so anything worth keeping goes in this repo, not in Claude's memory.

`README.md` covers the files, the coordinates, adding a trick, the match tuner and the dev parameters.

## Rules

- Vanilla JS, Three.js r160 vendored in `vendor/`, import map. **No build step, no framework, no npm.** Every path is relative, and there's nothing secret here.
- `data/tricks.js` is a static module. Never fetch it.
- `src/tune.js` runs **on localhost only**, through a gated dynamic import. Never import it statically. `.vercelignore` keeps it off the site.
- `.vercelignore` keeps internal files off the public site: **add any new internal file to it.**
- **Never put two surfaces on the same plane: they flicker** (Tyler, 4 Dec 2026). Offset one by at least 5 mm. `reference/flicker-check.js` in the Wallenberg repo finds them.
- Shadows are drawn once. If something that casts a shadow changes, set `renderer.shadowMap.needsUpdate = true`.
- The photo hangs at the spot and is never locked to the camera. **Don't zoom in so far that the background is lost** (Tyler): it takes about 70% of the screen's height.
- `analytics.js` is identical on all the 3D sites. Fonts are served from `assets/fonts/`.
- Commit and push after each change.

## Decisions

- **Photographer credit:** credit only. Ads are credited as "Foundation Ad" and so on. `TBD` hides the line.
- **Trick years: when in doubt, use the release year (Tyler, 4 Dec 2026).**
- **Video links: original source, not a compilation (Tyler, 4 Dec 2026).** Clips found so far are in `CLIPS.md`.
- **Parity audit (4 Dec 2026):** this site got the newer sites' phone layout, wider phone lens and smooth turns.
- **History text:** Claude's draft, approved by Tyler (4 Dec 2026). The name, the skate stoppers, the sand in March 2007 and the demolition are from [Wikipedia](https://en.wikipedia.org/wiki/Hubba_Hideout), which credits the sand to Thrasher's *This Old Ledge* and gives no source for skaters removing the stoppers. Tricks and covers are from `data/tricks.js`. "Built in the mid-1950s" was cut because no source turned up.

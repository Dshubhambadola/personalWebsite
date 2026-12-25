# Shubham Badola — Personal Website

A cinematic, responsive personal portfolio for [Shubham Badola](https://www.linkedin.com/in/shubham-badola/).

## Local preview

No build step or package installation is required.

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173).

## Deployment

The site is deployed from the `main` branch with Cloudflare Pages. Every push to `main` triggers a production deployment.

- Build command: none
- Build output directory: `/`
- Production domain: `shubhambadola.com`

## Homepage visuals

- `signal.js` draws the hero lines and turns them into the portrait, and draws the lines behind Contact. It is plain WebGL2. The cut-out is made in the browser for the current GitHub avatar; if that picture changes, it falls back to a soft oval.
- `objects.js` draws the six project objects and the knot that untangles. It loads `vendor/three.js` only when those sections are near.
- `vendor/three.js` holds the parts of Three.js r187 the homepage uses. `scripts/three-entry.js` has the rebuild command. Three.js is MIT (`vendor/THREE-LICENSE.txt`).
- `media/` holds screenshots of the four games. The `-small` files are for phones and portrait tablets.
- Without WebGL2 the ordinary portrait and flat shapes appear. With reduced motion everything is drawn finished and still.
- After changing the homepage's CSS or JavaScript, raise the `?v=` value in `index.html`, because browsers keep those files for an hour.

## Security

This repository contains no credentials, API keys, or server-side code. Cloudflare Pages applies the security headers declared in `_headers`, including a restrictive Content Security Policy.

Please report security issues privately through GitHub's Security tab rather than opening a public issue.

## Backyard Battalion

The game is served at [/games/backyard-battalion/](https://shubhambadola.com/games/backyard-battalion/). Its static code, original procedural models, animations and locally bundled Three.js dependency live in `games/backyard-battalion/`. Three.js's MIT license is included at `vendor/THREE-LICENSE.txt`.

- Three tanks with their own health, fuel and once-per-battle ability; a ten-rival campaign with stars and unlockable paint; quick battles, custom matches, target practice, and local or online two-player play.
- **Classic:** both sides draft ten weapons from a pool of twenty, fire each once, and the highest score wins. Damage to yourself scores for your rival.
- **Daily challenge:** one three-shot puzzle, the same for everyone, changing at midnight UTC, with a shareable result. Achievements unlock hats, flags and shot trails.
- 29 weapons, five arenas with three selectable multi-peak layouts each, arena features (bouncy mushrooms, bubbles, a jack-in-the-box, snowmen), falls, supply crates, and a sprinkler finale from turn 21.
- Slingshot aiming with sliders and keys for fine-tuning, a trace of your last shot, and tips during the first battle.
- Rules are separate from the page: `battle.js`, `physics.js`, `ai.js`, `roster.js` (tanks, rivals, paint), `modes.js` (drafts, daily challenge, achievements) and `progress.js` (saves) have no DOM or Three.js. `stage.js`, `tank-models.js`, `areas.js`, `weapon-fx.js` and `smoke.js` draw, using the finishes in `surfaces.js` and the lens effects in `post.js`; `audio.js` synthesises every sound and the music; `game.js` ties them together.
- Graphics settings: High adds contact shadows and background blur, Medium keeps glow and colour grading, Low draws directly. Auto starts High on computers and Medium on touch devices, then steps down when frames are slow. Scenery is merged at load; mark anything that moves with `userData.live`.
- Progress and settings stay in the browser's local storage. Fredoka and Nunito are bundled under the SIL Open Font License in `fonts/`.
- Solo and same-device play run entirely in the visitor's browser. No account, analytics or external CDN is used. Only **Play a friend online** contacts a server: the small room server in `server/battalion-rooms/`.
- The portfolio shows only screenshots of the game; the game renderer loads only when a visitor opens the game.
- Computer planning uses a same-origin module Worker. Its scoped CSP allows only local scripts/styles/workers and a WebSocket to `rooms.shubhambadola.com`, and retains blocked frames and privileged browser permissions.
- The portfolio's original security policy continues to apply outside the game. No inline scripts, inline style attributes or `unsafe-eval` are needed.
- Every script and stylesheet link carries a version taken from the code, because browsers and Cloudflare can keep old copies for hours. **After changing any Backyard Battalion file, run `node scripts/stamp-game.mjs`**; `check-game.mjs` fails if you forget.

Tank and weapon numbers were set from computer-vs-computer matches; every tank pairing finished within 41–59%. `WORTH` in `modes.js` holds each weapon's average score and guides the computer's draft, so update it if weapon damage changes.

### Online rooms

Two browsers run the same match. The server (`server/battalion-rooms/`, a Cloudflare Worker with one SQLite-backed Durable Object per room) only decides who sits where and the order of moves. Because both sides must reach the same result, `battle.js` and `physics.js` may only use basic arithmetic, `Math.sqrt` and the functions in `exact.js`; a test enforces this. Refreshing replays the match from its move list. If a change alters the rules or messages, raise `PROTOCOL` in `room.js` and the matching `v` in `game.js`, so mismatched copies are asked to refresh instead of drifting apart. Rooms hold tank choices and moves, no personal details, and are cleared about an hour after the last activity.

Deploy once, and again whenever that folder changes. `shubhambadola.com` must be a zone in the same Cloudflare account:

```bash
cd server/battalion-rooms
npx wrangler@4 login
npx wrangler@4 deploy
```

Open https://rooms.shubhambadola.com to confirm it says the rooms are open. Until then the game explains that online rooms can't be reached, and everything else works. To try it locally, run this beside the usual preview server:

```bash
cd server/battalion-rooms && npx wrangler@4 dev --var ORIGINS:localhost,127.0.0.1
```

Run these checks from the repository root with Node.js 22 or later:

```bash
node scripts/check-game.mjs
node --test tests/backyard-battalion/*.test.mjs
```

Preview with `python3 -m http.server 4173` and open `/games/backyard-battalion/`. This simple local server does not apply Cloudflare's `_headers`; production-header testing should apply those rules as well.

Updates use the existing Cloudflare Pages pipeline: merge a tested release branch into `main`. No new hosting service, domain or build command is needed. Revert the integration commit/PR or use a prior Cloudflare Pages deployment to roll back.

## Little Tides

Play at [/games/little-tides/](https://shubhambadola.com/games/little-tides/). The static game source and local assets live in `games/little-tides/`.

- An eleven-chapter story, nineteen species shaped by place, hour and weather, changing vendor wishes, friendships, upgrades, and browser-local saves.
- Willow Harbour and Shellhaven, four ferry landings, shell collecting, and a letter delivery.
- A natural day–night cycle, moonlight, warm village and boat lanterns, and a rotating lighthouse beam.
- Three original flute-and-string music pieces, local to the game, with crossfades and independent ambience volume.
- Keyboard and touch controls. Use **M** for the chart, **N** for day/night, **E** to interact and **Space** to fish.
- Same-origin JavaScript and music; optional Google Fonts have system font fallbacks. The game-specific CSP permits local audio and styling without changing the portfolio or Backyard Battalion policies.

Preview from this repository root with `python3 -m http.server 4173`, then open `/games/little-tides/`. Music can be regenerated with `scripts/compose-little-tides-music.py` (NumPy and FFmpeg required). The self-contained HTML export is omitted to avoid duplicating the game and music assets.

## Gully Cricket

Gully Cricket is served at `/games/gully-cricket/`, with its source, bundled Three.js and original models in `games/gully-cricket/`. The portfolio includes a lightweight SVG game card; WebGL loads only when the game is opened.

- An eight-team league, a daily chase, quick matches and nets, in five versions of the lane.
- Timing-based batting, six deliveries, running between the wickets, catching, replays and super overs.
- Mouse, keyboard and touch controls, with settings for timing, movement, sound and picture quality.
- Everything is same-origin. The scoped policy allows no inline scripts or styles. Other games and the portfolio keep their own policies.

After changing the game, run `node scripts/stamp-gully.mjs`, then `node scripts/check-gully-cricket.mjs` and `npm --prefix games/gully-cricket test` from the repository root. Preview with the root static server at `/games/gully-cricket/`; a plain Python server does not apply `_headers`. See `games/gully-cricket/README.md` for the rest.

## Load Shedding

Load Shedding is served at `/games/load-shedding/`: first-person horror for four to six friends with live voice chat, plus a solo night. Its source and bundled Three.js are in `games/load-shedding/`, and its room server is in `server/night-rooms/`. The portfolio includes only a lightweight SVG card.

- The scoped policy in `_headers` allows the microphone, a WebSocket to `nights.shubhambadola.com`, the game's own music files and Google Fonts for this game only. The microphone stays off for the rest of the site.
- The room server runs the rules and passes on call set-up messages. Voices go directly between browsers and are never recorded. Rooms hold player names and game state, and are cleared about an hour after the last activity.

Deploy the room server once, and again whenever `server/night-rooms/` or `games/load-shedding/src/shared/` changes. `shubhambadola.com` must be a zone in the same Cloudflare account:

```bash
cd server/night-rooms
npx wrangler@4 login
npx wrangler@4 deploy
```

Open https://nights.shubhambadola.com to confirm it says Shanti Sadan is open. Until then the game explains that rooms can't be reached, and solo nights work.

### Voice relay and its cut-off

Many mobile data connections and some office networks block direct calls, so voice may not connect for friends who aren't on Wi-Fi. A relay covers them. It is the one part of the game that can cost money: Cloudflare gives 1,000 GB a month free, then charges $0.05 a GB with no limit of its own.

So `server/night-rooms/relay.js` hands out every relay login, reads usage once a minute while any login could still work, and at **750 GB** cancels them all and gives out no more. Rooms and direct calls carry on.

- It counts today and the 31 days before it, because a billing month can start on any date. The relay opens again by itself once enough of the old usage is more than a month old.
- It counts relay usage for the whole Cloudflare account. It does not count Cloudflare's Realtime SFU, which shares the same free 1,000 GB and which this site doesn't use.
- If usage can't be read for ten minutes, it closes until it can.
- At most 100 logins work at once. Each lasts four hours at most.

It needs four secrets, never written in a file. Until all four are set there is no relay:

1. In the Cloudflare dashboard, under Realtime, create a TURN key.
2. Under Manage Account, Account API tokens, create a custom token with the single permission Account, Account Analytics, Read. If it has an end date, the relay closes on that date.
3. `npx wrangler@4 whoami` shows the account ID.

```bash
npx wrangler@4 secret put TURN_KEY_ID
npx wrangler@4 secret put TURN_KEY_TOKEN
npx wrangler@4 secret put ACCOUNT_ID
npx wrangler@4 secret put USAGE_TOKEN
```

To stop the relay at once, delete the TURN key in the dashboard. Cloudflare can't roll the server back to a version from before the guard was added; to undo it, deploy a new version instead.

After changing the game, run `node scripts/stamp-load-shedding.mjs`, then `node scripts/check-load-shedding.mjs` and `node --test tests/load-shedding/*.test.mjs`. See `games/load-shedding/README.md` for the rest.

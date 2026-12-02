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

## Security

This repository contains no credentials, API keys, or server-side code. Cloudflare Pages applies the security headers declared in `_headers`, including a restrictive Content Security Policy.

Please report security issues privately through GitHub's Security tab rather than opening a public issue.

## Backyard Battalion

The game is served at [/games/backyard-battalion/](https://shubhambadola.com/games/backyard-battalion/). Its static code, original procedural models, animations and locally bundled Three.js dependency live in `games/backyard-battalion/`. Three.js's MIT license is included at `vendor/THREE-LICENSE.txt`.

- 20 weapons with distinct projectile and impact animations, three arenas, Easy/Medium/Hard computer opponents and local two-player play.
- Each arena has three selectable multi-peak layouts with small reproducible ridge variations, higher hills and level spawn shelves. Choose **New terrain** before starting a match.
- The seven added weapons are Firefly Cluster, Burrow Rocket, Skyfall Beacon, Ricochet Disc, Gravity Marble, Foam Fortress and Thunder Thread. Foam walls block shots, take damage and expire after three turns.
- All gameplay and computer planning run in the visitor's browser. No account, backend, analytics, remote API or external CDN is required.
- The portfolio loads only a lightweight promo stylesheet; the game renderer loads only when a visitor opens the game.
- Computer planning uses a same-origin module Worker. Its scoped CSP allows only local scripts/styles/workers and retains blocked network connections, frames and privileged browser permissions.
- The portfolio's original security policy continues to apply outside the game. No inline scripts, inline style attributes or `unsafe-eval` are needed.
- Game assets revalidate on each visit to avoid stale code after an automatic deployment.

Run these checks from the repository root with Node.js 22 or later:

```bash
node scripts/check-game.mjs
node --test tests/backyard-battalion/*.test.mjs
```

Preview with `python3 -m http.server 4173` and open `/games/backyard-battalion/`. This simple local server does not apply Cloudflare's `_headers`; production-header testing should apply those rules as well.

Updates use the existing Cloudflare Pages pipeline: merge a tested release branch into `main`. No new hosting service, domain or build command is needed. Revert the integration commit/PR or use a prior Cloudflare Pages deployment to roll back.

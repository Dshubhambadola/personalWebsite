# Little Tides

A cozy browser fishing game built with Three.js and plain JavaScript. Walk through illustrated island villages, meet the neighbours, catch fish, and fulfil changing vendor requests.

## Run locally

Requires Python 3 and a modern browser with WebGL support. From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173/. The game requires no application server, database, or API credentials. Progress saves in the browser's local storage.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | Walk or row |
| E | Talk, collect, board, or dock |
| Space | Cast, hook, and reel |
| B | Open the fish basket |
| J | Fishing journal |
| O | Vendor wishes |
| M | Harbour chart and ferry crossings |
| Q | Wider camera view |
| N | Switch between daylight and moonlight |
| Escape | Close a conversation or stop fishing |

Settings include music selection, independent music and ambience volume, relaxed fishing, and a natural day–night cycle.

## World and gameplay

- Willow Harbour, Shellhaven, Reedwater, and Lighthouse Landing, with ferry routes and working skiffs.
- Fishing, fish baskets, vendor sales, changing requests, boat and equipment upgrades.
- Character conversations, shell collecting, and a letter delivery between villages.
- Animated neighbours, gulls, skiffs, a schooner, and a passing ferry. Meet Elin by the bakery for local stories and directions.
- Animated shoreline foam, drifting water glints, fading boat trails, garden butterflies, and stylized lantern reflections.
- Moonlit nights, warm windows and street lights, boat lanterns, and a rotating lighthouse beam.
- Three original flute-and-string pieces with crossfades, plus water and bird ambience.

## Files

- `dist/`: deployable game, JavaScript modules, CSS, and local assets; application source is edited directly here.
- `dist/audio/`: original music recordings used by the game.
- `scripts/compose_music.py`: deterministic synthesis of the music; optional, requires NumPy and FFmpeg.
- `.openai/hosting.json`: static Sites hosting configuration.

Three.js is bundled locally; its license is in `dist/vendor/THREE-LICENSE.txt`. Google Fonts are optional; the interface includes local font fallbacks. The generated, self-contained `Little-Tides.html` export is excluded from Git because it duplicates the game and audio assets.

## Validation

Check JavaScript syntax with Node.js:

```sh
for file in dist/game.js dist/village.js dist/shellhaven.js dist/lighting.js dist/conversations.js dist/soundtrack.js dist/atmosphere.js; do
  node --check "$file" || exit 1
done
```

Browser checks have covered fishing, inventory updates, conversational sales, ferry travel, docking, night lighting, shell pickups, letter delivery, and soundtrack selection. Lighting, transaction, and soundtrack transition logic have also been checked programmatically.

Run the atmosphere and startup checks:

```sh
node tests/atmosphere.mjs
node tests/game-smoke.mjs
```

The startup check uses a mock renderer; it verifies game integration rather than rendered appearance or audio output.

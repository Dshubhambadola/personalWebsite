# Little Tides

A cozy browser fishing game built with Three.js and plain JavaScript. Walk through illustrated island villages, meet the neighbours, catch fish, and fulfil changing vendor requests.

## Run locally

Requires Python 3 and a modern browser with WebGL 2. From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/games/little-tides/. The game needs no build step, application server, database, or API credentials. Progress saves in the browser's local storage; saves from earlier versions carry over.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | Walk or row (up is up the screen) |
| Shift | Hurry |
| E | Talk, collect, board, or dock |
| Space | Cast, hook, and hold to reel |
| B / J / O / M | Basket, journal, wishes, harbour chart |
| N | Wait for nightfall or morning |
| Q / mouse wheel | Wider view, zoom |
| P | Hide the interface for a picture |
| Escape | Close a conversation or stop fishing |

Touch screens get a thumb stick and on-screen buttons. Settings include separate music and ambience volumes, relaxed fishing, a fixed time of day, and starting over.

## World and gameplay

- Willow Harbour, Shellhaven, Reedwater, and Lighthouse Landing, with ferry routes and working skiffs.
- An eleven-chapter story with a guiding arrow, from a first hello to the lantern festival and the oldest fish in the bay.
- Nineteen species that depend on place, hour, weather and rippling water, with sizes, records and an illustrated journal. Cast from any shore, jetty or boat.
- Reeling: hold while the fish rests, ease off when it tugs, and keep the line in the green to land it sooner.
- Clear skies, breeze, mist and rain; golden dusk; a sea with shallows, foam and rain rings.
- Friendships that open up new conversations and better rewards, a cottage to furnish, five bottled letters, and a cat.
- Fish baskets, vendor sales, changing requests, boat and equipment upgrades.
- Character conversations, shell collecting, and a letter delivery between villages.
- Animated neighbours, gulls, skiffs, a schooner, and a passing ferry. Meet Elin by the bakery for local stories and directions.
- Animated shoreline foam, drifting water glints, fading boat trails, garden butterflies, and stylized lantern reflections.
- Moonlit nights, warm windows and street lights, boat lanterns, and a rotating lighthouse beam.
- Three original flute-and-string pieces with crossfades, plus water and bird ambience.

## Files

- `game.js`: scenery, interface, input and the main loop.
- `fish.js`, `story.js`: species, weather, line tension, chapters and save migration. No DOM or Three.js.
- `fishing.js`, `conversations.js`: the fishing sequence and dialogue.
- `village.js`, `shellhaven.js`, `life.js`, `atmosphere.js`, `lighting.js`, `water.js`: the world and its moods.
- `bake.js`: joins still scenery into a few meshes at startup. Anything that moves must set `userData.dynamic = true`, or it will be joined in place; `userData.keep` leaves an object untouched.
- `soundtrack.js`, `audio/`: music, ambience and effects. The music can be regenerated with `scripts/compose-little-tides-music.py`.

Three.js is bundled locally; its license is in `vendor/THREE-LICENSE.txt`. Google Fonts are optional; the interface includes local font fallbacks.

## Validation

From this folder, with Node.js:

```sh
for test in tests/rules.mjs tests/story.mjs tests/game-smoke.mjs tests/atmosphere.mjs; do node "$test" || exit 1; done
```

`story` and `game-smoke` play the real game loop against a mock page and renderer. They verify behaviour, not rendered appearance or audio output.

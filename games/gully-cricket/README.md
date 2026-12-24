# Gully Cricket — Shanti Nagar Evening League

Street cricket in a 3D Indian lane, in the browser. Bat, bowl, run and catch against eight rival teams. No account, no download and no requests to other sites.

## Ways to play

- **League:** eight teams, one to three overs a side. Each match has three stars, and stars unlock shirts, bats and balls.
- **Daily chase:** one target a day, with the same bowling for everyone, a day streak and a result to share.
- **Quick match:** pick the rival, strength, overs and lane.
- **Nets:** practise against any delivery and see your timing in milliseconds.

## Lane rules

Hit the yellow wall for 4 and clear it for 6. Painted shutters and the tin sheet add 2 runs, the chai counter adds 3. You are out bowled, caught, run out, caught one-handed after one bounce, or if the ball lands in a balcony or on a roof. A wide adds a run. A no-ball adds a run and gives a free hit. A tie goes to a super over.

## Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| Bat | Move to aim, click as the ring closes. Right-click, Shift or Loft hits in the air. Down arrow blocks | Swipe the way you want to hit. Swipe down to block, tap to play straight |
| Run | R or the Run button, B to turn back | Run and Back buttons |
| Bowl | Drag the mark, pick a delivery (1–6), then click in the green | Same, with a finger |
| Catch | Click or Space as the ring closes | Tap Catch |
| Other | J for Josh, Escape or P to pause | On-screen buttons |

Settings include batting timing, automatic catches, camera shake, movement, vibration, sound, music and picture quality. Reduced motion follows the device setting. Progress is saved in this browser only.

## Run it

Node.js 22.15 or newer, no installation:

```
npm run dev      # http://127.0.0.1:4173
npm test         # rules, league, fielding and model checks
npm run build    # static copy in dist/
```

After changing anything the page loads, run `node scripts/stamp-gully.mjs` from the repository root. It gives every file link a version, so visitors never get a mix of old and new code. `node scripts/check-gully-cricket.mjs` checks that, along with imports, assets, the security policy and the download size.

## How it is built

- `src/lane.js`, `bowling.js`, `batting.js`, `play.js`, `match.js`, `league.js`: the cricket, with no drawing code. Seeded, so a daily chase is the same for everyone.
- `src/game.js`: runs a match, from toss to result. `controls.js`, `ui.js` and `save.js` handle input, menus and progress.
- `src/street.js`, `people.js`, `lens.js`, `fx.js`, `cameras.js`, `replay.js`, `audio.js`: the lane and its five moods, players, picture effects, ball effects, cameras, replays and synthesised sound. There are no audio files.
- `public/assets/lane.bin` and `players.bin`: compressed models. Rebuild them with Blender:

```
blender --background --python Blender/create_players.py
blender --background Blender/Gully_Cricket_Environment.blend --python Blender/export_lane.py
```

- `vendor/three.js`: the parts of Three.js r187 the game uses, in one file. `tools/vendor-entry.js` has the rebuild command.

On localhost only, `window.gully` exposes the running game for testing. Set `gully.manual = true`, then call `gully.step(1/60)` and `gully.draw()`.

## Licences

Three.js is MIT (`vendor/THREE-LICENSE.txt`). Fredoka and Nunito are under the SIL Open Font License (`fonts/`). Models, animations and sounds are original.

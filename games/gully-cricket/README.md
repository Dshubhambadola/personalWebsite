# Gully Cricket — Shanti Nagar Evening League

A browser cricket game with two innings against the computer. Two overs and three wickets per side. Choose to bat or bowl first, then chase or defend the first-innings total. Wides add a run without consuming a legal ball. Equal completed totals are a tie.

## Run

With Node.js 22.15 or newer, run `npm run dev` from this folder, then open http://127.0.0.1:4173. No package installation or external asset requests are needed. `npm test` runs the 26 game/model checks. `npm run build` creates the static site in `dist/`. Serve that directory over HTTP to host it elsewhere.

The repository ships the editable static app directly; duplicated standalone HTML and dist outputs are omitted.

## Controls

Batting: Space starts a delivery and swings; left/right aim; Shift or Loft selects a lofted drive; P pauses. Aim selects straight drive, cover drive, leg glance or pull.

Bowling: choose pace, in swing, out swing, off spin or leg spin. Set speed, pre-movement line, length and movement strength. Press Space or Start Run-Up, then press again in the green release window for accuracy. Swing curves before pitching; spin turns after pitching. The camera and team colours switch between batting and bowling.

Sound starts after the first user interaction. Sound and Motion buttons independently mute the mix or freeze the atmospheric motion. The motion setting initially follows the operating system's reduced-motion preference.

## Presentation pass 04

The Shanti Nagar lane includes procedural plaster/asphalt textures, a painted club boundary mural, local shop signs, striped awnings, a chai counter and bench, marigold garlands, roofline backdrops, balcony and pavement spectators, finer tree foliage, overhead bunting, moving laundry, birds, a kite and sparse dust. Spectators react to boundaries and wickets with gestures and brief speech bubbles. Boundary captions use Chauka and Chhakka.

Audio is original Web Audio synthesis: bat contact, ball bounce, claps, whistles, a quiet wind bed, birds and occasional distant bells. It uses separate ambience/SFX gains, a master mute, and a compressor. No downloaded music, voice generation or external samples are used.

The base environment and characters are GLB assets; additional street dressing, textures and sky are generated at runtime by `src/neighbourhood.js`. Character rigging and frame-baked animations were created in Blender using the supplied script and source scene in `Blender/`. These are stylized original animations, not motion capture. The game uses timing-assisted contact and simplified ball/fielding rules, not a complete cricket physics simulation.

## Verification

26 automated checks cover match order, innings transitions, targets, ties, wides, ball movement, timing, pace, AI decisions, character clips, paired hand grips, planted idle feet and distinct shot paths. Browser checks include batting and bowling views, fours/sixes, bowling release, crowd captions, sound/motion switches and browser error logs. The earlier match pass was also played through from bowling to a completed chase. Listening quality on external speakers/headphones and low-end device performance have not been measured.

Three.js r187 is bundled under the MIT license in `vendor/package/LICENSE`.

Rebuild character assets with `blender --background --python Blender/create_players.py` from any directory. The script locates its output paths relative to this project.

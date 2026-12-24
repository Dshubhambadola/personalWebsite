# Load Shedding

First-person horror for four to six friends, in the browser, with live voice chat. The power keeps failing in an old Mumbai chawl, or up at a mine in the fog. Each time it goes, a spirit slips into one of you, and only that person knows.

## A night

1. **Lights on.** Search cupboards for fuses and carry them, one at a time, to the meter room.
2. **Lights off.** The possessed player tries to take somebody who is alone. Torches stutter when they come near. Once in each power cut they can blow out every torch within about 8 metres for five seconds, their own included. Until the torches come back, only a friend within 3 metres counts as company, instead of 6. Everybody's torch comes on by itself when the power goes, the possessed player's too.
3. **Lights back.** Everyone argues in the courtyard, then votes to lock one person in the storeroom. A right vote traps the spirit for that round and gives back the last neighbour it took.
4. The spirit moves into somebody else, and it starts again.

**The dark feeds on crowds.** Anybody who stays within 2.5 metres of somebody else for eight seconds of a power cut loses their torch, and until they have been apart for a couple of seconds nobody counts as their company. The torch fades and a line of text warns them first. It treats the possessed player like everybody else, so it is never a clue, and it doesn't happen beside the burning lamp. Without it, a huddle could not be touched: in simulated nights where everyone stayed together, the spirit took somebody in none of the power cuts, and now it does in about nine out of ten. A looser group, a few steps apart, is still the safest way to move.

The living win by fitting every fuse, or by trapping the spirit enough times (twice, or three times with six players). The spirit wins when only two are left, or after the fifth power cut.

Taken players become ghosts. They still want the living to win: they can see who it is in, talk to other ghosts, and knock to warn the living. Computer neighbours run from a knock too. A lemon and chilli charm saves its holder once and holds the spirit still for three seconds, matches light the lamp in the puja room, and batteries refill the torch. A full battery lasts 40 seconds, a little less than a power cut, and regains a bit under half while the lights are on.

During a night everybody goes by the name of the neighbour they play. The lobby says who is playing whom, and the morning after shows both names.

When somebody is taken, everybody hears the same scream, at the same loudness and from no direction, and a line of text says that somebody has been taken. The room server sends no name and no place with it, and nothing on screen says who it was until the lights come back. Somebody reading the raw messages could still notice whose position has stopped arriving, because the living are never sent the dead. **Softer scares** makes the scream quieter.

## Two places

| | Shanti Sadan | Lambi Dehar Mines |
|---|---|---|
| What it is | An old Mumbai chawl in the rain | Abandoned limestone mines near Mussoorie, in the fog |
| Room to walk | About 460 square metres | About 780, laid out with eight people in mind |
| Places to search | 36 | 68 |
| Fuses to fit (4, 5, 6 people) | 7, 8, 9 | 9, 9, 11 |
| Lights on | About a minute | About 90 seconds |

- The host chooses the place in the lobby, and Solo night has its own choice. A room goes back to the chawl when everyone has left.
- Seats still stop at six. The mine is big enough for eight, but eight seats would also need two more characters and a check of seven voice calls on a phone.
- Voices carry further between two people who are both under a roof at the mine, in its concrete buildings or its tunnels, with more echo than direction, so you can hear somebody without knowing where they are.

### How close the mine is to the real one

Lambi Dehar is a real place, and the map follows satellite pictures and visitors' photographs of it. None of those pictures are in the game: everything is drawn by its own code.

| Real, and where it really stands | Real, but moved closer | Made up |
|---|---|---|
| The long gravel yard on a ridge, with the track coming in at its north end | The quarry and its cut steps, which are a walk below the buildings | What each room was used for, and all the furniture |
| The long roofless ruin on the valley side, with its row of tall narrow window gaps | The temple, which is about 500 metres away | The lamps, the power room and the iron grille |
| The two-storey block with a staircase up the outside and a tree on its roof | The tea stall | The story, the people and the spirit |
| The administrative building (प्रशासनिक भवन): dark red porch, bare roof frame, and a passage you can see straight through | | The tunnels, the cavern and Tunnel 13, and the rock they are cut into |
| The flat-roofed shed further down the path, and the forest between | | |

- Everything is drawn smaller than it is, and the yard is shortened most.
- The tunnels are fiction. People talk about tunnels at the mines, but the pictures and videos we found show only an open quarry and ruins, so ours go under the empty hillside north of the forest, where they move nothing real. How to play says they are made up.
- The number of deaths often repeated about the mines has no record we could find. The game doesn't mention it, and the dead of a real place are not its monsters.
- A page that is too old to know the mine keeps it closed for that room, and the lobby says so. An older room server offers no choice at all, and rooms stay in the chawl.

## What haunts the house

- **The woman in white** is only on your own screen. In the dark she stands at the edge of your view and is gone when you look properly, she comes at you if the spirit takes you, and ghosts see her leaning over whoever is possessed. She can't hurt anyone and is never a clue: where she stands is chosen without knowing who has the spirit, and How to play says so. **Softer scares** keeps her away.
- **The house makes noises**: anklets, a hummed lullaby, creaks, a far-off dog. These are not clues either.
- **The music follows your own danger**, the same number that makes your torch stutter, so it never tells you more than the torch does. It steps back while somebody is speaking.

## Telling players what to do

- A card before the first two nights gives the goal, what is against you, and what may happen to you. A solo night waits while it is open.
- One line at the top of the screen always says what to do next, for the living, the possessed, the locked up and ghosts. It has an arrow when there is somewhere to go. The first three times a player's part changes, a longer version shows for about ten seconds.
- The meeting spells out what a right and a wrong vote would do, and the verdict says what it did.
- How to play is split by role, and opens from the title, the lobby and the pause menu.

All of these words live in `src/goals.js`, apart from the cards in `src/ui.js`. Change them there when a rule changes; `tests/load-shedding/goals.test.mjs` checks that every role has a goal and that the living are never told who it is in.

**Solo night** fills the building with computer neighbours. They can also fill empty seats in an online room.

## Voice

- Voices are positioned in the building: they fade with distance and are muffled by walls. In the lobby everyone is heard equally, and the meeting brings everyone within earshot.
- Ghosts hear the living. Their own microphone is cut off from the living at the sender, not just turned down.
- The possessed player can hold Q to speak in a warped voice.
- Calls go directly between browsers over WebRTC, encrypted and never recorded. Players' browsers therefore see each other's internet addresses, which the lobby explains. A microphone is optional: the meeting also has typed messages and ready-made lines.

- When a call can't connect within twelve seconds, the lobby and the night both say who can't be heard. Broken calls are retried for as long as the room is open.

## On a phone

- The controls sit where thumbs reach, down to a screen 260 pixels tall, which is what is left when a phone on its side shows its address bar. Starting a night takes the whole screen where the browser allows it (not on iPhones), and Menu has a button for it.
- The left stick comes to your thumb. Everything touchable has `touch-action:none`; without it the browser reads a drag as a scroll and takes the finger away.
- A button that opens a screen must act on `click`, not on `pointerdown`, or the same tap presses whatever appears under it.
- `phone.js` handles the whole screen, keeps the screen awake, and makes Back open the menu. `voice.js` and `net.js` mend calls and the room after a change of network. Phones get lighter sound processing and louder voices.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move and look | W A S D, Shift to run, mouse | Drag on the left to walk and on the right to look, Run |
| Search, fit, take, knock | E | Use |
| Torch, floor plan | F, hold Tab | Torch, Map |
| Blow out the torches, when it is in you | R | Blow out |
| Microphone | M, or hold V if chosen in Settings | Mic, or hold Mic if chosen in Settings |

Walking is 3.1 metres a second and running 5.1, for seven seconds at a time. The possessed run at 5.5 and ghosts at 6.4. These are `PACE` in `src/shared/night.js`, and the server checks them.

Settings include volumes (voices, sounds, music and rain separately), look speed, picture quality, **Softer scares** and **Less flashing**. Progress and settings stay in this browser.

## How it is built

- `src/shared/` holds the whole game as plain data and functions: `plan.js` (turns a drawn floor plan into walls, doors, sight lines and routes), `house.js` and `mine.js` (the two places), `maps.js` (the list of them), `night.js` (rules), `neighbours.js` (computer players), `room.js` (seats and messages). The room server, solo play and the tests all run this same code, so it may not touch the page, the network or the clock.
- The server decides everything and tells each browser only what that player may know. During a night only the possessed player and the dead are sent who the spirit is in.
- `world.js`, `build.js`, `furniture.js`, `textures.js`, `light.js` and `lens.js` draw the place you are in: `chawl.js` and `pit.js` say what each one looks like, `masonry.js` builds plaster walls and doorways, and `rock.js` the rock. Everything you see is made in code, with bundled Three.js (MIT, `vendor/THREE-LICENSE.txt`).
- `people.js` moves the neighbours. `body.js` dresses them, `faces.js` paints their faces and hair, and `sculpt.js` holds the tools both use. `spirit.js` is the woman in white, and `hands.js` your own hands. Low picture quality builds them with fewer triangles.
- `glide.js` makes movement smooth: it eases you round door frames, and draws other players along a curve through their last few updates, about a seventh of a second behind.
- `sound.js` synthesises every sound effect but one. The scream is `sounds/scream.mp3`, made by `scripts/make-load-shedding-scream.py` from a model of a voice, so it is not a recording and needs no licence. It loads before the music, and a simpler scream stands in if it is missing. `music.js` plays the three recorded pieces in `music/`, all CC0, with sources in `music/CREDITS.txt`. They load after the game has opened, and it plays on without them.
- `net.js` and `solo.js` offer the same interface, online and offline. `voice.js` handles calls, `goals.js` says what each player should do, `ui.js` draws the screens, and `main.js` ties it together.
- Fonts (Yatra One and Mukta) load from Google Fonts, so opening the game contacts Google. The portfolio page itself does not.

## Changing it

From the repository root, with Node.js 22 or later:

```bash
node scripts/stamp-load-shedding.mjs
node scripts/check-load-shedding.mjs
node --test tests/load-shedding/*.test.mjs
```

If a change alters the messages between browser and server, raise `PROTOCOL` in `src/shared/room.js`, and deploy the site and the room server together. **The server bundles `src/shared/`, so redeploy it after changing those files too.**

## Room server

`server/night-rooms/` is a Cloudflare Worker with one SQLite-backed Durable Object per room. See the root README to deploy it. To run it locally beside a static server:

```bash
cd server/night-rooms && npx wrangler@4 dev --port 8788 --var ORIGINS:localhost,127.0.0.1
```

On `localhost` the game uses port 8788 by itself. Browsers allow the microphone only on `localhost` or HTTPS.

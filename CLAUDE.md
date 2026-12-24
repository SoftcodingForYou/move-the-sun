# Mueve el sol

A shadow puzzle in Spanish for children of about 5, by the makers of Vozimón. **This is a base to build on,
not the finished game**: the rules, input and structure work and are tested. The final look exists for the
meadow and the title screen; the sounds and further landscapes are still to come.

## Product requirements (from the client)

- A creature can only walk on shadows. The child drags the sun, and the shadows of trees and houses
  stretch into bridges.
- Touch, or the left/right arrow keys.
- Everything in Spanish (castellano).
- The hero is Copo, a ball of snow with a red scarf on its way home to its igloo.
- A misty, rather dark blue-grey world that only gets its colours where the sun shines (mood: Hollow Knight,
  Badland and Alto's Adventure, but friendly, and all art original). **The ambience counts, not details**: dark
  shapes against one soft light, mist between the layers, colour in the light and the air.
- To learn: shadow riddles, counting treats, times of day. The time is shown as 24-hour hh:mm (`world/clock.ts`).

## How the base does it (can be changed)

- The sun stands behind the scene and has one number, `sun` from -1 (left) to 1 (right). Shadows fall
  towards the player and away from the sun, longer the further the sun is from the middle. The tip moves
  along a straight line, as on a sundial (`world/shadow.ts`).
- The picture of a shadow is the thing's own outline laid on the ground with one matrix (`draw` in
  `world/renderer.ts`), so new things get the right shadow for free: they only need an outline whose pieces
  all run clockwise. All shadows are one path: overlaps don't get darker.
- `draw` paints the scene twice, in mist colours and in full colour (`Ink` in `world/colors.ts`), and shows the
  second only where the sunlight falls. Shadows must stay clearly darker than misty ground; night flowers
  open inside them to mark the way. How far a shadow reaches sideways depends on the thing's width
  (`tolerance`): where the picture shows a bridge, there has to be one.
- The still landscape is painted ahead on layers that are repainted in turn, so a wipe by iOS heals itself.
  Things, the igloo, treats and Copo are painted on small `card`s that both pictures share, and again only when
  their light changes. The shadows are painted once per frame, the sunbeams small and enlarged.
- Levels 1-3 are made by hand (`levels.ts`) and teach the game; from 4 on `generate.ts` makes them up when they
  start, without end. A level comes from its number alone, so it can be played again and problems can be
  reproduced. Changing the generator changes the levels. `challenge` sets the difficulty.
- Every shadow needs something that throws it: a spot where no thing stands gets a mushroom (`bareSpots`).
- The creature walks by itself. It waits in a shady spot and crosses when a dark patch links it with a spot that is
  closer to home (or to a treat that is still there). **Joined shadows count**: `world/paths.ts` finds where the outlines
  in the picture touch and gives the way through them, so whatever looks like a way is one. If the shadow moves
  away it runs back. Ways that lead elsewhere (even back) count too, but only if they opened while it waited there.
  It hesitates four times as long after each such detour: otherwise a sun swinging to and fro keeps it from home.
- The finger can be anywhere on the picture; the sun glides to where it is, sideways.
- A level (`world/levels.ts`) is a list of things that throw shadows and of spots (first = start, last = home,
  `treat` = something nice on a side path). From a thing at height `h`, a spot can be up to `0.6 × h` px lower
  and about three times as far to the side as it is lower. The tests check that every level can be finished,
  doesn't solve itself, and that there is a way home using only links that are open over at least 9 % of the sun's way
  (`STEADY`). In made-up levels no short cut home may exist at all.
- The stage is 768×576 as in Vozimón; the world on it is `ZOOM` times as large (1056×792) and drawn smaller.
  Levels are laid out in world coordinates. On a phone held upright it
  is small: see below.

## Open: ask the client

- Phones held upright: a hint to turn the phone, or levels of their own?

## Next steps

1. Shadow riddles, and counting the treats.
2. Show how it works without words: e.g. a hand that drags the sun in the first level, and again after a while without a bridge.
3. More levels, each with one new idea: things of different height, a tower far away whose shadow links two
   other spots, long shadows over several spots, side paths with treats.
4. A level picker, sounds and an ending. README pictures are in `docs/screenshots`: take new ones when the look changes.

## Privacy (hard rule)

No data may leave the web client. The client asked for this so that nothing of the children who play is
ever collected; it holds for pictures, sound, names and usage alike.

- `csp.ts` is put into the built page by `vite.config.ts`: `connect-src 'none'` and only the page's own
  files, so the browser itself refuses fetch, XHR, WebSocket, beacons and outside images. Don't loosen it.
  The development server runs without it (live reload needs a connection): try things that matter with
  `npm run build && npm run preview`.
- Unlike Vozimón there is **no visit counter** (GoatCounter) and no other outside script, font or service.
  Don't copy it over.
- No `SpeechRecognition` (Chrome and Safari may send the voice to Google or Apple), no `MediaRecorder`,
  no canvas-to-file. `src/__tests__/privacy.test.ts` fails when any of these appear in the code.
- `localStorage` is only touched by `game/save.ts`: settings and small numbers, never anything about a person.

## Conventions (the same as Vozimón's)

`../vozimon` is the client's finished game and the reference for style and structure; its `CLAUDE.md` is
worth reading. Read it, copy from it, but don't change it from here.

- All player-facing text is Spanish, short and encouraging; a word or two for the children, who are
  only learning to read. Texts for grown-ups start with "Para adultos:" or sit in a dialog.
- **No voice-over.** The client removed text-to-speech from Vozimón because it didn't sound human. Explain
  with pictures and movement instead.
- Players are about 5 years old and may play with a grown-up: nobody can lose, no countdowns, big targets,
  every mistake is harmless.
- Controls: arrows, A (Space), B (X), Q = menu, one key per button (`system/keys.ts`); touch and gamepads
  work too. Never hard-code key names in hints: use `<A />`, `<Bb />`, `<Qq />`, `<LeftRight />`.
- Every screen listens with `useInput(handler, LAYER.x)`; the highest layer wins.
- Nothing may hide behind scrolling. Check new screens in capitals too (Ajustes → Mayúsculas).
- Code, comments and identifiers are English; rules live in files without React or DOM, with tests.
- All names, characters, art and sounds are original.
- iOS Safari can wipe canvases when memory runs short: don't keep big long-lived ones.

## Commands

- `npm install` · `npm run dev` · `npm run build` · `npm run preview` · `npm test` · `npm run typecheck`
- `npm run dev:movil` serves https on the home network, to try the game on a phone or tablet: open the
  "Network" address it prints and accept the warning about the self-made certificate.
- `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main`, as in Vozimón:
  https://softcodingforyou.github.io/move-the-sun/. A failing test stops the deployment.

## Architecture (src/)

- `world/` – `shadow.ts` (geometry), `paths.ts` (where Copo can walk), `levels.ts`, `world.ts` (the simulation: `World.step(dt, controls)` returns
  events for sounds), `generate.ts` (made-up levels and their checks),
  `renderer.ts` (puts the picture together), `scenery.ts` (landscape), `shapes.ts` (things as
  lists of parts), `paint.ts` (drawing helpers), `copo.ts` (Copo, igloo, treats), `colors.ts`, `clock.ts`.
- `game/save.ts` – settings and the level reached (`nivel.v1`).
- `system/` – `keys.ts`, `input.ts`, `audio.ts`, `stage.ts` (fits the stage into the window).
- `components/` – WorldCanvas (loop, finger, canvas; shared), TitleScreen (a level that plays itself, `world/title.ts`:
  its letters are things that throw shadows), Play, SettingsPanel, shared `ui.tsx`.
- Test URL (nothing is saved): `?demo=play&nivel=2`.

# VALLUVAM – Catch the Kural

A Thirukkural learning game for kids and teens. Valluvar has to catch the falling words **in the right order** to complete each Kural.

- **One codebase, three targets:** web browser, installable PWA (works offline) and native Android app.
- **Stack:** React 19 + TypeScript + Vite · Three.js (3D mascot and word tiles) · vite-plugin-pwa (Workbox) · Capacitor 9 (Android)

---

## How the layers fit together

```
┌──────────────────────────────────────────────┐
│ Layer 4 · ANDROID SHELL (Capacitor)          │  android/ · capacitor.config.ts · src/platform/native.ts
│   haptics, status bar, splash, back button,  │  → wraps the same dist/ in a native APK/AAB
│   app pause → auto-pause                     │
├──────────────────────────────────────────────┤
│ Layer 3 · PWA SHELL                          │  vite.config.ts (manifest + Workbox) · src/platform/pwa.ts
│   offline precache, "Install app", icons     │  → installable from the browser, plays offline
├──────────────────────────────────────────────┤
│ Layer 2 · REACT UI                           │  src/ui/  (App, screens, HUD, Kural panel, modals)
│   Home → Kural map → Game → Result           │  src/store/progress.ts (stars + settings on device)
├──────────────────────────────────────────────┤
│ Layer 1 · GAME CORE (no React)               │  src/core/  engine.ts · rules.ts · mascot.ts · cards.ts · quality.ts · levels.ts
│   Three.js scene, mascot, rules, scoring     │  src/data/kurals.json (content)
└──────────────────────────────────────────────┘
```

**Rule:** each layer only talks to the one below it.
- The engine never imports React or Capacitor. It emits callbacks (`onCorrect`, `onWrong`, `onComplete`…) and React decides what to do (haptics, saving progress, showing modals).
- Native features go only through `src/platform/native.ts`, which falls back to web APIs. The UI never checks whether it's running on Android.
- So you can swap the mascot for a rigged GLB, add iOS, or move progress to Supabase without touching the other layers.

---

## Run it

Requires **Node 24+** (Capacitor 9 CLI). Android builds also need **Android Studio** with the Android SDK.

```bash
npm install
npm run dev          # http://localhost:5173 (also on your phone via the LAN URL)
npm run build        # type-check + build → dist/ (static PWA, deploy anywhere)
npm run preview      # serve the production build, with the service worker
```

### All scripts

| Script | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | type-check and production build |
| `npm run preview` | serve `dist/` |
| `npm run lint` | ESLint and Prettier check |
| `npm run format` | rewrite files with Prettier |
| `npm test` | unit tests (Vitest) |
| `npm run test:watch` | unit tests, re-run on change |
| `npm run test:e2e` | browser tests (Playwright) |
| `npm run test:all` | unit and browser tests |
| `npm run android:sync` | build and copy into `android/` |
| `npm run android:open` | open the Android project in Android Studio |
| `npm run android:run` | build and run on a connected device |
| `npm run android:release` | build the signed release bundle (see below) |
| `npm run assets` | regenerate Android icons and splash screens |

Browser tests use the **Google Chrome already installed** (set `PW_CHANNEL=msedge` for Edge), so there is no
browser download. They start their own dev server on port 5174, because the smoke test steers the game through the
development-only `window.__engine` hook. One full play-through takes a minute or two.

TypeScript 7 does the type-check and build. `typescript-eslint` does not support it yet, so `package.json` also
installs the TypeScript 6 API under the name `typescript` for the linter.

### Deploy as a PWA
Upload `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, Firebase Hosting, GitHub Pages). HTTPS is
required for install and offline play. Open it on Android Chrome and use **Install app**.

When you deploy a new version, players who already have it see **Update available → Reload** on the home or map
screen. The first visit shows **Ready to play offline** once.

### Build the Android app
The `android/` project is already generated (portrait-locked, icons and splash done). It targets API 37
(Google Play requires 36 or higher since 31 August 2026) and is declared as a **game**, which keeps the portrait
lock working on tablets.

```bash
npm run android:sync     # build web + copy into android/
npm run android:open     # opens Android Studio → Run ▶ on a device/emulator
# or: npm run android:run  (straight to a connected device)
```

### Signed release build

1. Create a keystore once, inside `android/`. Keep it and its passwords somewhere safe **outside the repository**
   too: without it you cannot publish updates (unless you use Play App Signing and request an upload key reset).

   ```bash
   keytool -genkeypair -v -keystore android/valluvam-release.jks -alias valluvam -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in the passwords.
   Both files are in `.gitignore`. Never commit them.
3. Point the build at your SDK: set `ANDROID_HOME`, or let Android Studio create `android/local.properties`.
4. Build:

   ```bash
   npm run android:release
   # → android/app/build/outputs/bundle/release/app-release.aab
   ```

`versionName` and `versionCode` come from `package.json`: version `1.2.3` gives `versionCode` 10203. Keep minor and
patch numbers below 100.

### Release checklist

- [ ] A Tamil teacher has checked `CONTENT_REVIEW.md`; approved Kurals are `verified: true`
- [ ] Contact email added to `PRIVACY.md`, and the policy published at a public URL
- [ ] `version` in `package.json` is higher than the last release
- [ ] `appId` in `capacitor.config.ts` and `applicationId` in `android/app/build.gradle` are final (they cannot change after publishing)
- [ ] Real art in `assets/` and `public/icons/`, then `npm run assets`
- [ ] `npm run lint`, `npm run build` and `npm run test:all` pass
- [ ] Release build tested on a low-end phone: touch dragging, back button, auto-pause, sound, vibration, graphics Auto
- [ ] Offline test: install, switch to flight mode, open again
- [ ] Play Console: data safety form (no data collected), content rating, target audience (children: Families policy applies)

### Icons and splash
Placeholder art lives in `assets/` (generated by `scripts/make_icons.py`). Replace `assets/icon-only.png`,
`icon-foreground.png` and `splash.png` with the real mascot art, then run `npm run assets`.
Also replace `public/icons/*.png` (PWA icons).

---

## Mascot

The game uses the first of these that loads:

1. `public/models/valluvar.glb`, a rigged 3D model (see below);
2. `public/mascot/puppet/`, the Valluvar picture cut into body, arm and head that move on their own
   (the head follows the falling word, the open hand waves when you score);
3. `public/mascot/valluvar.webp`, the whole picture, animated in code;
4. a built-in Valluvar made of simple shapes.

To change the picture, replace `assets/mascot-source/valluvar.png` (full body, transparent background) and run
`python scripts/make_mascot.py` (needs Pillow, numpy and opencv-python). It also redoes the cuts; if a new picture
is posed differently, adjust the cut lines at the top of the script and check the result by looking at the parts turned.

### 3D model (optional)

| Requirement | Value |
|---|---|
| Format | glTF binary (`.glb`), textures embedded, no Draco / Meshopt / KTX2 compression |
| Origin | between the feet, on the ground |
| Facing | +Z (towards the camera), +Y up |
| Height | about **2.9 units** including the top knot; the game scales it by 0.8 |
| Catch line | falling words are caught 2.05 world units (about 2.55 model units) above the feet |
| Size | keep it small for low-end phones: aim for under 1 MB and 10k triangles |

Animation clips (names are not case sensitive):

| Clip | Plays | Length |
|---|---|---|
| `idle` | standing still (loops) | any |
| `walk` | moving (loops) | any |
| `happy` | correct word | stretched to 0.6 s |
| `oops` | wrong word | stretched to 0.8 s |
| `celebrate` | Kural complete | stretched to 1.5 s |

A missing clip falls back to `idle`. The **Graphics: Low** setting does not simplify a GLB model.

## Content

| File in `src/data/` | Holds |
|---|---|
| `corpus.json` | the text of all 1,330 Kurals (generated) |
| `chapters.json` | the 3 Paals, 9 Iyals and 133 Adhikarams (generated) |
| `kurals.json` | hand-written entries with meanings; each overrides its Kural |

To give a Kural a meaning or mark it checked, add it to `kurals.json` with `id`, `chapter`, `chapterEn`, `lines`,
`ta`, `en`, `life` and `verified`. To fix the text of a Kural that has no meaning yet, edit its line in
`corpus.json`. The files are checked when the app loads and by `npm test`.

To rebuild the generated files, download the datasets named at the top of `scripts/import-kurals.mjs` and run
`node scripts/import-kurals.mjs <folder>`. This overwrites hand edits in `corpus.json`.

**Sources:** Kural text from
[ashwingopalsamy/thirukkural-tamil-dataset](https://github.com/ashwingopalsamy/thirukkural-tamil-dataset) (CC0-1.0);
cross-check and chapter names from [tk120404/thirukkural](https://github.com/tk120404/thirukkural) (Apache-2.0,
see `THIRD_PARTY_NOTICES.md`). No commentary is included. `CONTENT_DIFFERENCES.md` lists where the two disagree.

⚠️ Only the 8 entries in `kurals.json` have meanings, and **nothing is verified yet**. Get a Tamil teacher to check
(see `CONTENT_REVIEW.md`) before a public release.

## Narration
Put recordings in `public/audio/kural-{id}.mp3` (`kural-1.mp3` … `kural-1330.mp3`). A recording plays by itself when
the Kural is completed, unless Sound is off. **Read aloud** replays it; without a recording the button uses the
device's Tamil voice, if one is installed. Use mono MP3 at 32–64 kbps. In the web version a recording is saved for
offline use after it has been heard once; the Android app contains all of them. The Android WebView has no speech engine, so **the Android app shows the button only for
Kurals that have an MP3**.

## Tuning difficulty
`src/core/levels.ts`: fall speed, spawn interval, words on screen, distractor words, how much of the Kural is
hidden (Level 1 shows all, Level 2 hides ~45%, Level 3 hides everything), peeks per run, scores and the combo
threshold. The rules themselves are in `src/core/rules.ts` and have unit tests.

## Graphics quality
**Auto** measures the frame rate for about 3 seconds at start; under 45 fps it drops to Low (pixel ratio 1, no
antialiasing, fewer mascot polygons). The system "reduce motion" setting removes camera shake and pop animations
and thins out particles.

## Progress
Stars, 💎 badges and settings are saved on the device (`localStorage`, key `valluvam:v1`). New fields get
defaults, so progress from earlier versions still loads. Every Adhikaram is open; inside one, a Kural unlocks after Level 1 of the one before it
is cleared. Levels 2 and 3 unlock in order. A 💎 is a Level 3 run with no mistakes and no peek.

## Next steps (suggested)
- Commission the rigged Valluvar GLB (see "Mascot model")
- Record Tamil narration for each Kural (see "Narration")
- Supabase sync for leaderboards / club-wise competitions
- Meanings for the remaining 1,322 Kurals, from a source whose permission is confirmed

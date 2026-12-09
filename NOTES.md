# Build notes (working state)
Done: server/content/nithin.js (540 lines, 190 {name}-templates), potato.js, argue.js. npm deps installed (express, socket.io, qrcode, puppeteer-core, socket.io-client). Chrome at /usr/bin/google-chrome.
Plan: server-authoritative async game scripts (server/games/*.js) + Room (rooms.js) + dialogue non-repeat; host /host renders scenes by view.key, phone / renders screens by view.screen. TIME_SCALE env for fast tests.
Voice candidates (ElevenLabs): Zane American GSvNDZsT0i8NKI79rH7K, Cypher Myb1gsDenT3mlMlj7vib, Ed 3IwIPyXc0WRkgKBE8KXP, Darby Skelm akUFCCWkjm1xGZbLWhMZ. account_get_usage needs user_read permission (card shown).
Blocked: reference photos in agent attachments are private to parent; need copies in /workspace/eitha-refs/.

## Character art (done, awaiting owner approval)
Generated (GenerateImage w/ refs in /workspace/eitha-refs) -> raw in /workspace/eitha-art/gen, chroma-keyed PNGs in public/assets/characters/{carly,emily,sophie}/{neutral,laugh,smug,shock,lose,win}.png and potato/{sit,bark,run,sneaky,wag,smug}.png.
Bases: carly_v3.jpg, emily_v3.jpg, sophie_v4.jpg, potato_sit.jpg. Sheet: /workspace/eitha-shots/character-sheet.png.
TODO: convert PNGs to webp for runtime; continue engine/games/client build.

## Progress log (Dec 9, 2026)
DONE (server): engine, 6 games, results, potato, dialogue. Sim passes 3p & 6p (test/sim.js). hostView now includes T. under.js: clue number is now 'clueN'.
DONE (TV client): public/host.html, css/{fonts,host,scenes}.css, js/{common,audio,characters,host}.js, js/scenes/{core,guilty,hell,money,sell,under,heist}.js. Fonts self-hosted in public/fonts (OFL). Music+SFX synthesized in audio.js (no licensed files).
  Renderer contract: Scenes['game.phase'](v,s,H) -> {html, nithin, potato, potatoPose, strip, chip(id), sk, update(root,v), after, enter}.
NEXT: phone client (public/index.html, css/phone.css, js/phone.js) -> puppeteer e2e (test/e2e.js) -> screenshots /workspace/eitha-shots -> visual iteration -> scripts/generate-voice.js, README, .gitignore, git commit, leave server on :3000.

## Progress Dec 9 (resumed session)
- FIXED: host.html had literal "<\/script>" tags (nothing loaded on TV) -> fixed.
- e2e: phones now each get their own browser context (shared localStorage made phone 2 rejoin as phone 1).
- e2e: re-shoots each TV phase up to 4x (latest state overwrites), verifies the phase didn't change; test/montage.py makes contact sheets.
- Guilty passes e2e (3p, T=0.25) with 0 console errors. Visual fixes: sealed evidence placeholders, cross-exam stand + placeholders, verdict re-layout, witness spot sizing, long-title auto shrink (.chip-title.l/.xl), smaller/lower Nithin bubble, vibrate gated on user activation, bigger tally lineup.
- NEXT: full 6-game 3p run (log /tmp/e2e-3p.log), fix, review shots per game, 6p run, generate-voice script, README, commit.

- 3p e2e ALL 6 GAMES PASS, 0 console errors (shots /workspace/eitha-shots/e2e-3p).
- More visual fixes: hell memory rune row + reaction crowd/eyes + lava climbers above lava; money alliance "NOBODY MATCHED" layout; under lineup bigger (narrow when truth panel), dossier clue font by length, bigger transcripts; heist escape van bigger.
- Added scripts/generate-voice.js (NOT run), README.md, package.json scripts, .gitignore. bot think-delay (THINK env) so phone shots show input screens.
- Running: 6p e2e on :3101 (log /tmp/e2e-6p.log), showcase 3p on :3102 T=0.6 (log /tmp/e2e-show.log, shots /workspace/eitha-shots/showcase).

## Final session (Dec 9, ~3 AM ET)
- 6p e2e: all 6 games pass, 0 errors (log /workspace/eitha-logs/e2e-6p.log, shots /workspace/eitha-shots/e2e-6p).
- 3p e2e re-run on final code: all 6 pass, 0 errors (shots /workspace/eitha-shots/e2e-3p-final). Slow showcase (T=0.6) shots: /workspace/eitha-shots/showcase.
- Fixes: Nithin bubble no longer covers lobby nameplates / podium / awards card (bubble sits above him: .bubble.lob, preset 'podium', {above:true}); Potato moved off the room code in the lobby; heist 3+ player tug text; 6p layouts (board.many, payout, prodgrid, lineup).
- Server left running on :3000 (TIME_SCALE=1). Log /workspace/eitha-logs/server-3000.log.
- Known gaps: no Nithin voice mp3s (bubbles only, by design for phase 1); real art swap-ins listed in README; no real-device test (Wake Lock, vibration, sleep/reconnect only simulated via reload); under.accuse bubble can cover one placard; music is procedural, not composed tracks.

## GitHub / Render prep (Dec 9, 10:40 AM ET)
- render.yaml added (web, node, plan free, npm install / npm start, healthCheckPath /healthz, TIME_SCALE=1, NODE_VERSION=24, PUBLIC_URL sync:false for later). Validated against Render's JSON schema (ajv, draft 2020).
- Server now binds 0.0.0.0. Join URL: PUBLIC_URL if set, else x-forwarded-proto + x-forwarded-host/host; https fallback for *.onrender.com hosts. Tested through a local reverse proxy mimicking Render: websocket + polling clients connect; joinUrl = https://eitha-eithas-box.onrender.com/?room=XXXX.
- .gitignore: raw art (png/jpg/psd/ai, refs folders). All committed art is WebP.
- GitHub: connected account is RafyTaf. The cursor-github MCP has no create-repository or push-file tool, and gh on the box is not logged in -> repo NOT created, NOT pushed.

## iOS Safari "problem repeatedly occurred" fix (Dec 9, ~12:30 PM ET)
- Could not reproduce in Chromium (no crash, heap ~2MB, no reload code anywhere: no location.reload, no service worker). WebKit can't run on this box (missing system libs), so the cause is inferred from what is heavy for iOS.
- Changes: phone/TV avatar variants (.s 240px / .m 500px) chosen by display size (EE.avatarSrc(key, expr, w)); no more preloading of all 26 avatars + 8 backgrounds (lazy, idle, only players in the room); menu cabinets use bg/thumb; Latin-subset .woff fonts (1.58MB -> 0.36MB); html.lite (iOS/small touch) removes Ken Burns bg, rotating mix-blend beams, 260px inset vignette, scanlines, drop-shadow filters, backdrop-filter, 40->8 particles; Potato uses .m poses; crash-loop guard (3 loads in 90s in one tab => html.safe: no animation, no bg images/particles/confetti, no wake lock); static caching: assets/fonts 7d, code no-cache.
- scripts/make-variants.py regenerates variants after art swaps. test/mem.js measures weight/decoded MB in iPhone emulation; test/guard.js checks lite/safe switching.
- e2e 3p all 6 games pass, 0 errors (shots /workspace/eitha-shots/e2e-3p-fix).

## Phase 4 - "still crashing on /host" (iOS WebContent crash)
**Not reproduced.** Real WebKit (Playwright WPE build, Safari-class engine) now runs on the box (libs unpacked from Debian debs in /workspace/eitha-logs/debs; see /workspace/eitha-logs/pw/host.js). The TV page, iPhone-13-landscape emulation, ran lite mode through a full 3-player e2e (guilty, hell, money, sell...) with no crash, no reload, no console errors, a single websocket and one navigation. WPE is not iOS (no per-tab jetsam limit), so the crash is still unproven; hardening below targets what iOS can do that the box cannot.
Audit: no loops (one socket, no AudioContext loop - Audio2.init guarded, no speechSynthesis, no video, no wake lock on /host, confetti canvas one-shot 1920x1080 -> half-res in lite). Decoded images on /host lobby ~15 MB. Remaining suspects: WebAudio init on iOS, compositing of the scaled 1920x1080 stage, unknown iOS-only bug.
Changes:
- Guard v2 (scripts/guard.src.js, inlined by scripts/inject-guard.js into host.html + index.html, first thing in <head>): persists in localStorage (+sessionStorage +cookie fallback), writes run=1 BEFORE any CSS/JS, clears on pagehide/hidden or after 5 min alive. A boot that finds run=1 = previous load crashed. Ladder: lite (iOS/iPadOS/small touch/smart-TV UA/<=2GB) -> safe after crash #1 (no animation/bg fx/particles/confetti/preload) -> min after crash #2 on iOS (#3 elsewhere) (no bg art, no confetti, no Audio init, system fonts). Level is sticky for 20 min. Stage markers (scripts-loaded, splash-tap, audio-init, audio-done, scene:<id>) are stored, and the page shows a small banner "crashed (at: <stage>)" so we learn where it dies.
- URL overrides: ?safe=1, ?safe=2 (or ?min=1), ?lite=1, ?full=1 (forces full, clears sticky).
- Lite: confetti canvas half-res; avatar tier picked from the on-screen size of the scaled stage.
- test/e2e-wk.js = TV in real WebKit (TVDEV='iPhone 13 landscape', TVQ='&safe=2'), phones in Chromium. test/guard.js = guard levels.

## Phase 5 - iPhone safe-mode splash tap did nothing
Cause (from code): safe/min mode CSS is html.safe *{animation:none!important}; the splash only disappears via #splash.gone{animation:fadeOut ... forwards}, so in safe mode the splash stayed on screen forever even though start() ran. Fix: #splash.gone also sets opacity:0/visibility:hidden/pointer-events:none; start() sets display:none inline; listens to pointerup/touchend/click on the splash + keydown; start() wrapped in try/catch (audio, fullscreen on iPhone can throw) and idempotent; visible TAP TO START button; wording "TAP OR PRESS ANY KEY" on touch devices. Crash banner now only shows when a crash was actually recorded; ?sim=crash simulates a crash (guard testing).

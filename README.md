# Eitha Eitha's Box

An adult, Jackbox-style party game for 3 to 8 players (built around 3). The TV runs the show and plays all the audio. Phones are the controllers.

Your host is **Nithin**, a rude retro TV. Your co-host is **Potato**, a dog who steals points.

## Run it

```bash
npm install
npm start                 # http://localhost:3000
```

- **TV:** open `http://<this-machine>:3000/host` full screen at 1920x1080. Click once to enable sound.
- **Phones:** scan the QR code on the TV, or open `http://<this-machine>:3000/` and type the 4-letter room code.
- The first player to join is the VIP. The VIP starts the game and picks what to play from the phone. The TV can also click.

### Environment variables

| var | default | meaning |
| --- | --- | --- |
| `PORT` | 3000 | HTTP port |
| `PUBLIC_URL` | request host | URL inside the QR code, e.g. `https://box.example.com` |
| `TIME_SCALE` | 1 | multiplies every timer (tests use 0.25) |
| `MIN_PLAYERS` | 3 | minimum players before START |

`/host?nofs` skips the fullscreen request.

## Tests

```bash
npm run sim                                   # socket-level bots, every game
PORT=3101 TIME_SCALE=0.25 node server/index.js &
URL=http://localhost:3101 npm run e2e         # headless Chrome: TV + 3 phones, all 6 games
URL=http://localhost:3101 node test/e2e.js 6  # 6 players
```

- The e2e writes screenshots and `report.txt` to `/workspace/eitha-shots/e2e-<N>p/`.
- `python3 test/montage.py out.png 2 800 a.png b.png ...` builds contact sheets.
- Puppeteer needs Chrome at `/usr/bin/google-chrome`.

## The six games

1. **Guilty as Fuck**: courtroom. Each case has an accused, a prosecutor, a defense, and witnesses. The case runs through evidence, a surprise witness, cross-examination, a plot twist, the jury's laugh vote, and the verdict.
2. **Nithin's House of Hell**: four rooms of trivia, button mashing, memory, reaction, and a hot seat. Players lose souls, sabotage each other, and atone.
3. **Financially Irresponsible**: blind auctions, a stock market, alliances, and an appraisal. Players can take loans.
4. **Sell Me This Shit**: players draw an invention on their phones, pitch it, invest in each other, and see how the market reacts.
5. **Undercover Bitch**: secret words, an undercover agent, clues, interrogation, and an accusation lineup.
6. **Potato's Heist**: secret roles, a plan, security, a vault and a tug-of-war, a betrayal, a getaway race, and the payout.

Every game ends with a tally, Potato's surprise bonus, animated podiums, Nithin's roasts, an awards ceremony, and a choice of Rematch, Pick Another Game, or Main Menu.

## Where art and voice go

- **Character art:** `public/assets/characters/<carly|emily|sophie>/<neutral|laugh|smug|shock|lose|win>.webp`
  - Potato poses go in `public/assets/characters/potato/<sit|bark|run|sneaky|wag|smug>.webp`.
  - Generic avatars go in `public/assets/characters/generic/g1..g8.webp`.
  - Keep the same file names to swap in new art, then run python3 scripts/make-variants.py to rebuild the small .s/.m variants and menu thumbnails that phones use.
- **Backgrounds:** `public/assets/bg/<lobby|guilty|hell|money|sell|under|heist|results>.webp` (1920x1080).
- **Nithin's voice:** `public/audio/nithin/<lineId>.mp3`.
  - Name-specific variants are named `<lineId>__carly.mp3` (or `__emily` / `__sophie`).
  - Argument lines are named `argue_<i>_<j>.mp3`.
  - The server rescans that folder every 30 seconds. A line with no file shows as a speech bubble, and a mouth flap stands in for the voice.
  - Generate the files with `ELEVENLABS_API_KEY=... VOICE_ID=... node scripts/generate-voice.js`. Add `--dry-run` first to see the count. It skips files that already exist.
- **Music and SFX** are synthesized live in `public/js/audio.js` (Web Audio), so there are no files to license.
- **Fonts** are self-hosted in `public/fonts` (SIL Open Font License).
- **Dialogue content:**
  - Nithin's lines: `server/content/nithin.js`
  - Potato's lines: `potato.js`
  - Arguments: `argue.js`
  - Game prompts: `server/content/*.js`

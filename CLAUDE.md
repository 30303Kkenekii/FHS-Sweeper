# CLAUDE.md: Nova (game hub) with Sweepverse (Minesweeper, formerly School Sweeper), Boxed In, Gridpaint and Skyhook

Handoff notes for a new Claude session. No secrets are in this file. The Firebase web config lives in `index.html` as `const FIREBASE_CONFIG`.

## Standing rules from the owner (Fisher)

- **Always give the full code** (the whole file), never snippets or "replace this block" edits.
- **Never remove `const FIREBASE_CONFIG` from `index.html`.** Check that it still appears exactly once before delivering.
- He is not comfortable with the terminal. Any instructions must be copy-paste simple and in plain words.
- Delivered motion and UI follow the `/animate` rules: ease-out `cubic-bezier(.23,1,.32,1)`, transform/opacity only, `prefers-reduced-motion` gating, hover gating (`@media (hover:hover) and (pointer:fine)`), UI motion under 300 ms.
- The `design-taste-frontend` skill is for company websites, not this game or its admin tools. Say its gate did not run in final reports.
- Final reports: short, plain language, say what was and wasn't tested.

## What it is

**Sweepverse** (renamed from School Sweeper on 2026-12-22): an infinite, multiplayer Minesweeper built for Fisher's school, also played by a few of his friends from other districts (about a few hundred schoolmates, many playing at once). Everyone shares one huge board and digs together. It has accounts, a leaderboard, chat, an admin panel, and a large number of game modes and progression systems. It is **one self-contained `index.html` (about 6,200 lines)** hosted on **GitHub Pages** (repo `FHS-Sweeper`, GitHub user `30303Kkenekii`) with **Firebase** (Realtime Database and Auth) as the backend. The admin account is `realfish`.

## Decision: stay on Firebase (2026-12-17)

We built a full self-hosted edition (own Node server on his CasaOS PC, with server-side anti-cheat and an "updater" web page for dropping zips). Fisher weighed it and **chose to stay on Firebase**. The self-hosted kit (`sweeper-kit.zip`, folder `/home/claude/srv`, version 2.1.0) is **shelved, not deployed**. Why: self-hosting gives no real performance gain (his home upload and PC uptime are the limit), and it adds maintenance and security work. Its only real benefit is anti-cheat, because Firebase cannot hide the mine map from the page. Do not push him back toward self-hosting unless cheating becomes a real problem. The offer still open: tighten `database-rules.json` for cheap protection (below).

## How the game is built

### Files
- `index.html`: the Nova hub and the whole of Sweepverse. One classic (non-module) script, CSS inline. Firebase v8-style API is loaded from gstatic script tags.
- `boxedin.html`, `gridpaint.html`: the other two Nova games, each one page with its own inline CSS and script (IIFE, nothing left on `window`).
- `skyhook.html` + `skyhook.js` (its game engine, no drawing or network): the fourth Nova game.
- `nova.js` + `nova.css`: shared by the game pages (not index.html): Firebase start (its own copy of the config), the logged-in account (login itself happens on the Nova page in index.html; Firebase Auth carries over on the same site), Nova XP (`acct/<uid>`), the theme handed over by index.html in localStorage `msThemeCss`, the top bar, toasts, `celebrate`, sounds (respects `msMuted`). Games call `novaKit(title)` once. `NOVA_ICONS`/`novaNeed` exist in both index.html and nova.js: change both together.
- `lapse.js`: the timelapse player (index.html and gridpaint.html).
- `shared.js`: loaded by every page (before Firebase): `window.NOVA_SHARE` = {isBad(text, extraWords) (the chat word filter, moved out of index.html), PENS (Boxed In), INKS (Gridpaint)}. The Locker on the Nova page reads PENS/INKS, so change them only there.
- **Auto-update (2026-12-22)**: `tools/stamp.py` hashes the site files and writes the build id into `version.json`, a `<meta name="nova-build">` on each page and `?b=<id>` on `shared.js`/`nova.js`/`nova.css` (cache busting). **Run `python3 tools/stamp.py` after changing any page or shared file**; the GitHub check fails otherwise (`--check`). `shared.js` fetches `version.json` (no-store) 4 s after load, every 2 min and when the tab becomes visible; on a new id it reloads right away if the tab is hidden, else shows a bar with a 15 s countdown and "Update now". `NOVA_SHARE.hold(true/false)` delays it (max 10 min): Boxed In ranked matches, Gridpaint daily/quick once the timer starts, Sweepverse duels. A reload that still gets the old page won't retry for 3 min (no loops). Pages opened from `file://` skip the check.
- **Rules deploy (2026-12-22)**: `.github/workflows/rules.yml` + `firebase.json` send `database-rules.json` to Firebase with `firebase-tools deploy --only database` on every push to main that changes it (or by hand: workflow_dispatch). It uses the repo secret `FIREBASE_SERVICE_ACCOUNT` (the whole service account key JSON), **added by Fisher on 2026-12-22; the first run deployed successfully**. So rule changes now go live by merging: Fisher no longer pastes rules. (Without the secret the job would only warn.) Once the secret exists, the repo file is the source of truth: edits made only in the Firebase console get overwritten.
- `.github/workflows/check.yml`: config count in index.html, `node --check` on every inline script of the three pages, nova.js and shared.js, rules JSON parses.
- Firebase rules live in `database-rules.json` and are sent to Firebase automatically by `.github/workflows/rules.yml` when a merge to main changes them (see Rules deploy). Older notes below that say "Fisher must paste the new database-rules.json" are history: that's automatic now.
- Old build reference: `/home/claude/work2/p/out22i.html` (latest Firebase `index.html`). Patches were applied as small Python scripts (`t*.py`, `wire.js`) in `/home/claude/work2/p/`.
- Self-hosted edition (shelved): `/home/claude/srv` (server, anticheat, tests) and `/home/claude/kit` (updater app + kit). Its `public/index.html` equals the Firebase build except the three gstatic script tags (replaced with `fb.js`), the loader fetch, and the anti-cheat wiring.

### Board and cells
- Cells are keys like `"x_y"`. Values: OPEN = 1, BOOM = 3, flag = 10 + flagId.
- The mine map is **computed on the client** from a hash of the coordinates and a public `SEED` (density `DENSITY = 0.16`). Nothing mine-related is stored in Firebase. Numbers are counted by hashing neighbours. This keeps the database tiny and makes digging instant.
- Safe zone around the middle: `|x-MID|<4 && |y-MID|<4`, with `MID = SIZE>>1`.
- Dig is a flood-fill on the client, writing the opened cells in a batch.

### Boards (Firebase paths and sizes)
| Path | Board | Size |
|---|---|---|
| `easy1` | easy | 100 |
| `medium1` | medium | 250 |
| `board2` | main/hard | 500 |
| `cyc/easy-<n>`, `cyc/medium-<n>` | numbered easy/medium boards (#1 is still `easy1`/`medium1`; seed = base + n·7919) | 100 / 250 |
| `daily/<YYYY-MM-DD>` | daily puzzle | 60 |
| `ability/<year>-W<week>` | weekly ability board | 500 |
| `ability/c<n>` | ability cycles | min(1500, 500+100(n-1)) |
| `duel/m/<matchId>` | duels (1v1, FFA, 2v2) | 25 (1v1), 25+6(players-2) for FFA, 37 for 2v2 |

Each board node has `cells`, `players`, `owners` (who opened a cell, for territory colour) and `cursors`.

### Other top-level Firebase paths
`chat/<room>/<msg>`, `presence/<uid>`, `names/<uid>`, `banned/<uid>`, `admins`, `requests`, `learners`, `mutes`, `words` (chat filter), `abwipe` and `abcycle` (ability-board reset and cycle control), `abhist`, `mapcycle/<easy|medium>` ({n,t,by,bn}: the current numbered board), `maphist/<map>/<n>` (who finished it, top 3), `duel/q` (queue), `duel/lobby`, `duel/m/<id>`, `goal/<day>/tiles` (School Goal counter), `bugs/<id>` (bug reports, admin-only read), `bugt/<uid>` (last report time).

### Rules model (`database-rules.json`)
- Reads are mostly public. Writes need `auth != null` and the user not in `banned`.
- Admin-only writes check `auth.token.email === 'realfish@sweeper.example'`. (Accounts are made with fake emails at `@sweeper.example`; players pick a username and password, there is no real email.)
- Per-player data is limited to the player's own uid. Cell writes are write-once style (`!data.exists()`) for most boards.
- The rules do **not** limit score growth or verify ability/rebirth/Glory values.

### How multiplayer works
- Everyone listens to the board's `cells` with child listeners (`child_added`/`child_changed`) and applies changes to a local map, so opens and flags appear live for all players.
- Writes are batched (multi-path `update`). Clients are optimistic: they apply locally, then write.
- `players/<uid>` holds score, flags, booms, tiles, rebirth, Glory, lifetime stats, and ability state. The leaderboard is read from there.
- `cursors/<uid>` show where other people are looking. `presence/<uid>` plus `.info/connected` drive the online list.
- Chat is `chat/<room>` push-ids with a client-side word filter (`words`) and admin mutes.
- Duels: players enter `duel/q` or `duel/lobby`; a host creates `duel/m/<id>` and each match has its own small board.
- Time sync uses `.info/serverTimeOffset`.

## Features done

- Boards: easy, medium, main, daily, weekly ability, duels (1v1, FFA, 2v2), flags with cosmetic ids, territory colours.
- Progression: score, rebirth, Glory, themes, cosmetics, achievements.
- Ability Minesweeper: 32 abilities and ultimates (bomb, laser, scan, sweep, aegis, surge, drone, storm, jackpot, rewind, beacon, frenzy, meteor, sense, echo, harvest, gambit and others), upgrade builds, a rush/streak-style tier effect, QTE and a gambling UI, intro fixes. The last `/animate` request asked for roughly 30 more upgrades, ultimates and cosmetics plus a big visual pass ("make it its own game"). Check whether that was fully delivered before assuming it is.
- Social: chat with word filter, mutes, bans, a news page, leaderboards.
- Admin tools for `realfish`: ban, mute, wipe/reset the ability board, cycle control, requests approval.
- Mercy rule: with a 6+ flag streak, mistakes give no strike or lockout.
- OVERHAUL update (news: Dec 19, 2026, "Overhaul Day"; all four OVERHAUL posts share that date): daily quests (3/day, one free swap), day streaks, the Overhaul Pass (endless levels from XP; rewards are 7 themes and 14 titles). Code is the `// ===== OVERHAUL` section; state saves to localStorage `msOV_<uid>` and `board2/players/<uid>/ov` (no rule changes needed). `hud()` now skips rebuilding the Top scores box and stats line when nothing changed. Fixed duplicate theme keys (`aurora2`, `sunset2`).
- OVERHAUL 2: Arcade (classic Beginner/Intermediate/Expert + 90 s Blitz, own canvas `#arc-cv`, bests in `ov.arc`, leaderboard read from `board2/players/*/ov`), coins (`ov.coins`) and the Shop tab (16 name badges shown via `badgeOf()` in `withTitle`, saved as `players/<uid>/badge` on each board; Streak Freeze; XP Booster; 4 coin themes), live events (every 2 h from 8:00 to 22:00 local, 20 min, `evAt()`; points only on easy/medium/hard/daily), treasures (`trAt()`, about 1 in 230 safe squares, paid only after the board accepts the dig), toasts (`toast()`). Arcade rewards are capped per day (300 coins, 500 XP). `ov` is pushed to Firebase at most every 20 s.
- OVERHAUL 3: numbered easy/medium maps (`MC_ON`, `MC_N`, `mcMap()`, `fireMapCycle()`, `mapOver()`, `mcPay()`; the loader fetches `mapcycle.json` before start, cached in localStorage `msMapCyc`; stats on numbered boards also go to `board2/players/<uid>/lifetimeMaps`; `loadOthers` only reads the first boards in `BASE_MAPS`). Ability points count toward totals through `abCredit()` (x/10 up to 50k, then log); (the `ov.legA` grandfather was removed in OVERHAUL 4). News tabs group same-day entries (`NEWS_DAYS`). Event banner is a `.panel` window. Theme effects: `THEME_FX` particles plus a `#tfx::before` glow per theme (off in LQ and reduced motion). Daily Arcade (mode `d`, one scored try, `ov.arc.d/dk/dt`), player profiles (`openProfile()`), 12 more badges, 5 titles, quest `adaily`. **Fisher must paste the new `database-rules.json` (adds `cyc`, `mapcycle`, `maphist`) or easy/medium stay on #1.**
- OVERHAUL 4: **Daily numbers** (`DAILY_EPOCH` = Dec 1 2026 is Daily #1; `dailyNo()`, `mapLabel("daily")`). **Relock**: themes now check `themeOk()` against today's totals; `themeCheck()` (run at login) moves a locked theme back to Classic with a toast. Theme buttons show ✨ for themes in `THEME_FX`. **Houses** (`HOUSES`: Blaze, Tide, Grove, Volt; `ov.house`, one switch per 7 days, written as `players/<uid>/house` on each board): House Cup per map in `#cupbox` (tiles by house from the players list), the leading house gets x1.25 pass XP (`houseLeads()` in `ovXpMult`). Picker `houseAsk()` once a day, Quests -> House tab. **School Goal**: shared counter `goal/<YYYY-MM-DD>/tiles` (`goalAdd`/`goalPush` batch every 15 s, max +5000 per write); tiers 20k/50k/100k pay coins and XP if you opened 50+ that day (`ov.gd/gm/gp/gg`). **Tools**: Probe and Radar bought in the Shop (`ov.tl`, max 20 each), `toolsMenu()`, `useTool()`, drawn by `drawTools()` (only on easy/medium/hard/daily, never ability or duels; only the player sees them). New quest `house`, 5 titles. **Fisher must paste the new `database-rules.json` (adds `goal`) or the School Goal only counts locally.**
- Tool prices (2026-12-19): Probe 60 coins, Radar 100.
- Bug reports (2026-12-19): players press 🐞 Report a bug (top of the News page, or the Account page) and write `bugs/<pushId>` = {uid, name, text, t, map, scr, ua, v, err} together with `bugt/<uid>` (both server timestamps) in one `update`. Rules: only the admin reads `bugs`; one report a minute per player; every field length-checked; no extra fields. The admin sees and deletes them from Players -> 🐞 Bug reports; the Players button gets a red dot while reports are waiting. `lastErr` holds the last page error and is sent as `err`. **Fisher must paste the new `database-rules.json` (adds `bugs`, `bugt`) or reports fail to send.**
- News dates: everything from Overhaul Day is one post, "THE OVERHAUL" (Dec 19, 2026); older posts run back to Dec 9, two or three per day; `Earlier` stays last. Same-date posts share one tab, labelled with their names joined by " · ".
- Anti-cheat (2026-12-19), four layers:
  1. **Locked code**: the loader runs main-src inside `(function () { ... })()`, so nothing in the game is reachable from the console (`isMine`, `OV`, `act`, `players`, `ref` are all undefined there). Stops copy-paste cheat scripts. Tests that reach into the game use a copy with the wrap removed (replace the loader's wrapped `s.textContent` with `s.textContent = src;`).
  2. **Fair-play check on every honest screen**: `fairWhy(p)` / `fair(p)` (hoisted; `var fairAt/fairN`, `var cellsReady` set by a `cells` `once("value")`). On non-ability, non-duel maps a player is hidden from Top scores, the 📊 leaderboard (with "N hidden" in the totals) and the House Cup when: score > 40·tiles + 150·flags + 10000, tiles > 1.1·open squares + 200, flags > 1.1·flag squares + 100, or non-numbers. Arcade hides times faster than `ARC_REAL` (b 0.5 s, i 5 s, e 20 s, d 5 s) and Blitz over 1500.
  3. **Rules**: `owners/$cell` must be your uid AND the cell must exist (no fake territory), with `.indexOn: ".value"` on owners (easy1, medium1, board2, daily, ability, cyc). School Goal is per-player: `goal/<day>/u/<uid>` (own counter, only up, max `GOAL_CAP` = 5000); the total is the old frozen `goal/<day>/tiles` plus the sum of `u`.
  4. **Admin 🕵️ Cheat check** (Players page): board scan for impossible squares (a mine saved as opened, or a flag on a safe square; owners says who), the player list with ⚠ (impossible) and 🎯 (never missed in 1500+ squares), Count real squares (owners query vs claimed), Erase stats on this map, Ban (`removeAccount`).
  Still possible: x-ray and bots for someone who digs the formula out of the page source and writes to Firebase by hand, coins/XP/badges (only on their own account), and moderate fakes under the limits (find them with Count real squares).
- Nova hub and Sweepverse (2026-12-22): the hub is **Nova**; the Minesweeper game is **Sweepverse**. `#hub` (a `.page` at z-index 6) is the front page on a fresh visit (no `?map=` and no `msAuto`); `#hub-open` ("✦ Nova: all games") on the Account card brings it back; `document.title` switches between Nova and Sweepverse. `#hub-acct` (built by `hubAcct()`) has login/new account (uses `signIn(name, pass, make, pass2)`), and when logged in: Nova Level bar, 🎨 Themes, 🙂 Icon, ⭐ Rewards (`hubPanel()`), Log out (clicks `#signout`). `#hub-ms` Play joins straight in when already logged in. Add a future game as a new `.hub-game` card.
  - **Nova Levels** (`NV` = {xp, ic}; localStorage `msNova_<uid>`, Firebase `acct/<uid>` = {xp, ic, t}, pushed at most every 20 s by `novaSave`). `novaXp(n)` is called from `ovGive`, so all Sweepverse pass XP counts; first load seeds from `board2/players/<uid>/ov/xp`. Curve `novaNeed(l)` = 400 + 50·min(l-1, 40). Rewards: `NOVA_ICONS` (20 icons, `var` for TDZ) and 6 themes with `nv` level (nova 4, nebula 8, starfall 12, eclipse 18, prism 24, supernova 35). The icon is saved as `players/<uid>/nv` on each board and shown by `novaIcon()` in `withTitle` and profiles. `themeOk` also checks `novaLv()`; `themeCheck` caches unlocked themes in `msThOk_<uid>` so the hub picker (`hubThemeOk`) knows them before joining.
  - Each game keeps its own coins, pass, quests and house; only Nova Levels, icons and themes are shared. **Fisher must paste the new `database-rules.json` (adds `acct`: public read, own write, xp only goes up, max 1e8, `ic` -1..99, `t` = now, admin can lower or delete) or Nova Levels only save on the device.** Rules tested on the emulator (16 checks).
  - The School Goal is called the **Community Goal** in all text (data paths unchanged); the titles "School Legend" and "Pillar of the School" kept their names. The repo name, web address and Firebase project (`infinite-minesweeper-fhs`) stay the same.
- Boxed In (2026-12-22, `boxedin.html`): 1v1 dots and boxes. Lines are numbered horizontals first (`(n+1)·n`), then verticals. Ranked: single wait slot `bx/wait` (transaction: take whoever is waiting under 40 s, else wait there), the matcher writes `bx/m/<id>` {a, b (matcher), names, ratings, pens, icons, s = first mover, n = 5, t} and `bx/p/<other>` = id in one update; both write `ok/<uid>`; moves are pushes `mv/<push>` = {l, u, t}; every client replays all moves in key order and ignores illegal ones, so a bad move can't change the board. 30 s turns (`TURN_MS`): when your time runs out a Normal-bot line is drawn for you; if the opponent is 12 s past their time you write `end` {w, why: time}; no `ok` from them in 25 s ends it as `noshow` (no rating change); resign writes `end`. Each player updates only their own Elo (K 32, start 1000, min 100) in `bx/pl/<uid>` {n, r, w, l, p, ic, t}; tiers Bronze/Silver 1100/Gold 1250/Platinum 1400/Diamond 1550/Nova 1700. Practice: bots Easy/Normal/Hard (`botMove`; Hard gives away the fewest boxes), sizes 3/5/7, no rating. Pens (own cosmetic) unlock by ranked wins + Normal/Hard bot wins. Nova XP: ranked win 80 / loss 30, practice 15/30/50 per bot win, 10 per loss, practice capped at 300 a day. A reload during a match resumes it (`bxCur`). Local stats `bxS_<uid>`.
- Gridpaint (2026-12-22, `gridpaint.html`): picture logic puzzles (rows/columns give runs). `lineSolve` (dynamic programming per line) + `solveGrid`; `makePuzzle` reveals squares (`given`) until logic alone solves it, so no guessing is ever needed (checked: every daily picture and the first 12 murals). Daily #n (same epoch as Sweepverse) cycles the 14 hand-drawn 15×15 `ART` pictures, mirrored every other round; one scored try; +10 s per wrong square; times at `gp/d/<day>/<uid>` {ms ≥ 15 s, n, ic, t}, write-once. Quick: random 10×10 `emblem()` (mirror-symmetric blobs), best time local. Mural #n (`gp/mn`, missing = 1): 25×25 emblem from seed 424242 + n·7919, everyone paints the same one; painted squares `gp/mu/<n>/c/<i>` = 1 (write-once; clients ignore squares that aren't in the picture), per-player counts `gp/mu/<n>/u/<uid>`, batched (20 squares or on leaving). The client that paints the last square writes `gp/mu/<n>/d` {t, by, bn} and `gp/mn` = n+1 together (rule: only +1 and only when that mural's `d` exists); others back it up after 8 s. Wrong square on the mural = 2 s pause. Presence `gp/on/<uid>`. Gallery redraws finished murals from their seed. Own progress `gpS_<uid>`: rank by squares painted (Doodler → Legend) unlocks ink colors. Nova XP: mural 2 per square + 100 when a mural you painted 10+ squares of finishes, daily 80, quick 25 (10 a day).
- Tidier Sweepverse (2026-12-22): the bottom bar keeps Start, Leaderboard, Chat, Quests (+ Zoom on desktop, and Find/Tools/Abilities when they apply) and a ☰ More menu (`#more`, `moreSet()`: Arcade, Players, News, Sound, Quality, Account, ✦ All games). `#flag` is hidden (the big `#swap` button does the same). The More button shows a red dot when a button inside has `.fresh`. The menu is a transition (opacity + scale .96, 180 ms, origin at the button).
- Nova lobby (2026-12-22): the hub (`#hub`) is a header (logo + compact account box `#hub-acct`), live game cards (`#hl-ms/#hl-bx/#hl-gp` lines from presence counts and `gp/mn`; no tagline or blurbs, on purpose: Fisher asked for no generic one-liners) and a tabbed side panel (`hubTabSet`): **Crew** (`hubCrew`: everyone online with what they're doing via `crewWhat(tab)`, then "Lately" from `presence/<uid>/last`; tap opens `openProfile`), **Chat** (the Sweepverse `#chat` node is moved into the pane with class `in-hub`, Global room only; `chatHome()` puts it back when leaving the tab or hub), **News** (the `#news-list` node moved into the pane; opening it stores `msNews`; the News tab is the default while unseen; the old `#news-page` and News button are gone and news no longer pops up after joining), **Locker** (`lockerPane`, `hubSub`: theme, Nova icon, Boxed In pen in `bxS_<uid>.pen`, Gridpaint ink in `gpS_<uid>.ink`, level road). `index.html#locker` opens the hub on the Locker (the games link there from their pen/ink swatch). The ✦ All games button has a red dot while news is unseen.
  - Presence now starts at login (not at join): tab `map` is `"nova"` while the hub shows, the Sweepverse map key otherwise (`hubShow`/`hubLeave`). Boxed In and Gridpaint write the same tab shape through `N.status(st, extra)` in nova.js: `map: "bx"` with st `h` home, `q` queue, `m` match (`w` opponent name), `p` practice (`b` bot level); `map: "gp"` with `h`, `mu` (`n` mural), `d` (`n` daily), `qk`. No rule change was needed (presence and chat rules already allow it).
  - Chat everywhere: nova.js adds a 💬 drawer (Global room, same filter via NOVA_SHARE, `words`, `mutes`, 3 s limit, no emails/phones, respects `msHidden`, red dot on new messages). Sweepverse's `sendChat` now needs only a login, not a joined board.
  - The Players page in Sweepverse is admin-only now (☰ More → 👑 Admin, hidden for everyone else).
  - Game polish: Boxed In score bump on a won box, "Box! Go again" (`g.chain`), search timer; Gridpaint row/column highlight (`hlAt`, no motion) and auto-✕ on finished lines (`lineCheck`). Pen/Ink tabs left the games (Locker instead).
  - Tested: offline hub on desktop and phone, the older Sweepverse tests, and on the emulator a third player on the Nova page saw "Boxed In · vs Bob" and "Gridpaint · Mural #1" live, with chat both ways between Boxed In and the lobby.
- Locker, Helpers, Feedback (2026-12-22): the **Locker** is its own page (`#lk-page`, `lockerOpen/lockerDraw`, tabs nova/sv/bx/gp/sk). Sweepverse's real pickers (`#colors`, `#flags`, `fxBox`, `#achievements`) are moved in by `lkBorrow` and put back by `lkReturn`; a badge picked before Sweepverse loads waits in `msBadgeWant`. The Crew tab is now called **Online** (Fisher disliked "crew"). **Helpers switch** `#abh-bots` (`abBotsOff`, `msBotsOff`) on the ability map stops companion drones, auto flag/bomb/curl/storm/ult, Drone Link and Singularity (a player asked for it). **Feedback** (`openBug(kind)`, `FB_KINDS` bug/idea/concern, saved in `bugs/<id>` with `k`), admin Inbox button on the Nova page, `index.html#feedback` opened by the 💡 in nova.js.
- **Skyhook** (2026-12-22, `skyhook.html` + `skyhook.js`): original one-button 2-a-side basketball (Fisher asked for something like Basket Random: keep it our own design, name and art). Press = hop the way the robot leans + swing the arm, release = throw. First to 5 or ahead at 2:00, then next point wins; 2 points from your own half; `CARDS` change the rules after points.
  - **Engine**: `SKY.Match(seed, {ctl, bots, out})` is a pure function of seed + presses; the state is one Float64Array. It must stay deterministic: only + - * / and Math.sqrt/floor/min/max/abs/imul, never Math.sin/random (use `sn`, `cs`, `rnd`). Bots (levels 1-3) run inside the engine. **Any change to the engine changes the outcome of matches in progress**, which is why ranked holds updates.
  - **Online**: only presses travel (`sk/m/<id>/ev/<seat>/<push>` = {f, d, t}); every screen runs `SKY.clean` on them (a press can't be more than `LATE` = 60 frames older than its server time) and `Match.replace` rewinds. t0 = match t + 3.5 s. A result counts 1.5 s after the end so late presses can't change it. `hb/<seat>` every 4 s; ranked: 13 s silent = `end` {w, why left/noshow/resign} (rules check that it's true); 2v2: `out/<seat>` and a bot plays on. Reload resumes (`skCur`); if the match ended while you were away your loss is applied on return.
  - Modes: ranked 1v1 (`sk/wait`, `sk/p`, like Boxed In), bots, same computer (1v1 unranked, 2v2 up to 4 people on Q V P ↑, and **1v1 ranked where Player 2 signs in** through `N.player2` = a second Firebase app "p2" with no saved login; each rating is written with its owner's login; 5 per pair per day), 2v2 online rooms (`sk/r/<code>`, open room in `sk/open`, unranked).
  - `sk/pl/<uid>` {n, r, w, l, k, i, t}: rules allow at most 40 points and one game per write, 20 s apart. Local stats `skS_<uid>` (kit, ball). Cosmetics `KITS`, `BALLS` in shared.js. XP: ranked 80/30; everything else shares 300 a day.
  - Tested: 68 rules checks; 60 simulated matches with late presses end identically; real browsers on the emulator for ranked, reload, quitting, Player 2 sign-in, private and open rooms.
- **Skyhook 2, timelapses, news by game (2026-12-24)**. Where this differs from the Skyhook entry above, this is right:
  - **Shooting**: hold = hop and raise the arm, release = throw. `throwV` solves an arc into the hoop and timing bends it: arm 70%+ up near the top of the hop goes in, early falls short, late goes long, past 480 px it must be the exact top. `aim(s,i)` gives the dotted preview (yellow = on).
  - **Modifiers**: 22 in `CARDS` (index 0 = none). After 3 total points two can stack (`CARD2`). `setup.mods` 0 on, 1 off, 2 chaos (always two); `setup.pool` = allowed card indexes (bots and same computer only). Private rooms carry the mode as `o` in the match.
  - **`SKY.VER`** (2) is saved as `v` in the queue entry and match, so screens with different engines never play each other. **Raise it whenever the engine's results change.**
  - Look: `FOLK` players in jerseys (Locker calls it Jersey), 5 courts (`SCENES`), self-hosted Barlow Condensed in `fonts/`, synthesized sounds. Still parts are painted once and reused (background, crowd strips) for speed.
  - Fixed: when a player left a 2v2, the bot could take over one frame apart on different screens (`s[F] > setup.out[k]`).
  - **`lapse.js`** (shared): `NOVA_SHARE.lapse({...})` is the player, `NOVA_SHARE.spread` guesses an order for squares with no recorded time. Reduced motion: no autoplay.
  - Sweepverse digs go to `tl/<board, / as _>/<push>` = {u, t, c} (`tlAdd`/`tlFlush`, every 8 s and on leaving; c = base-36 runs `start.length`). Easy, medium, hard and daily only. It reads the last 15000 entries. A failed write only affects the timelapse. The log is never trimmed: if the database gets big, old `tl/` boards are safe to delete.
  - Mural squares `gp/mu/<n>/c/<i>` now hold the time painted (older ones hold 1). If a batch is refused because someone painted one of the squares first, `flush` resends the rest.
  - **News**: every entry has `g` (nova, sv, bx, gp, sk; missing = sv). Add one entry per game that changed; the game tabs appear by themselves.
  - **Theme borders**: `NOVA_SHARE.bevel(panel, edge, shade, text)` adjusts border colors that match the panel. Used by `applyTheme` and nova.js, so new themes are covered.
- **(History: automatic now)** Fisher must paste the new `database-rules.json` (adds `bx` and `gp`) or ranked Boxed In, the mural and daily times won't save. Rules tested on the emulator: 52 checks for the games, plus the older 38 and the 16 for `acct`. A two-player browser test (real Firebase SDK against the emulator, pretend logins) played a full ranked match, a resignation and a shared mural to completion.
- Syntax check: the main game is inside `<script type="text/plain" id="main-src">`; check every non-src script block (the GitHub workflow does this).
- Patches 22 to 30 are in the Firebase build (`out22i.html`).

## Decisions and why

- **Plain files on GitHub Pages, no build step**: Sweepverse stays one `index.html`; each other Nova game is its own page plus the shared `nova.js`/`nova.css`. Claude commits and auto-merges, so Fisher no longer pastes files (he still pastes the rules into Firebase).
- **Client-side mine formula, no stored mines**: tiny database and instant digs. Cost: a determined cheater can read the formula. Accepted.
- **Removed the "Rush" quick-time streak** because it hurt enjoyment; he planned to ask his players whether to add it back. The Mercy rule stayed.
- **Stayed on Firebase** (see above).
- **Fake `@sweeper.example` emails for accounts**: no email collection, simple signup.
- **Strong ease-out curve and reduced-motion gating on all new motion.**

## Known bugs and limits

- Cheating is possible: the mine map is derivable from the page, and scores, ability, rebirth and Glory values are client-claimed (and can be edited from the console). The database rules don't cap score growth.
- Power-up positions are computed from the public seed, so they can be predicted.
- At the school's shared IP, signup and request rate limits (if any are added) must be generous.
- The game is one very large file; edits are risky. Always check `FIREBASE_CONFIG` count is 1, run a syntax check, and open it in a browser before delivering.
- I have no record of other specific open bugs beyond these; ask Fisher what his players are reporting.

## What Fisher wanted next

1. Anti-cheat done on 2026-12-19 (see Features). Score growth is not capped in the rules on purpose: a wrong cap would reject honest digs (cells and stats save in one write).
2. Ask players whether to bring back the Rush streak.
3. Keep adding features (flags, themes, animations, news, ability-mode content), always delivering the full `index.html`.
4. Boxed In, Gridpaint and Skyhook shipped on 2026-12-22 (see Features). Ideas not built yet: spectating Boxed In matches, 2v2 Boxed In, Gridpaint color pictures.
5. Anti-cheat layers are in (see Features). A possible return to self-hosting only if cheating becomes a real problem; the kit is ready.

## Testing notes

- **Rules can be tested for real** (39 checks passed on 2026-12-19, owners and goal included) with the Firebase Database emulator: Java is installed; download `https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar`, run `java -jar <jar> --host 127.0.0.1 --port 9000`, then test with npm `@firebase/rules-unit-testing` (`authenticatedContext(uid, {email})`; use `{".sv":"timestamp"}` for server time). The `bugs`, `bugt` and `goal` rules were tested this way (2026-12-19).

- No browser or Docker runtime for the real Firebase backend in the sandbox. For the Firebase build, syntax-check the extracted script (`node --check`) and use headless Chromium for UI smoke tests where possible.
- The shelved self-hosted edition has `npm test` (protocol, anti-cheat, and two real-browser runs) in `/home/claude/srv`.

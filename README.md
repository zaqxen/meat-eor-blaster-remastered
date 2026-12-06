# Meat-eor Blaster Remastered

**Development build — not yet a verified production release.**

A modern 2.5D, low-spec-first remaster of [Meat-eor Blaster V1](https://github.com/zaqxen/meat-eor-blaster). The original repository and deployment remain independent.

[Open Remastered](https://zaqxen.github.io/meat-eor-blaster-remastered/)

## Remastered implementation

### M1–M5 milestone status

- Fixed logical 360 × 640 portrait playfield with uniform scaling and coordinate-based hit detection.
- Six approved meat-eor variants only. The V1 68% three-credit / 32% five-credit target split is preserved; bacon and ham are premium targets. The legacy meteor save counter records the premium category.
- Canvas background, terrain, life-dependent terrain and scavenger population and HUD. The original DOM lifecycle and menu/Workshop/result templates remain transitional.
- Complete launcher rendering: a new original, illustrated base and full independent barrel use a shared pivot and muzzle, with a complete shaded fallback until the new world atlas is installed. Rocket Size also scales visual dimensions.
- Trail and explosion sprite frames are cached from approved art and rendered by style. Trail Length retains its original lifetime/length behavior and maximum of 7. Planet changes every 12 levels.
- Source checks: run `node tests/source-checks.mjs` from the repository root. The checks exercise inline script parsing, coordinate mapping, target priority, variant reachability, reward mapping and source invariants. Browser/device regression testing is still required.


- Single-page HTML, CSS and vanilla JavaScript; no runtime framework dependencies.
- Transitional Canvas 2D gameplay renderer with support for the approved illustrated sprite atlas (`approved-sprites.webp`, 640 × 512 pixels, 5 columns × 4 rows of 128-pixel tiles). The approved atlas is installed at the repository root; procedural sprites remain available only as a fallback if loading fails.
- Animated rocket launch code: target aiming, recoil, muzzle flash, three exhaust frames and visual transition from the launcher to the existing V1 rocket trajectory. The exhaust frames use the installed approved atlas. The new independent barrel and base use the optional world atlas.
- V1 simulation and rocket-only attacks retained. DOM-based lifecycle elements and menus are transitional, not the final architecture; the gameplay pointer path now uses logical coordinate hit detection. The requested final build uses Canvas-rendered gameplay, HUD, menus, Workshop, encyclopedia, results and coordinate hit detection, with native text input where necessary.
- Gear menu: default 30 FPS, optional 60 FPS, Lite Mode, adaptive effects, animation and difficulty settings in one place.
- Six rocket appearances tied to Rocket Size, remastered trails and blasts, animated target lock, UFO shield feedback, life-dependent terrain and scavenger population, local encyclopedia and rotating planet themes.
- Separate checkpoint and graphics storage namespace.
- Scoped HTTPS service worker for offline caching of the page, approved artwork and original audio.
- Canvas renderer fallback to V1 presentation if rendering fails.

## Preview Workshop, trails and effects

- The Workshop uses live preview cards, tier numbers, prices and action buttons. Active choices have yellow borders. Descriptive paragraphs and item detail text are removed; accessible labels preserve item names, and readable tags show unmet requirements directly on each card.
- Effects and trail styles use Buy → Active, and previously purchased inactive styles use Use. Using an owned style does not charge credits. Rocket Size, Trail Length, Multi-Missile and Target Crosshair use sequential Upgrade buttons: only the next tier can be purchased, and earlier tiers cannot be selected or downgraded from the shop. Maximum purchases remain in the Workshop with the new active card visible.
- All 34 cards use 384 × 288 live Canvas previews, with only visible cards animated at 30 FPS. Previews share the actual effect and trail renderers; long low-resolution preview strips are no longer generated.
- Explosion outline rings and decorative shockwaves are removed in full graphics, Lite Mode and the fallback presentation. The artwork remains clipped to the actual circular damage radius and scales with Rocket Size, including smaller secondary blasts. White Smoke Pop stays a quick 280ms puff; Ultimate remains a 3.6-second circular nova with a hot core, plasma corona and embers. The source WebP sheets and existing economy are unchanged.
- Plain White Thread now has a bright cached 3× white core, stretched between consecutive emission samples of each individual rocket. This removes gaps and avoids accidental connections between simultaneous rockets. Other trails use sharper 3× sprite textures over a connected colored base. Trail Length still controls fade lifetime; previews show the same longer-lived path and fading.
- Existing six crosshair tiers and animated terrain remain. Tiers 5–6 animate in full graphics. Settings can disable scenery/crosshair animation, and Lite Mode keeps simpler visuals. Older checkpoint compatibility is retained; no save schema or upgrade prices changed. Offline cache version is refreshed.
- Validation: 444 existing source checks, expanded upgrade/card eligibility checks and 257 local Chrome checks pass. Browser checks cover all purchase/use/active transitions, exact charges, yellow borders, sequential upgrade/max behavior, no downgrade controls, signed saves, ring-free painters, 34 preview buffers, white-core brightness, gap-free rendering, per-rocket sample connections, actual white trail emission/rendering and Trail Length previews. Visual review covered the compact shop and connected trails. Physical-device performance and real offline operation remain unverified.

## Organic trail motion and matching explosion energy

- Reviewed V1's `createRocketTrailParticle` and `particleFade` behavior: lateral drift, sustained brightness, shrinking particles and fade-out made the original more lively than the flat Canvas ribbon.
- Ion, Comet and Inferno now add independently drifting/twinkling sparks, stretched embers, textured exhaust knots, white-hot cores and cooling smoke. Brightness holds before fading; fragments shrink and spread as they cool. Every higher style adds more detail. The basic white thread stays connected and simple.
- A dedicated deterministic visual hash and monotonically advancing emission seed avoid consuming gameplay randomness or repeating the same seed when the capped history fills. Spark counts reduce with adaptive quality, histories remain bounded and glow textures are cached. Existing Trail Length lifetimes, prices, gates, saves and missile physics are unchanged.
- Shop previews now emit actual time-stamped samples, including moving/fading aftermath after the rocket leaves. They use the same sample renderer as gameplay rather than moving a fixed ribbon with the rocket.
- Explosions share the same cached light cores, shrinking sparks, streaks and cooling smoke. Spark Pop remains simple; Comet has impact jets, Spiral has curved rotating fragment paths, Solar draws fragments inward for its implosion, and Ultimate adds a roiling plasma corona and dense lingering embers. Effects remain ring-free, circular and tied to collision radius.

## Visibility during explosions

- Canvas explosions and trails render before live targets, bombs, UFOs and target-lock markers. Nearby bright blasts add a soft local contrast backing so transparent sprite edges do not wash out.
- DOM reward blasts, bomb flashes and fallback explosions are below live threats too. Their decorative nodes do not intercept input. Target positions, hit testing and damage logic are unchanged.
- Validation: 444 existing source checks and the expanded upgrade/dynamics tests pass. Local Chrome passed 150 trail/visibility checks, 177 explosion checks across all 107 frames, and the 257 shop/trail checks. Verified draw order under three overlapping Ultimate blasts, bomb hit testing, DOM/fallback stacking, drift/shrink/fade, deterministic randomness, bounded history and the saved shop behavior. An actual-Canvas animated comparison was exported and verified. Physical-phone performance remains unmeasured.

## Unlock tags, enemy trails and flight dashboard

- Locked Workshop cards list unmet prerequisites in words: for example, `Unlock: Trail Length 3`, `Unlock: Rocket Size 4`, `Unlock: Level 8` and the missing credit amount. Permanent upgrades also explain which earlier tier must be upgraded first. Requirements disappear as they are met; Buy, Use, Active and sequential Upgrade behavior is retained.
- Every falling meat-eor has a tapered amber/smoke trail with warm moving fragments. Its length follows actual flight speed, up to a bounded maximum. Locked targets keep a shorter, dimmer tail. Lite Mode keeps the tapered tail with fewer details, and the DOM fallback has a simple trail.
- Levels 1–3 keep vertical flight. From Level 4, meat-eors travel at progressively stronger angles, constrained to land inside the playfield. Horizontal motion updates both the visible target and its hit area. Lock-on freezes both axes. Vertical fall timing, bomb trajectories, rewards and ground-impact accounting are preserved.
- UFOs leave a short, fading, desaturated teal wake from their recent flight path. It is deliberately quieter than player rocket exhaust. Wake history is bounded, and enemy decoration uses no gameplay random draws.
- The Canvas dashboard now has a level/run badge, life-support and credit panels, a target progress bar, and game-style Help, Shop and Pause controls. Their existing tap areas and compact number formatting are retained. A small Shop indicator shows when an upgrade or style is affordable.
- Validation: all 444 source checks, the expanded upgrade checks and `node tests/enemy-flight-checks.mjs` pass. The new local browser fixture passes 123 checks covering readable requirements, purchases, real angled spawns, hit testing, two-axis locking, ground penalties, speed-based tails, UFO wake history and dashboard actions. Visual review covers the dashboard, trails and locked Workshop cards. Physical-device performance and real offline behavior remain unverified.

## Cyan flight-deck HUD styling

- The reference-inspired HUD uses cut-corner cyan frames, dark metallic glass, icy numeric displays, a red heart and amber accents. Level and run each have their own panel. Lives, credits, target progress, Help, Shop, Pause and the affordability indicator are all retained.
- The logical 360 × 54 HUD size, control hit areas, compact number formatting and gameplay behavior are unchanged. Existing menu panels and controls use matching colors; Hard Mode retains an amber treatment and active Workshop cards retain their yellow border.
- Verified that all JavaScript outside HUD painting and all existing control markup are unchanged. All 444 source checks and the upgrade/flight checks pass. Local browser checks passed: 87 responsive HUD checks at 320/360/430px, 123 control/flight checks and 257 Workshop checks. Large values and Hard Mode were included. Physical-device performance remains unmeasured. This is a visual update only.

Sleeping Paopao lies flat face-up with one closed eye and a C-shaped snoring mouth, using eight poses in `paopao-sleep.webp`. Sleep poses now blend continuously over a slower 3.2-second breathing loop, including the last-to-first seam. A premultiplied-alpha blend avoids transparent flashing; the extra idle-breath scaling is disabled during sleep. The nap duration remains twenty seconds.

## Full-screen Paopao play

Tap a Paopao for a short “pao pao” speech bubble; dragging does not trigger the tap response.

Paopao can be picked up in every paused state, including level-complete breaks, Shop, Help, Settings, and automatic viewport pauses. Floating Paopao remain available to pick up again even after play resumes.

During paused play, Paopao can be dragged up to the top of the logical screen. Release starts a gravity-driven happy fall with three diminishing rebounds. A separate transparent foreground canvas keeps held/falling Paopao above every in-game dialog and the launcher, without blocking other controls outside their small grab areas. Falling Paopao can be picked up again even after switching dialogs. Meals wait until they finish falling; hidden time does not advance the physics. Grounded Paopao retain their normal launcher depth after settling.

## Paopao hop physics and launcher depth

The ground crew is called **Paopao**. Hop poses now follow a physical takeoff/flight/landing state: compression and landing hold position, stretched airborne frames carry the character toward its destination. Crying and sleeping stay stationary. Paopao rests on the same bottom baseline and may pass through others. The launcher base is behind Paopao; its barrel stays above them, including during Pause. Invisible play handles no longer draw rectangular focus outlines. The eating sequence is retained.

## Fountain crying, sleep and bounce loops

The current approved set uses twelve fountain-cry, twelve bounce and twelve eating frames, plus eight face-up sleeping frames. Paopao has no ears, feet, tail or back spots. All actions share the #A5A444 body palette and cute glossy eyes. Exact atlas cells and pivots are defined in `paopao-art.json`; details appear under Paopao artwork, motion and palette below.

## Scavenger ground crew and fast cleanup

- Cute Paopao replace the growing plants. Their population reflects remaining lives: four normally, two at low life, one at critical life; Lite Mode caps the crew at two. Grounded Paopao may overlap and pass one another while hopping.
- Confirmed meat-eor destruction drops edible scraps. Bombs and UFOs never become food. Ground scraps rot after eight visible seconds; fresh food remains for the creatures. The habitat changes no rewards, damage, difficulty, credits, lives, upgrade prices or signed-save schema.
- Twelve bounce poses follow physical anticipation, airborne travel and landing. Horizontal movement happens only in the air. Hands remain raised during descent; landed poses stay on the fixed bottom baseline.
- A meal lasts 3.6 seconds: twelve approved poses show the right-hand bite, alternating cheek munches, swallow and huge belly. Hunger resets at the swallow, and a small cartoon poop appears afterward. Picking up an eating creature suspends its meal; releasing it resumes the same meal without duplicate food or poop.
- Creatures ask for food after 45 visible run seconds without a meal. At 90 seconds they stop hopping and face forward, using twelve fountain-tear frames with a high open mouth hiding their eyes. Fresh food ends the crying and starts food-seeking. Hunger does not accumulate while the page is hidden or closed, or on title/end screens.
- Garbage trucks collect both rotten scraps and poop. A tiny brush and a 0.2-second curved pickup show waste being scooped into the bin. Heavy buildup dispatches two trucks from opposite sides with separate assignments. A cleanup pass finishes in about two seconds. The big all-clean smile requires no fresh scraps, rotten scraps, poop or pending pickup animation on the ground.
- The habitat has its own visible-time animation clock and keeps moving during Pause while combat positions, rockets, spawning and level timers remain frozen. The Pause panel leaves the bottom habitat visible for pointer dragging and keyboard play. Capture is canceled on release, cancellation, focus loss, resume or leaving the Pause panel. Scenery/crosshair animation settings remain separate; Lite Mode reduces habitat detail and population.
- Work is bounded to four creatures, eight food scraps, four poop piles, two trucks and twelve short pickup flecks. New food is skipped at capacity, existing food rots and is collected, and a creature can defer its poop until a waste slot is free. Cosmetic movement does not consume gameplay randomness. Habitat state is reset for a new/saved run and is not added to signed checkpoints.
- Every existing button now shares the compact cyan cut-corner frame, including Back, Copy, Settings and Workshop actions. Active cards/buttons remain yellow and Hard Mode remains amber; action handlers and upgrade/equip behavior are retained.

### Transparent habitat artwork

The active transparent habitat artwork is installed at the repository root. Exact frame rectangles preserve uneven generated cell dimensions and grounded alignment.

| File | Dimensions | Grid / frames |
| --- | --- | --- |
| `paopao-bounce.webp` | 1448 × 1086 | 4 × 3, twelve bounce poses |
| `paopao-eating.webp` | 1448 × 1086 | 4 × 3, twelve meal poses |
| `paopao-fountain-cry.webp` | 1448 × 1086 | 4 × 3, twelve crying poses |
| `paopao-sleep.webp` | 1774 × 887 | 4 × 2, eight snoring poses |
| `cleanup-trucks.webp` | 1254 × 1254 | 2 × 2, driving and all-clean faces |

The four new Paopao sheets total about 2.75 MB. The versioned service worker caches code, metadata and artwork. Previous artwork is retained in the repository but no longer loaded by the character renderer. A simple cute-eyed fallback keeps Paopao visible if artwork fails to load.

### Habitat validation

- `node tests/source-checks.mjs`: 444 checks pass.
- `node tests/upgrade-checks.mjs` and `node tests/enemy-flight-checks.mjs`: pass.
- `node tests/habitat-checks.mjs`: 12 current blob checks pass; older coverage included meals, swallow-before-poop, rot, fast cleanup, honest smiles, two-truck assignments, hidden time, separation, dragging, 12-frame reachability and gait measured against ground travel at different speeds.
- `node tests/habitat-offline-checks.mjs`: all current habitat, practice and screen-punch assets install and serve byte-identical cached responses with the network unavailable; activation preserves unrelated cache data.
- Local browser: 112 habitat checks, 35 checks at 320/360/430px and the existing 257 Workshop checks pass. Actual normal rockets, unlocked targets, spawning and level time stayed frozen during Pause while the habitat clock advanced. All twelve walking, crying, chewing and swallow/relief frames rendered distinctly; stopping retained its walking sprite. Mouse dragging and keyboard play were observed.
- All six files were verified as real transparent WebP with original dimensions and exact alpha preservation. Physical-phone touch behavior, device performance and a hosted offline session remain unverified. The in-app browser does not support touch-event emulation.

## High-DPI and world artwork update

- Logical playfield remains 360 × 640; backing-store resolution now follows display scale × device pixel ratio, capped at 3×. Lite Mode renders at 1×, and adaptive quality reduces resolution under sustained rendering load.
- Cached planet scenery includes detailed rocky terrain, side nebula lighting, stars, planet depth and life-based ground tinting. The collision line and reward mechanics are unchanged.
- Install the new original `world-launcher.webp` at the repository root: 1024 × 1024 transparent WebP, 2 columns × 4 rows (512 × 256 cells). Cells 0–5 are Terra, Desert, Frozen, Volcanic, Crystal and Lunar terrain; cells 6–7 are the complete launcher base and right-facing barrel. The game automatically loads and caches it when available.
- The full illustrated atlas is not yet installed. A complete shaded barrel and detailed terrain fallback avoid using the broken partial barrel.
- Source checks include backing resolution, launcher pivot, muzzle alignment and visual rocket trajectory. Browser tests remain pending.

## Validation status

The approved WebP artwork is present and wired into the renderer. Source checks and focused local browser regressions have passed as recorded above. Full Canvas migration, comprehensive parity testing, real offline testing, live deployment verification and physical-device performance measurement remain outstanding. The original game rules below document the baseline, not a verified parity result.

---

## Original V1 gameplay reference

**Meat-eor Blaster** is a single-file HTML arcade game where you defend the planet from falling meat-eors and meteors using rocket lock-on attacks, upgradeable trails, blast-radius explosions, special UFO bonus events, bomb hazards, and share-ready final results.

![Original V1 screenshot](screenshot.png)

## Play Online

[Play original V1](https://zaqxen.github.io/meat-eor-blaster/)

## How to Play

- Tap or click falling meat-eors and meteors before they hit the ground.
- Tapping a target locks it in place and launches a rocket.
- You can tap the same locked target multiple times based on your **Multi-Missile Tap** level.
- Mobile multi-touch is supported, so multiple fingers can hit multiple targets at once.
- If a meat-eor or meteor reaches the ground, you lose a life and it counts as a missed target.
- Bombs are extra hazards and do **not** count toward the required target total.
- Bombs are not affected by explosion radius; only direct tapping triggers bomb danger.
- The final score screen is designed to fit small mobile screens for easy screenshots and sharing.
- If the player taps empty space instead of a valid target, a tiny red crosshair briefly appears at the exact tap location to confirm the missed click.

## Game Modes

### Normal Mode

- Easier starting pace.
- Bombs begin appearing only after the first 12-level difficulty cycle.
- Good for casual play and learning the mechanics.

### Hard Mode

- Hard Mode is selected in Settings. Changing difficulty abandons the current run after confirmation and restarts at Level 1.
- Uses a red theme.
- Faster falling objects.
- More targets per level.
- More bombs.
- Bombs can appear from level 1.
- Final results show that the run was completed in Hard Mode.

## Levels and Difficulty

- The displayed level keeps increasing: 1, 2, 3 ... 100 and beyond.
- Internally, difficulty cycles every 12 levels.
- Every difficulty reset adds more pressure through more targets and more bomb hazards.
- Every 100 levels, the player receives a milestone congratulations message from developer **Mark Morgan**.

## Scoring, Rank, and Final Results

The final result card shows:

- Player name, entered after game over.
- Date and time with a 3-letter month.
- Active run time, excluding paused time.
- Total score.
- Rank.
- Mode.
- Level reached.
- Run cycle.
- Credits.
- UFOs caught and missed.
- Large final-result numbers use compact notation such as 1.0K and 1.0M so the share card still fits small screens.
- Missed targets.
- Upgrade levels.
- Bomb immunity remaining.
- Saved-run continue count.
- Danger continue count, used when a saved run was continued after the last saved falling target was close to the ground.
- Meat, chicken, rib, meteor, and UFO collection icons.

Ranking considers both score and clean play:

- Hard Mode receives a score multiplier bonus.
- Missed meat-eors and meteors reduce the ranking score.
- Missed UFOs reduce the ranking score more heavily.
- Saved-run continues apply a small ranking penalty.
- Danger continues apply a stronger ranking penalty and prevent a perfect S+ result.
- **S+ requires no missed targets, no missed UFOs, and no danger continues.**

## Scoring and Rewards

- 🥩 / 🍗 / 🍖 Meat-eors: earn credits and count toward final collection stats.
- ☄️ Meteors: worth more credits than meat-eors.
- 🛸 UFOs: bonus event that appears randomly after half of some levels.
- Capturing a UFO grants bonus credits and extra lives.
- Every 1000 current available credits gives 1 bomb immunity.
- Bomb immunity is based on current available credits, not accumulated lifetime credits or UFO captures.

## Bombs and Bomb Immunity

- Bombs are extra hazards, not part of the meat-eor/meteor target count.
- Bombs are ignored by explosion radius.
- Directly tapping a bomb normally ends the game.
- If you have bomb immunity based on your current available credits, an accidental bomb tap is blocked.
- Using bomb immunity costs:
  - 1000 current credits
  - 1 Rocket Size level
  - 1 Multi-Missile Tap level
- Rocket Size and Multi-Missile Tap cannot drop below level 1.

## UFO Bonus and UFO Droppings

The UFO is piloted by **Zaqxen Rei**, which explains why it flies awkwardly, unstable, and random.

- The UFO starts with 1 shield.
- Higher levels and later run cycles increase UFO shields and speed.
- UFO shields are capped so the bonus remains possible:
  - Normal Mode max shield: 7
  - Hard Mode max shield: 9
- As UFO shields increase, the UFO stays longer so players have time to capture it.
- Multi-Missile Tap helps catch the UFO by removing more shields per tap.
- The flying UFO shows only the UFO itself, with no meat bundle/orbiting meat around it.
- Once shields reach 0, the game pauses for a special rocket hit and a large comedic meat explosion reward scene.

Starting at level 30, UFOs can drop hazards every few seconds:

- 🔪 Knives
- 🔨 Hammers
- 🔧 Wrenches
- 🎰 Slot machines

The UFO now initializes its drop timer when it spawns, so the random tool droppings can appear correctly instead of only the end-of-visit slot machine appearing.

Tool drops cannot be destroyed. If they reach the ground, the player loses 1 life.

A slot machine can drop near the very end of a UFO visit. If it reaches the ground, it steals a random 100-1000 credits and can make the player bankrupt or negative in credits.

If the player finishes the level before UFO droppings reach the bottom, those droppings are cleared and do not count against the player.

## Upgrades

- **Rocket Size**: increases the rocket's visual size and blast radius. Bigger rocket means bigger blast.
- **Multi-Missile Tap**: lets you tap the same locked target multiple times, launching more rockets. Also removes more UFO shields per tap.
- **Trail Length**: makes rocket trails last longer and unlocks stronger trail visuals.
- **Explosion Effects**: visual blast upgrades unlocked by level and Rocket Size.
- **Rocket Trails**: cosmetic trail styles unlocked by level and Trail Length.

If the player maxes out an upgrade or upgrade category, the game congratulates them.

## Local Save, Continue, and Tamper Checks

The game uses browser `localStorage` to keep a local checkpoint in the same browser.

The saved checkpoint keeps durable run values:

- Current level, difficulty cycle, and mode.
- Current lives, credits, score, and active run time.
- Upgrade levels, owned effects, selected effect, owned trails, selected trail, and Lite Mode choice.
- Collection stats, missed targets, missed UFOs, UFO captures, and UFO life rewards.
- Saved-run continue count and danger continue count.

The checkpoint does **not** save live falling objects, rockets, UFO positions, or mid-screen DOM state. When the player continues a saved run, the game resumes cleanly from the saved level state rather than recreating exact objects on screen.

Recorded penalties do not roll back. If a meat-eor or meteor already missed, or a UFO already escaped, that miss remains saved even if the player later continues and restarts the level flow.

To make restart abuse visible, the game records every saved-run continue. It also checks the active falling targets at save time. If the closest falling target was near the ground, the next continue is recorded as a **danger continue** on the final result screen.

Danger continues are meant to reveal cases where a player may have closed or reloaded to avoid an almost-certain miss. They also reduce rank more than normal saved-run continues.

The local save is tamper-resistant for casual editing:

- The payload is normalized and clamped to allowed ranges.
- Level, difficulty level, and run cycle must match the expected 12-level cycle.
- Owned cosmetic IDs must be known valid IDs.
- The save includes a signature and mirror copy.
- If the signature check fails, the saved run is blocked and ignored.

Because this is a single-file offline browser game, localStorage protection cannot be as strong as a server-verified account save. A determined user with full access to the page code can still reverse-engineer client-side checks, but casual value editing is blocked.

## Starter Pack

The player starts with a default starter explosion effect:

- A simple expanding white circle.
- Shows the current blast radius clearly.
- Helps the player understand how Rocket Size affects blast range.

## Shop and Workshop

- The Rocket Workshop lets players buy upgrades, explosion effects, and rocket trails.
- Credits stay visible at the top while scrolling the shop.
- The Shop shows the exact current credit total, even when the gameplay HUD shortens the number.
- When no upgrades or effects are currently affordable, **Shop Upgrades** becomes **View Upgrades**.
- Shop, Help, Pause, and Workshop screens are scrollable on mobile when needed.
- At level clear, the game highlights the strongest affordable upgrade or cosmetic when one is available.

## Ground and Lives

In the remaster, the scavenger ground crew above replaces the baseline plant presentation described below.

The ground color reflects remaining lives:

- Low lives shift the ground toward red.
- More lives shift the ground toward green.
- At high lives, flowers and trees start growing randomly on the ground.
- Plants disappear again as lives go down.

## HUD and Pause Screen

During remastered gameplay, the dashboard groups level/run, life support, credits and target progress into a compact illustrated panel. Help, Shop and Pause remain available on the right. The DOM fallback retains compact icons:

- ⭐ Level
- 🔁 Run cycle
- ❤️ Lives
- 🪙 Credits
- 🎯 Targets cleared

Numbers of 1000 and higher shorten to K/M/B/T format, for example 1000 becomes 1.0K and 1000000 becomes 1.0M. Exact current credits are shown inside the Rocket Workshop.

The Pause screen expands these icons into full text and also shows:

- UFOs captured
- Bomb immunity
- Current mode
- Continue button
- Shop button
- A small `?` Help button so players can reopen Help & Instructions during a run, not only from the title screen.
- Local save status, including saved-run continues and danger continues.

## Developer Note

**Meat-eor Blaster** was built and developed by **Mark Morgan** using AI-assisted implementation.

The game concept, design direction, gameplay rules, balance decisions, and logic were created by **Mark Morgan**.

It is dedicated to his son, **Zaqxen Rei**, the pilot of the awkward, unpredictable UFO.

A small **?** button inside the game shows this developer and dedication information.

## Lite Mode

Lite Mode is available in the gear menu for low-spec devices.

It keeps the gameplay rules the same, but replaces heavier visual effects:

- Explosion effects become simple colored blast circles with no particles.
- Rocket trails become simple fading gradient lines with no particles.
- Lite visuals intensify through white, yellow, light orange, orange, light red, and deep red.

## Mobile Notes

The game is designed to work on small mobile screens, including iPhone SE-sized displays.

- Gameplay is no-scroll so taps and multi-touch feel responsive.
- Double-tap zoom is disabled for smoother mobile play.
- Text selection is disabled except inside player-name input fields.
- Final result is no-scroll and compact for screenshots.
- Help, Pause, Workshop, About, and other information screens can scroll when needed on mobile.
- Android dynamic browser bars and safe-area insets are handled with visual-viewport sizing so the bottom ground, launcher area, overlay cards, and bottom buttons stay visible.
- The game supports portrait and landscape.
- Regular browser resize recalibrates the playfield without overwriting the Level Cleared, Shop, Help, or Pause screens.
- Rotation still pauses active gameplay when safe, but it keeps level-end overlays intact so the next level cannot get stuck waiting for a manual pause/resume.
- Screen lock, app switching, and focus changes pause the game so the player can resume safely.
- Continuing from a local save works only in the same browser/localStorage profile unless the browser clears site data.

## Run Locally

Open the HTML file directly in a browser:

```bash
open index.html
```

Or just double-click the HTML file.

## Workshop rows and compact rocket flights

Each Workshop category is a left-to-right scrollable row, with the next card peeking into view. Swipe horizontally or focus a row and use arrow keys; buying or selecting an item keeps each row’s scroll position.

Rocket artwork now grows from a compact 21 to 36 logical pixels before its Canvas sprite scale. Normal flight speed is 435–510 pixels per second across the six tiers; UFO reward rockets use 700. Slower flights give trails more screen time. Blast radius, damage, unlocks and prices are unchanged.

## Paopao practice range

Workshop rows open with the active item at the left and the next upgrade to the right. Drag a row with the mouse or swipe; dragging a Buy button scrolls without purchasing. Purchases and returning from practice retain row positions.

Choose Target Practice in the Workshop to try the equipped rocket size, flight speed, trail style/length, crosshair, explosion and Multi-Missile limit. Paopao toss meat targets in arcs. A hit freezes the target while the rocket approaches; blast radius can clear nearby targets. Destroyed practice meat drops real cosmetic food for Paopao. Practice does not award credits or affect lives, score, targets cleared, discoveries, or upgrades. Back to Workshop or Escape exits.

Hidden joke: deliberately shoot a grounded Paopao in practice and a rocket still launches and hits it. Paopao bounces from the impact, then counters with three meatballs toward the camera. Each grows from small to large before a glossy gravy splat obscures part of the range. Splats drip and fade within four seconds; the exit control stays clear. Practice time stops when the tab is hidden, and all practice effects clear on exit.

Rockets follow small varied swerves or loops on their approach, with matching heading and trails. The curve tapers away near impact so the shot stays accurate; damage radius is unchanged. Practice uses the same flight curve as live rockets.

During practice Paopao stay awake and jump before each throw, releasing targets near the apex to propel them high. If no tossed target is destroyed for 60 seconds of visible, focused practice, they grow impatient and repeatedly throw at the player. The rate increases over the next 30 seconds; longer-lived splats accumulate across the range (at most 18). A successful target hit calms them and clears built-up splats faster. The Workshop exit stays accessible.

Splat positions visit different screen regions in a shuffled order with random offsets, angles, sizes and horizontal flips. Each projectile approaches its own impact position, keeping the buildup varied while still covering the range.

Target tosses reach about 80–96 logical pixels from the top, keeping the entire meat sprite visible just below the practice controls. Launch speed is calculated from each Paopao’s release height, with the same peak at 30 and 60 FPS.

Paopao-directed rockets now take at least 0.9 seconds and make a visible arcing approach above the launcher before impact. All Paopao inside the equipped blast radius bounce and prepare their own three-object counterattack, with a short per-creature cooldown to avoid duplicate volleys from one blast.

Rocket routes alternate between gentle swerves and occasional smooth loops; headings use the curve’s tangent and trails follow the same route. Incoming meatballs take 2.4 seconds to reach the screen. Tap one to lock it while a rocket approaches; destroying it prevents its splat and drops food. Blast splash can intercept nearby incoming objects too.

Practice applies every currently equipped Workshop category: Rocket Size and blast radius, Trail Length and trail style, Multi-Missile Tap, Target Crosshair, and explosion effect. Paopao can each have up to the equipped Multi-Missile count of rockets approaching at once (1–4). Repeated taps launch additional rockets until that limit; the allowance returns as rockets finish. The practice header shows equipped upgrade levels. No locked upgrades are granted and no practice rewards alter the main run.

## Paopao’s 30-hit screen punch

In target practice, every 30 actual rocket impacts affecting Paopao trigger a playful screen-punch highlight. A blast touching several Paopao counts once. Taps, missed shots and intercepted food do not advance this counter. From hits 24 through 29, the most recently hit Paopao shows a pulsing 💢 irritation mark. It grows stronger as the 30th hit approaches, then clears when the highlight begins.

The approved 26-frame cel-shaded anime art uses three optimized WebP sheets (444 KiB total, about 54% smaller): eight face frames, six punch key poses and twelve tongue/squint frames. The previous 56-frame 3D sheets were replaced with lighter 2D artwork. The brief opening glare relaxes into innocent eyes and a fluffy cheek pressed against the glass. Paopao fades completely to black; after a brief black beat, a huge fist snaps forward to fill the screen, and a center-origin phone-glass crack appears on contact. Paopao returns in an extreme diagonal close-up with tongue wiggles, happy squints and a wink. Fractional frame blending smooths the face and tongue/squint loop; the punch uses sharp held poses with brief anime-style speed lines instead of slow blended travel. There is no phone frame, gripping thumb, elbow or clenching sequence.

Shooting, Back and Escape are blocked through the entire roughly 4.8-second sequence, including the final crack fade. Practice time, counterthrows and the ground crew freeze, and hidden or unfocused time does not advance the highlight. The milestone waits for its art to load before locking controls. The close-up fades to black before the cracks finish fading; neither transition slides. The punch lands at 1.62 seconds, and the twelve-frame tongue/squint loop runs once per second with fractional frame blending. As soon as the last cracks disappear, the screen returns immediately to normal: all Paopao calm down, queued attacks, old splats and irritation marks clear, and practice resumes together. Credits, lives, score and upgrades remain unchanged. Leaving practice resets the session hit count.

`paopao-visit-art.json` records exact cell rectangles because generated atlas dimensions are not always evenly divisible. The renderer preserves each frame’s viewport alignment, samples one pixel inside the cell to avoid neighboring edges, and covers the screen without stretching the character. All five highlight files are included in the offline cache. New art is generated with the built-in image generation tool from the approved cel-shaded anime preview.

## Gear menu and difficulty changes

The upper-left gear on the intro, level-clear, pause and Workshop cards opens the same Settings menu. The HUD gear is also available during a run. Frame rate (30/60 FPS), Lite Mode, adaptive effects, scenery/crosshair animation and difficulty live there. Visual preferences persist on this browser and apply to new or continued runs without changing gameplay speed. Returning from settings restores the original menu, including the Workshop row positions and a cleared level waiting for Continue.

The intro keeps the play/continue actions. Its introductory text, Help & Instructions, Encyclopedia and About live in Settings → Info. Saved-run deletion is in Settings when no run is active.

Selecting a different difficulty while a run is active or saved asks for confirmation. Cancel preserves progress and the save. Confirm abandons the old run; an active run restarts at Level 1 with five lives, zero credits/score and starter upgrades, effects and trails. A saved-only run is cleared and the new difficulty is selected for the next start. Graphics preferences and lifetime Encyclopedia discoveries remain intact.

## Paopao artwork, motion and palette

The approved transparent WebP sheets are integrated: 12 bounce frames, 12 eating frames, 12 fountain-cry frames and eight face-up sleeping frames. `paopao-art.json` supplies exact cell rectangles and grounded pivots; a fixed scale preserves body squash, cheek bulges and the huge swallowed-food belly. Bounce, sleep and fountain poses blend smoothly. Eating paints one clean cel at a time to avoid ghost outlines around the changing mouth and cheeks.

Paopao's shared body color is **#A5A444**. `paopao-art.js` normalizes olive skin once when each sheet loads, including the extreme close-up face, incoming fist and silly tongue/squint sheets. Cream bellies, glossy cute eyes, outlines, mouth and tears retain their colors. Individuals no longer receive hue shifts; the fallback uses the same body color.

Four hop rhythms vary anticipation, flight, landing and rest. Distant food produces faster, higher hops. Only airborne frames translate; raised hands stay beside the head during descent, and grounded, crying and sleeping Paopao remain still. Paused taps say “pao pao”; dragging tilts the body and releasing produces three happy rebounds. Cosmetic activity continues in every pause state.

Eating uses crisp held poses with no crossfading and a rapid alternating-cheek rhythm, anchored to the lower belly to prevent sideways body jitter. Food stays in Paopao's right hand even when traveling left: hold, open, bite, close, alternate bulging cheeks, swallow and huge belly. The existing 3-second swallow and 3.6-second meal/poop timing remain intact. Sleeping cycles inhale, big C-shaped snore, exhale and inhale, lying face-up with one closed eye and a rounded breathing belly. Fountain crying raises the mouth over both eyes with tears on both sides. All new files are cached for offline play. Combat, rewards, upgrades, practice retaliation and cleanup timing are unchanged.

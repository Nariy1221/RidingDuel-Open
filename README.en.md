# Riding Duel Open

[简体中文](README.md) · **English**

Race for the first turn, then duel while you ride. Play against the computer or share a screen with a friend. Choose from six starter decks or build your own.

This source tree is **0.14.0**. The download table lists published versions.

## Download

| Windows version | Which one should I choose? |
| --- | --- |
| [0.9.1 source code](https://github.com/Nariy1221/RidingDuel-Open/archive/refs/tags/v0.9.1.zip) | Includes the final attack and crash timing fix. The first launch needs an internet connection to set up the game automatically. |
| [0.4.18 player bundle](https://github.com/Nariy1221/RidingDuel-Open/releases/tag/v0.4.18) | Choose this for offline setup. Download the file with `Play` in its name. Pick `x64` for most PCs or `arm64` for Windows on ARM. This version lacks track expansion support. |

[Alternate download on Lanzou](https://wwarn.lanzouw.com/b0waabwta) · Access code `1234`

## Start playing

1. Extract the archive and double-click `Start.cmd`, or use `StartPack.cmd` if you installed an asset pack. When the window says **游戏已就绪** (ready), open the **单人游玩** (solo) or **本机双人** (local multiplayer) link in Chrome or Edge. Keep the launcher window open.
2. Choose a track, Speed World and graphics quality on the pre-race screen. In solo mode, select your rider and deck separately and choose a deck and difficulty for the computer. Choose **组卡** to open the deck editor.
3. Select **准备起跑** (ready). In split-screen mode, the left player chooses the track. Riders are tied to seats. Each player picks a deck and confirms readiness.

![A Synchro Summon in the base game](docs/preview.jpg)

## Asset packs and tracks

The base game includes one circuit, 逐光环道, and supports full duels. A matching expansion adds **eight tracks for a total of nine**. The optional enhanced pack adds seven circuits and six reverse layouts, bringing the total to **22 choices**. Adding the anime WRGP course brings the total to **17 tracks and 23 layouts**, including six reverse layouts. It requires a build that supports `maps/enhanced`. Asset packs are separate from the source download.

**Optional WRGP coast** — The original 9.6 km circuit supports enhanced bridge, waterfront and harbor scenery. Add the matching `art/coast/` directory under `Pack/art/` without replacing the parent files, then restart and refresh. If the add-on is missing or invalid, the original scenery remains available.

**Optional WRGP course** — With compatible enhanced tracks and artwork installed, place the separate course folder at `Pack/maps/wrgp-anime/`, restart and refresh. Choose the 5.70 km waterfront course under WRGP. The original circuit remains available. Press F or use the top-right button to cycle through four chase views. Incomplete or mismatched files leave the existing tracks available.

| What you have | How to install it |
| --- | --- |
| Full pack with tracks | Extract it into the game folder. The `Pack` folder should sit beside `StartPack.cmd`. |
| An older pack and a tracks-only update | Keep your existing `Pack` folder. Extract the update into the game folder and merge matching folders. |

Restart with `StartPack.cmd`. Select a track on the pre-race screen and choose a direction where available. To import or export custom routes, open **设置** (settings) before the race.

**Update one track** — Install the matching game and enhanced pack first. Copy the supplied track folder into `Pack/maps/tracks/`, keeping its exact folder name. For example, `wii-mountain-rev` updates only the reverse mountain course. Restart with `StartPack.cmd` and refresh the page. Both players should use the same files for the selected track.

Each folder contains `map.json` and an optional `preview.jpg`. The menu uses the track preview first, then looks in `Pack/local/lobby/` for a fallback. Rider portraits also live there. You can still race without previews.

Still seeing one track? Check that `Pack/maps/` contains matching copies of `routes.json` and `themes.js`. Watch for an extra `Pack` folder inside the first one. [Asset pack guide in Chinese](PACKS.md)

## Controls and decks

- **Drive** with **W** to accelerate, **S** to brake and **A / D** to steer. The right player uses the arrow keys. Release the controls during a duel for automatic driving.
- **Play cards** by clicking them in your hand or on the field. Press **Space** to hide your hand.
- **Build decks** by opening `/decks` on the local multiplayer address. Import or export YDK files there. Export your decks before switching browsers or ports.

## Major updates

### 0.14.0 · CPU difficulty, cockpit and replays

- **Solo play.** Select Easy, Normal or Hard before the race. Easy retains the original strategy. Normal and Hard compare multiple lines of play before committing to summons, attacks and responses.
- **Cockpit.** Press **Z** by default to switch between the chase view and the two duel disks. Drag cards to a slot or hover to inspect them. Both disks and the live road view stay visible during animations.
- **Battle presentation.** Synchro beams, rings and consecutive summons have revised camera timing. Target markers follow cards, and group destruction finishes before the next attack plays. Toggle turn and damage announcements under 设置 → 演出.
- **Riding and layout.** Smoother pipe tracking, corrected start-line decisions and fixes for spinning or bouncing monsters. The road view adapts to wide and split screens. Menus, hands and the deck editor adjust to smaller windows.
- **Deck editor.** Filter by model availability or missing artwork, check model coverage, and import images individually or in batches. With an image source configured, the local server can fetch and cache missing artwork.
- **Settings and replays.** Remap keys, mix audio channels and manage local music. Under 设置 → 录像, automatic recording defaults to on. Changes apply from the next game. Open the library to watch recordings. A retention limit deletes the oldest recordings first. Back up important games and keep the version used to record them.
- **Diagnostics.** The lobby flags incompatible game and pack versions. Startup messages group issues by cause and explain their impact, with details in local logs. The developer console supports batch playback, annotations and feedback reproduction.

### 0.13.0 · What changed since 0.9.0?

These highlights cover 0.9.1 through 0.13.0. The base game supports full duels. Individual monster models, extra tracks and some sound effects require [optional assets](#asset-packs-and-tracks).

1. **Monster models and animation.** All 31 monster cards in 废二强化 and all 22 in 红莲魔强化 have matching models. Stardust Warrior rotates its hips to drive a punch, Quickdraw Synchron recoils after firing, and Trishula fires from all three heads. Monsters Special Summoned together enter one by one with voice cues, preserving Chain timing. A full list of supported monsters will follow in the online documentation.
2. **Scale and formation.** Body size now depends less on wingspan and tail length. Grounded, hovering and large flying monsters travel at different heights. Attackers close the height gap while defenders stay on course. Attack markers follow both torsos.
3. **Synchro Summons.** Rings scale to the summoned monster and sound cues follow the action. Other monsters keep their size. Under Settings → Battle presentation → Synchro Summon, choose the riding view (骑行原视角), a trackside close-up (赛道穿环特写) or the anime sequence (动画专场).
4. **Riders, D-Wheels and lighting.** Refined riders and bikes respond to changes in light at tunnel entrances and exits. The original 9.6 km WRGP course features a more detailed bay, harbor and bridge. The redesigned settings panel offers four art styles (original, anime recreation, modern anime and semi-realistic), with separate controls for monster materials and track lighting.
5. **New anime-inspired WRGP course.** Choose WRGP → 新童实野大奖赛·动画版 for a 5.70 km run from the waterfront stadium through blue and gold rings, elevated city roads and a sea bridge. The original circuit remains available.
6. **Smoother riding and cameras.** Both bikes follow smoother lines through corners. Chase cameras handle slopes and tunnels better, and wing beats cause less camera shake in the monster overview.
7. **A stronger sense of speed.** Air trails stretch under acceleration, shift during lane changes and fade under braking. Listen for passing bikes and echoes near pillars and gantries. Bikes keep moving during the final attack, and the losing rider enters the crash at their current speed.
8. **Camera controls.** Press **F** or click the top-right camera button to cycle through high chase, low rear-quarter, centered rear and rider close-up views. Select 怪兽全景 to see the formation and 返回追车 to return.
9. **Replays, logs and debugging.** Open 设置 → 本地录像 to watch the race start and duel from either seat, jump to a turn or inspect a key play. Export a diagnostic report from Settings or run `StartDev.cmd` to reproduce a scene in the developer console.

<details>
<summary>Version details and fixes (0.9.1–0.13.0)</summary>

#### 0.13.0 · Riding, battle visuals, settings and local replays

- **Settings**　The panel uses two columns on wide screens and one on narrow screens. Short lists now use radio buttons. Dropdowns for quality, track and monster style support keyboard navigation.
- Switch between four chase distances. The overview camera uses a stable pose to reduce movement from wing beats.
- Support two WRGP routes and refine starts, lane changes, braking, passing sounds and echoes.
- Improve Synchro framing and keep unrelated monsters at their usual size. Set cards use 80% opacity until hovered or playable. Playable cards glow gold.
- Attack markers now follow the torso of each monster as it moves, keeping the rings off raised wings and horns.
- Review key moments from either seat in local replays. Add a separate debugging console, diagnostics export and validation of monster scale and model selection.
- [Profile checks](docs/profile-audit.md) flag missing persistent effects and other unreviewed changes when models are replaced.

#### 0.12.0 · Animations for 52 monsters and a wider camera view

- **Attacks**　52 monsters now have individual animations and effect cues. Trishula fires three beams at once. Drill Warrior uses its wrist drill in close combat and launches it for direct attacks.
- **Formation and revival**　Grounded, hovering and large flying monsters take positions based on their size. Fixed an issue where Speed Warrior and its DEF could move out of view after Junk Synchron revived it.
- **Monster overview**　With monsters on the field, select 怪兽全景 to frame the formation, including monsters overhead and on the flanks. Select 返回追车 to return to the chase camera.

#### 0.11.0 · Individual animations for 28 monsters

- **Full-body movement**　28 monsters across the two enhanced decks now have individual animations. Stardust Warrior turns its hips and drives its shoulder into a punch. Quickdraw Synchron takes aim and recoils after firing. Bodies, wings and tails respond as riders accelerate, brake and turn.
- **Attack contact**　Melee effects follow the striking fist, claw or wrist blade. Ranged effects start at the muzzle, palm or other firing point. Attackers adjust for height differences while defenders stay in formation.
- **Transitions**　When a monster takes a hit, is destroyed or becomes Synchro Material during an attack, the next animation starts from its current pose. Cancelled attacks ease back into idle.

#### 0.10.0 · Monster movement and group summons

- **Formation** uses body size to place monsters so long wings and tails have less influence on scale. Monsters adjust their poses and spacing as riders accelerate, brake, turn and enter tunnels.
- **Combat and effects** keep defenders in formation while attackers adjust to the height difference. Melee impacts follow contact, and beam origins follow animated joints. Tributes, banishment and returns follow duel resolution.
- **Lighting** varies highlights across skin, armor and metal while preserving Defense Position colors and hit flashes. Riders and bikes adapt to changes in tunnel lighting.
- **Simultaneous Special Summons** show monsters one by one. Each named call plays with its entrance when available. Generic lines play once per group. Zone selection, Chains and triggers retain their original timing.

#### 0.9.1 · Final attack and crash

- Both bikes and the road keep moving during the winning attack. The crash animation starts at the losing rider’s last speed, so the transition stays smooth from either viewpoint.

</details>

### 0.9.0 · Monster formations, combat and Synchro selection

- **Formation and visibility** — Monsters spread around the bike at different heights. Crowded fields and low ceilings now trigger adjustments to spacing, camera position and nameplates. Pose and lighting updates take less work when the field is full.
- **Battle animations** — Destruction, banishment and changes of control have distinct transitions. Cancelling an attack during a replay or interrupting the Battle Phase clears the attacking copy.
- **Summons** — Raised summon rings above the road. Revived monsters use the monster animation and display a single icon when their effects are negated.
- **Synchro selection** — When the rules allow cards in hand as Synchro Materials, you can now select them in the preview.

### 0.8.1 · Chain prompts and draws

- Chain cards move out of the way when a choice is required. Your hand stays visible during draws, and new cards appear in sequence. Controls unlock once the animation ends.

### 0.8.0 · Deck building and Speed World

- **Decks** — Choose from 2,563 additional Normal, Quick-Play, Continuous, Equip and Ritual Spells. Speed World reserves the Field Zone. All six presets are unchanged.
- **Damage** — Activating a non-Speed Spell Card deals 2,000 damage to you under either Speed World. Setting it or using the effect of an already face-up card does not trigger this damage.
- **Field card details** — Hover over a Speed World before the race or its name during a duel to inspect the field card.
- **Duel controls** — Search by name or ID when declaring a card. The field summary shows cards revealed by ongoing effects. Keep the original game version for old replays.

### 0.7.0 · Pre-race setup, duel controls and track updates

- **Track loading** — The game loads track data separately, so routes, directions and previews can be updated independently for each circuit.
- **Before the race** — Choose a rider independently of your deck in solo mode. Check the track direction, Speed World rules and graphics quality before starting.
- **Hands and selection** — Browse long hands with the mouse wheel or side arrows. Switch long lists between a single row and four columns. Click outside the Extra Deck to close it unless a choice is required.
- **Card zones** — Open the Extra Deck, Graveyard or banished cards beside your hand. Select a highlighted card to activate its effect. Triggered effects have separate prompts. When reviving a monster, check whether the prompt asks for a card from your hand or a revival target.
- **Card details** — Hover over a card to check its monster type and Tuner status. Move into the panel to scroll through the text. During a duel, open **设置** and select **查看场况** for the field summary. Solo players can also switch to **本地双人** from this menu.

**Older replays** — Replay data now includes banished cards. Keep the version you used to record older matches and use it for playback to avoid a version mismatch.

**0.6.0 · Field controls, driving controls and audio**

- **Playing and attacking** — Drag a card from your hand onto an action and release to confirm. Normal Summons allow face-up Attack or Defense Position. Click an attack target directly on the field.
- **Synchro Summons and chains** — Pick a monster from the Extra Deck. Quick mode confirms a single valid material combination automatically and lets you choose when several are available. Effect prompts, chain displays and recovery after cancelling a selection have been improved.
- **Driving controls** — Held driving controls carry over when you cross the first-turn line.
- **Audio** — Drawing through an effect no longer interrupts the voice line explaining it. Background music transitions more smoothly through the countdown.

**0.5.0** adds track selection, custom routes and a distance indicator for the first-turn line. The game now tries to reconnect automatically. Rider transitions are smoother and draw animations better match voice cues.

Further reading in Chinese · [Advanced setup](docs/setup.md) · [Contributing](CONTRIBUTING.md) · [Third-party notices](THIRD_PARTY.md)

## Disclaimer

This independent community project is unaffiliated with the game publishers and does not speak for them. The project's own code is licensed under [AGPL-3.0-only](LICENSE). Third-party trademarks, characters, card art and audio belong to their respective owners. Only use or share assets you have permission to use or distribute. Rules and card effects may differ from the official game.

# Riding Duel Open

[简体中文](README.md) · **English**

Race for the first turn, then duel while you ride. Play against the computer or share a screen with a friend. Choose from six starter decks or build your own.

## Download

| Windows version | Which one should I choose? |
| --- | --- |
| [0.6.0 source from the main branch](https://github.com/Nariy1221/RidingDuel-Open/archive/refs/heads/main.zip) | Choose this for extra tracks. The first launch needs an internet connection to set up the game automatically. |
| [0.4.18 player bundle](https://github.com/Nariy1221/RidingDuel-Open/releases/tag/v0.4.18) | Choose this for offline setup. Download the file with `Play` in its name. Pick `x64` for most PCs or `arm64` for Windows on ARM. This version lacks track expansion support. |

[Alternate download on Lanzou](https://wwarn.lanzouw.com/b0waabwta) · Access code `1234`

## Start playing

1. Extract the archive and double-click `Start.cmd`, or use `StartPack.cmd` if you installed an asset pack. When the window says **游戏已就绪** (ready), open the **单人游玩** (solo) or **本机双人** (local multiplayer) link in Chrome or Edge. Keep the launcher window open.
2. Choose a rider and a Speed World, then select **准备起跑** (ready). Both players must confirm in split-screen mode.

![A Synchro Summon in the base game](docs/preview.jpg)

## Asset packs and tracks

The base game includes one circuit, 逐光环道, and supports full duels. A matching expansion for 0.6.0 adds **eight tracks for a total of nine**. The optional enhanced pack adds seven circuits and six reverse layouts, bringing the total to **22 choices**. It requires a build that supports `maps/enhanced`. Asset packs are separate from the source download.

| What you have | How to install it |
| --- | --- |
| Full pack with tracks | Extract it into the game folder. The `Pack` folder should sit beside `StartPack.cmd`. |
| An older pack and a tracks-only update | Keep your existing `Pack` folder. Extract the update into the game folder and merge matching folders. |

Restart with `StartPack.cmd`. Before the race, open **设置** (settings) to switch tracks or import and export custom routes. The host chooses the track in split-screen mode.

Still seeing one track? Check that `Pack/maps/` contains matching copies of `routes.json` and `themes.js`. Watch for an extra `Pack` folder inside the first one. [Asset pack guide in Chinese](PACKS.md)

## Controls and decks

- **Drive** with **W** to accelerate, **S** to brake and **A / D** to steer. The right player uses the arrow keys. Release the controls during a duel for automatic driving.
- **Play cards** by clicking them in your hand or on the field. Press **Space** to hide your hand.
- **Build decks** by opening `/decks` on the local multiplayer address. Import or export YDK files there. Export your decks before switching browsers or ports.

## Major updates

**0.6.0 · Field controls, enhanced tracks and audio**

- **Playing and attacking** — Drag a card from your hand onto an action and release to confirm. Normal Summons allow face-up Attack or Defense Position. Click an attack target directly on the field.
- **Synchro Summons and chains** — Pick a monster from the Extra Deck. Quick mode confirms a single valid material combination automatically and lets you choose when several are available. Effect prompts, chain displays and recovery after cancelling a selection have been improved.
- **Tracks** — The matching enhanced pack adds seven tracks and six reverse layouts for 22 choices in total. Held driving controls carry over when you cross the first-turn line.
- **Audio** — Compatible packs support rider-specific voice cues and riding, collision and duel sounds. Drawing through an effect no longer interrupts the voice line explaining it. Background music transitions more smoothly through the countdown.

**0.5.0** adds track selection, custom routes and a distance indicator for the first-turn line. The game now tries to reconnect automatically. Rider transitions are smoother and draw animations better match voice cues.

Further reading in Chinese · [Advanced setup](docs/setup.md) · [Contributing](CONTRIBUTING.md) · [Third-party notices](THIRD_PARTY.md)

## Disclaimer

This independent community project is unaffiliated with the game publishers and does not speak for them. The project's own code is licensed under [AGPL-3.0-only](LICENSE). Third-party trademarks, characters, card art and audio belong to their respective owners. Only use or share assets you have permission to use or distribute. Rules and card effects may differ from the official game.

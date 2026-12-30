# Riding Duel Open

[简体中文](README.md) · **English**

In a Riding Duel, your monsters can be trading blows while you and your opponent are still taking the same corner.

Riding Duel Open is an unofficial, open-source 3D game inspired by *Yu-Gi-Oh! 5D’s*. Race for the first turn on a Duel Runner, then draw cards, summon monsters and build Chains without leaving the track. Play against the computer or share a PC with a friend in split-screen mode.

[Download the latest release](https://github.com/Nariy1221/RidingDuel-Open/releases/latest) · [Quick start](#quick-start) · [Setup and troubleshooting](docs/setup.md) · [Contributing](CONTRIBUTING.md)

![A rider enters a bend as Synchro rings form ahead on the starting circuit](docs/preview.jpg)

## Quick start

1. On Windows, download and extract the source ZIP. Double-click `Start.cmd`. The first launch needs an internet connection to set up the runtime, card databases and rule scripts.
2. When the launcher says **游戏已就绪** (ready), open the **单人游玩** (solo) or **本机双人** (local multiplayer) URL in Chrome or Edge. Keep the launcher window open.
3. Pick a deck and a Speed World, then click **准备起跑** (Ready). In split-screen mode, both players must ready up. Accelerate when the countdown ends. The first rider across the line takes the first turn.

| Default controls | Action |
| --- | --- |
| W / S and A / D | Accelerate, brake and steer. The player on the right uses the arrow keys |
| Mouse | Select cards in your hand or on the field and choose attack targets |
| Space | Hide your hand |
| F | Cycle through chase cameras |
| Z | Open or close the cockpit |

## How a Riding Duel works

### Riding and Speed World

Both Duel Runners keep moving after the race for the first turn. Steer to overtake your opponent or release the driving keys to let the game handle the road while you choose your next card.

In Speed World I, you lose one Speed Counter (SPC) for every 1,000 damage taken in a single hit. In Speed World II, you keep your counters when you take damage. Spend 4 SPC to reveal Speed Spells in your hand and deal 800 damage per card, 7 to draw a card, or 10 to destroy a card on the field.

### Monster movement and formation

The game builds its basic monsters procedurally. It places ground units and low- and high-flying monsters at different heights according to their size and movement. The formation follows the curve of the road and descends when overhead clearance drops.

The animation system supports skeletal and vertex animation. When an attack is interrupted, the monster can transition from its current pose into a hit reaction, an exit or a recovery.

### Synchro Summoning

Tuners turn into rings. Stars represent the Levels of the other materials. The materials pass through the rings, a column of light opens up and the Synchro Monster appears. Each successive Summon uses its own set of materials to build the sequence.

Under **设置 → 演出** (Settings → Presentation), choose **骑乘视角** to stay with the rider, **赛道特写** for a trackside close-up of the rings, or **动画专场** for a dedicated Summon scene.

### Combat against moving targets

The target keeps moving after an attack declaration. A melee attacker closes the gap and adjusts its height while the defender stays with its rider. A beam can originate at a moving point on the attacker's skeleton and track the target at the other end.

When a distant opponent attacks from behind, the camera shows the attacking monster winding up, then cuts back to your side for the hit. Both riders keep their positions on the track.

### Card movement and Chains

You can follow a card as it moves between the Deck, hand, field, Graveyard and banishment. Set cards travel behind the rider and flip in place along their short edge. When the riders draw level, the two back rows move apart so you can pick the intended target.

The rules engine and the animation sequence run on separate timelines. Monsters summoned simultaneously can enter one at a time on screen while still counting as a single Summon event. Chains resolve in reverse order. If an effect destroys several monsters, they leave the scene before the next attack plays.

### Cockpit and Duel Disks

Press **Z** to see both Duel Disks. Drag a card from your hand to a zone or use a zone shortcut. The field stays visible and updates during Summons and Chains, with a live inset showing both riders on the road.

## Race and duel options

### Track and cameras

The game includes the 逐光环道 circuit and supports importing and exporting custom routes. Both vehicles and the chase camera follow the road geometry. Air trails stretch as you accelerate and shift with the bike as you change lanes.

Press **F** to cycle through high chase, low rear quarter, centered rear and rider close-up views. Select **怪兽全景** (Monster Overview) to frame the formation. The camera uses stable reference poses so a wingbeat doesn't make it zoom in and out.

### Computer opponents and deck building

Choose Easy, Normal or Hard. On Normal and Hard, the computer simulates alternative lines of play, weighing the resulting field, cards spent and available follow-ups before deciding how to play, attack or respond.

Pick separate decks for yourself and the computer from six presets. Open **组卡** (Deck Editor) to combine search filters, build a deck and import or export YDK files.

### Display, sound and controls

The 3D view and control layout adapt separately to narrow windows, ultrawide displays and split-screen play. Automatic graphics quality adjusts rendering resolution based on window size and recent frame rates.

Adjust voice, combat, driving and music volumes independently. You can rebind driving and duel controls. The game checks for conflicts before saving.

### Replays and debugging

Duels are recorded locally by default. Open **设置 → 录像** (Settings → Replays) to turn off automatic recording, set a retention limit or browse saved games. Switch perspectives during playback and jump to a turn or key action.

To reproduce a Chain or inspect an animation, run `StartDev.cmd` to open the separate development console. Set up a field, play a batch of scenarios and export feedback with markers.

## Contributing

Node.js runs the local server, Three.js draws the track and combat in the browser, and OCGCore handles duel rules and card effects. To trace an attack from a rules event to the screen, start with these modules.

| Module | Responsibility |
| --- | --- |
| [engine](engine/) | Interface with the duel core, handle legal actions and read results |
| [client](client/) | Process player input, update the field and sequence events |
| [effects](effects/) | Position monsters, animate them and calculate attack contact points |
| [racing](racing/) | Calculate track positions, vehicle motion and camera framing |

[Contribution guide](CONTRIBUTING.md) · [Report an issue](https://github.com/Nariy1221/RidingDuel-Open/issues) · [Third-party notices](THIRD_PARTY.md)

This independent community project is unaffiliated with the publishers. The project's own code is licensed under [AGPL-3.0-only](LICENSE). Third-party trademarks and works belong to their respective owners. Rules and card effects may differ from the official game.

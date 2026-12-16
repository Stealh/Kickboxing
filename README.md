# Apex Kickboxing

A single-player, side-view kickboxing game built with Canvas and Web Audio. You fight as Reyes in red against Costa in blue.

[Download the game](https://github.com/Stealh/Kickboxing/archive/refs/heads/main.zip), extract the ZIP, and open **index.html** in a modern browser. No installation or server needed. On a phone, use landscape orientation and hold the on-screen buttons.

| Input | Action |
| --- | --- |
| A / D or arrows | Step left / right |
| Space / S | Hold high guard / low guard |
| J / K | Jab / cross |
| U | Body hook |
| I / O | Low kick / high kick |
| P or Escape | Pause or resume |
| Enter | Start, resume, advance or rematch |

## Winning a bout

Three 90-second rounds. Deplete your opponent's health for a knockout. Otherwise each round awards 10 points to the fighter who deals more damage and 9 to the other, with 10 each for a tied round. Highest total wins. Each break restores 12 health and all stamina.

The gold bar shows stamina. Fatigue reduces power and can prevent an attack. Guarding slows recovery and blocked strikes drain stamina. High guard covers straight punches and high kicks. Low guard covers body hooks and low kicks. High kicks miss at very close range. Clean strikes interrupt attacks.

## Development

All rendering, controls and simulation code lives in index.html. The simulation runs in steps of at most 1/120 second. Edit the moves table to tune startup, recovery, range, damage, stamina cost and guard height. The game has no external assets or runtime dependencies.

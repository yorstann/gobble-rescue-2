# Gobble Rescue 2 — Flock United

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/yorstann/gobble-rescue-2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/yorstann/gobble-rescue-2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Entry for make.fun's **Make the best turkey escape game**
(`turkey-run-game-01`, $250 shared by the top 20).

The farmer sharpened his knife. Tom is running — but this time nobody
gets left behind: **eight friends in eight cages**, from the barnyard to
the river. Break every cage. Bring the whole flock home.

## The game

A side-scrolling escape through **eight zones** — **Barnyard**,
**Cornfield**, **Apple Orchard**, **Pumpkin Patch**, the **Farmhouse
Kitchen**, the **Night Woods**, **Dawn Market** and the **River &
Freedom Gate** — 3,200 m of running, from sunrise through night to dawn.

### New in v2

- **Glide** — hold jump after the double jump to slow-fall and steer;
  golden feathers refuel it.
- **Stomp** — press ↓ in mid-air to slam down, smashing pumpkins and
  crates, with a shockwave that shoves the farmer back.
- **Combo multiplier** — pickups and clean obstacle clears build ×2/×3/×4
  score; one hit resets it.
- **Springboards** — trampolines launch Tom to a high route dense with
  corn and golden feathers.
- **The hawk** — in the orchard it swoops on a telegraphed ground shadow;
  slide under it.
- **The tractor** — in the dawn market the farmer drives a tractor that
  closes in from behind; corn and decoys slow it down.
- **Flock perks** — every rescued bird grants a passive: richer corn,
  faster dash, longer glide, faster danger drain, wider stomp, +10%
  score, +1 heart, feather magnet. The flock shows in the HUD.
- **Pumpkin shield** — a pickup that absorbs one hit.
- **Seven endings** — by birds rescued (Lone Gobble, Half the Flock,
  Nearly Everyone, Every Bird Free), Golden Feather Master (all 8
  feathers), Speed Gobble (under par time) and the secret **Feast
  Crasher** (all 8 birds + all 8 feathers + under par). The title screen
  keeps an endings gallery of what you have unlocked.

### Kept from v1

- **Jump** (Space / ↑ / W / tap) — variable height, plus a double jump.
  **Slide** (↓ / S) under branches and market stalls. **Dash** (Shift) —
  a burst of speed with brief invulnerability. **Decoy** (C) — drop corn
  to send the farmer searching the wrong spot.
- **Hide** — hold ↓ inside a haystack, flour sack, bush, stall or reeds:
  the danger bar drains fast, but the farmer comes to poke the spot.
- **The farmer is not a timer:** he patrols, grows suspicious, searches
  and sprints as the danger bar fills. In the Night Woods a **farm dog**
  charges, then stops to sniff — hop it while it sniffs.
- **Dangers that grow:** fences, hay bales, scarecrows, pumpkins, the
  glowing **oven** and the swinging **carving knife** in the kitchen,
  stumps and log piles in the woods, creek gaps at the river.
- **Pickups:** corn (+50, pushes the farmer back), golden feathers (+150,
  refresh the double jump and dash), rare pie slices (+1 life).
- **Lives and danger:** 3 hearts, and a farmer-danger bar — hits cost a
  heart and pull the farmer closer; corn, hiding and decoys push him back.
- **Juice:** a skippable 3-panel intro story, an animated title screen
  with the flock running, zone intro banners, milestone banners, a
  day-progress bar (sun → moon → dawn), speed lines, landing dust,
  feather trails, slow-mo on cage breaks, combo popups, screen shake,
  farmer taunts, lantern light at night, falling leaves, fireflies,
  confetti, and synthesized WebAudio (gobbles, coin pops, a danger sting,
  a folk loop whose tempo follows the zone).

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play with keyboard or mouse/touch. No network
requests; all art is drawn in code and all sound is synthesized.
Best score and unlocked endings are kept in localStorage.

# emberfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/diraluckys/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/diraluckys/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Emberfall Duels is a complete two-keeper card battler that runs offline in a desktop browser: summon ember and tide spirits for mana, hide behind Guard spirits, strike with Rush attackers, cast Ember Bolt, Tide Mend and Spark Surge, and burn Sella, the Tide Keeper, from 24 life to zero before her tide puts your flame out. It has a title screen, a lamplit table showing both hands and both boards, readable cost/attack/life on every card, life and mana totals, an AI opponent that plays and attacks on its own turn, and victory and defeat screens with a rematch button.

## Run it

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand the entry in: game + screenshots + dossier
```

Controls: click a hand card to play it, click a glowing spirit then a target to attack, keys 1–7 pick hand cards, E ends the turn, Enter begins the duel.

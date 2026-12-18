// Emberfall Duels: a complete two-keeper card battler.
// Play minions for mana, attack with ready spirits, cast spells, and
// reduce the rival keeper from 24 life to zero before they do it to you.
// Construction note: the whole duel is one render() over plain state,
// so the screenshot boards and a real game share every code path.
import { buildDeck, freshCard } from "./cards.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed")) || (Date.now() % 2147483647);
function rng() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }

const MAX_BOARD = 5;
const MAX_HAND = 7;
let state;
let audio = null;

function newKeeper(name, sub, portrait, enemy) {
  return {
    name, sub, portrait, enemy, hp: 24, maxHp: 24,
    mana: 0, maxMana: 0, deck: buildDeck(rng), hand: [], board: [], fatigue: 0,
  };
}

function newGame() {
  state = {
    player: newKeeper("You, Ember Keeper", "keeper of the first flame", "♜", false),
    enemy: newKeeper("Sella, Tide Keeper", "keeper of the returning tide", "♞", true),
    turn: 0, phase: "title", selected: null, log: [],
  };
  for (let i = 0; i < 4; i++) { draw(state.player); draw(state.enemy); }
  log("The duel is set. Press Begin when you are ready.");
  render();
}

function log(text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 7);
}

function draw(keeper) {
  if (keeper.deck.length === 0) {
    keeper.fatigue += 1;
    keeper.hp -= keeper.fatigue;
    log(`${keeper.name} has no cards left and takes ${keeper.fatigue} fatigue.`);
    return;
  }
  if (keeper.hand.length < MAX_HAND) keeper.hand.push(keeper.deck.pop());
  else keeper.deck.pop();
}

function startTurn(keeper) {
  keeper.maxMana = Math.min(8, keeper.maxMana + 1);
  keeper.mana = keeper.maxMana;
  for (const minion of keeper.board) { minion.ready = true; minion.attacked = false; }
  draw(keeper);
}

function beginDuel() {
  state.phase = "player";
  state.turn = 1;
  startTurn(state.player);
  log("Turn 1 — your move. Play a card, then end your turn.");
  blip(660);
  render();
}

function checkEnd() {
  if (state.enemy.hp <= 0 && state.phase !== "over") {
    state.phase = "over"; state.won = true;
    log("Sella's tide goes out. You win the duel!");
  } else if (state.player.hp <= 0 && state.phase !== "over") {
    state.phase = "over"; state.won = false;
    log("Your flame gutters and dies. Sella wins.");
  }
  return state.phase === "over";
}

function playCard(keeper, card) {
  if (card.cost > keeper.mana) return false;
  if (!card.spell && keeper.board.length >= MAX_BOARD) return false;
  keeper.mana -= card.cost;
  keeper.hand = keeper.hand.filter((c) => c !== card);
  if (card.spell) return castSpell(keeper, card);
  const minion = { ...card, hp: card.life, ready: card.kw === "Rush", attacked: false };
  keeper.board.push(minion);
  log(`${keeper.enemy ? "Sella summons" : "You summon"} ${card.name} (${card.atk}/${card.life}).`);
  blip(keeper.enemy ? 330 : 520);
  return true;
}

function castSpell(keeper, card) {
  const foe = keeper.enemy ? state.player : state.enemy;
  if (card.spell === "damage") {
    const guards = foe.board.filter((m) => m.kw === "Guard");
    const target = guards[0] || foe.board.slice().sort((a, b) => b.atk - a.atk)[0];
    if (target && (keeper.enemy || target.atk >= 4)) {
      damageMinion(foe, target, card.amount);
      log(`${card.name} strikes ${target.name} for ${card.amount}.`);
    } else {
      foe.hp -= card.amount;
      log(`${card.name} hits ${foe.name} for ${card.amount}.`);
    }
  } else if (card.spell === "mend") {
    keeper.hp = Math.min(keeper.maxHp, keeper.hp + card.amount);
    draw(keeper);
    log(`${card.name} restores ${keeper.name} and draws a card.`);
  } else if (card.spell === "surge") {
    const target = keeper.board.slice().sort((a, b) => b.atk - a.atk)[0];
    if (!target) { keeper.mana += card.cost; keeper.hand.push(card); return false; }
    target.atk += card.amount;
    log(`${card.name} gives ${target.name} +${card.amount} attack.`);
  }
  blip(880);
  checkEnd();
  return true;
}

function damageMinion(owner, minion, amount) {
  minion.hp -= amount;
  if (minion.hp <= 0) {
    owner.board = owner.board.filter((m) => m !== minion);
    log(`${minion.name} is destroyed.`);
  }
}

function attack(attackerOwner, attacker, defenderOwner, defender) {
  attacker.attacked = true;
  attacker.ready = false;
  if (defender) {
    log(`${attacker.name} attacks ${defender.name}.`);
    damageMinion(defenderOwner, defender, attacker.atk);
    damageMinion(attackerOwner, attacker, defender.atk);
  } else {
    defenderOwner.hp -= attacker.atk;
    log(`${attacker.name} hits ${defenderOwner.name} for ${attacker.atk}.`);
  }
  blip(220);
  checkEnd();
}

function legalTargets() {
  const guards = state.enemy.board.filter((m) => m.kw === "Guard");
  return guards.length ? guards : state.enemy.board;
}

function onHandCard(card) {
  if (state.phase !== "player") return;
  if (playCard(state.player, card)) render();
}

function onPlayerMinion(minion) {
  if (state.phase !== "player" || !minion.ready || minion.attacked) return;
  state.selected = state.selected === minion ? null : minion;
  render();
}

function onEnemyTarget(minion) {
  if (state.phase !== "player" || !state.selected) return;
  if (minion && !legalTargets().includes(minion)) return;
  if (!minion && state.enemy.board.some((m) => m.kw === "Guard")) return;
  const attacker = state.selected;
  state.selected = null;
  attack(state.player, attacker, state.enemy, minion);
  render();
}

function endTurn() {
  if (state.phase !== "player") return;
  state.selected = null;
  state.phase = "enemy";
  log("Sella takes her turn…");
  render();
  setTimeout(enemyTurn, params.has("shot") ? 0 : 650);
}

function enemyTurn() {
  const foe = state.enemy;
  startTurn(foe);
  // Play the most expensive affordable cards first.
  let played = true;
  while (played && !checkEnd()) {
    played = false;
    const options = foe.hand.filter((c) => c.cost <= foe.mana &&
      (c.spell || foe.board.length < MAX_BOARD)).sort((a, b) => b.cost - a.cost);
    if (options.length && playCard(foe, options[0])) played = true;
  }
  // Attack: clear Guards, trade up when profitable, otherwise go face.
  for (const minion of [...foe.board]) {
    if (!minion.ready || minion.attacked || checkEnd()) continue;
    const guards = state.player.board.filter((m) => m.kw === "Guard");
    const pool = guards.length ? guards : state.player.board;
    const kill = pool.filter((m) => m.hp <= minion.atk && m.atk >= 3)
      .sort((a, b) => b.atk - a.atk)[0];
    attack(foe, minion, state.player, guards[0] || kill || null);
  }
  if (!checkEnd()) {
    state.turn += 1;
    state.phase = "player";
    startTurn(state.player);
    log(`Turn ${state.turn} — your move.`);
  }
  render();
}

function blip(freq) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    osc.type = "triangle";
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
    osc.connect(gain).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + 0.2);
  } catch { /* sound is optional */ }
}

// ---------- rendering ----------
function cardEl(card, opts = {}) {
  const el = document.createElement("div");
  el.className = "card" + (card.spell ? " spell" : "") + (opts.cls ? " " + opts.cls : "");
  el.innerHTML =
    `<div class="cost"><b>${card.cost}</b></div>` +
    (card.kw ? `<div class="kw">${card.kw}</div>` : "") +
    `<div class="art">${card.art}</div>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="ctext">${card.text}</div>` +
    (card.spell ? "" :
      `<div class="stats"><span class="atk">${card.atk}</span>` +
      `<span class="life${opts.hurt ? " hurt" : ""}">${opts.hp ?? card.life}</span></div>`);
  if (opts.onClick) el.addEventListener("click", opts.onClick);
  return el;
}

function heroEl(keeper, targetable) {
  const row = document.createElement("div");
  row.className = "hero" + (keeper.enemy ? " enemy" : "") + (targetable ? " targetable" : "");
  row.innerHTML =
    `<div class="portrait">${keeper.portrait}</div>` +
    `<div><div class="name">${keeper.name}</div><div class="sub">${keeper.sub}</div></div>` +
    `<div class="hp">♥ ${Math.max(0, keeper.hp)}</div>`;
  if (targetable) row.addEventListener("click", () => onEnemyTarget(null));
  return row;
}

function manaEl(keeper) {
  const wrap = document.createElement("div");
  wrap.className = "mana";
  wrap.innerHTML = `<span>Mana ${keeper.mana}/${keeper.maxMana}</span>` +
    Array.from({ length: keeper.maxMana }, (_, i) =>
      `<span class="gem${i < keeper.mana ? "" : " spent"}"></span>`).join("");
  return wrap;
}

function render() {
  const { player, enemy } = state;
  const aiming = state.phase === "player" && state.selected;
  const targets = aiming ? legalTargets() : [];

  const enemyRow = $("enemy-row");
  enemyRow.replaceChildren(heroEl(enemy, aiming && !enemy.board.some((m) => m.kw === "Guard")),
    manaEl(enemy));
  const deckTag = document.createElement("div");
  deckTag.className = "deck-count";
  deckTag.textContent = `Deck ${enemy.deck.length} · Hand ${enemy.hand.length}`;
  enemyRow.append(deckTag);

  $("enemy-hand").replaceChildren(...enemy.hand.map(() => {
    const back = document.createElement("div");
    back.className = "card-back"; back.textContent = "✦";
    return back;
  }));

  $("enemy-board").replaceChildren(...enemy.board.map((minion) =>
    cardEl(minion, {
      hp: minion.hp, hurt: minion.hp < minion.life,
      cls: targets.includes(minion) ? "targetable" : "",
      onClick: () => onEnemyTarget(minion),
    })));

  $("player-board").replaceChildren(...player.board.map((minion) =>
    cardEl(minion, {
      hp: minion.hp, hurt: minion.hp < minion.life,
      cls: state.selected === minion ? "selected"
        : minion.ready && !minion.attacked && state.phase === "player" ? "ready"
        : !minion.ready ? "sleeping" : "",
      onClick: () => onPlayerMinion(minion),
    })));

  const playerRow = $("player-row");
  playerRow.replaceChildren(heroEl(player, false), manaEl(player));
  const myDeck = document.createElement("div");
  myDeck.className = "deck-count";
  myDeck.textContent = `Deck ${player.deck.length} · Board ${player.board.length}/${MAX_BOARD}`;
  playerRow.append(myDeck);

  $("player-hand").replaceChildren(...player.hand.map((card) =>
    cardEl(card, {
      cls: card.cost > player.mana || state.phase !== "player" ? "unaffordable" : "",
      onClick: () => onHandCard(card),
    })));

  $("turn-banner").textContent =
    state.phase === "title" ? "A duel of ember and tide"
    : state.phase === "over" ? (state.won ? "Victory" : "Defeat")
    : state.phase === "enemy" ? "Sella's turn"
    : state.selected ? "Choose a target" : `Your turn · round ${state.turn}`;

  $("score-box").innerHTML =
    `<b>Score</b><br>You ♥ ${Math.max(0, player.hp)} — Sella ♥ ${Math.max(0, enemy.hp)}` +
    `<br>Round ${Math.max(1, state.turn)} · Spirits ${player.board.length} vs ${enemy.board.length}`;
  $("log").replaceChildren(...state.log.map((line) => {
    const div = document.createElement("div");
    div.textContent = line;
    return div;
  }));
  $("end-turn").disabled = state.phase !== "player";
  renderOverlay();
}

function renderOverlay() {
  const overlay = $("overlay");
  if (state.phase === "title") {
    overlay.className = "show";
    overlay.innerHTML =
      `<div class="panel"><div class="sigil">🔥</div><h2>EMBERFALL DUELS</h2>` +
      `<p>Two keepers, twenty cards each, one table. Summon ember and tide spirits, ` +
      `guard your flame, and burn Sella, the Tide Keeper, down to zero life.</p>` +
      `<div class="rules"><div><b>24</b>life each</div><div><b>+1</b>mana a round</div>` +
      `<div><b>5</b>spirits a board</div><div><b>Guard</b>blocks attacks</div></div>` +
      `<button id="begin" type="button">Begin the duel</button></div>`;
    $("begin").addEventListener("click", beginDuel);
  } else if (state.phase === "over") {
    overlay.className = "show";
    overlay.innerHTML =
      `<div class="panel"><div class="sigil">${state.won ? "🏆" : "🌊"}</div>` +
      `<h2 class="${state.won ? "" : "tide"}">${state.won ? "VICTORY" : "DEFEAT"}</h2>` +
      `<p>${state.won
        ? `Sella's tide retreats before your flame. You finish on ${Math.max(0, state.player.hp)} life after ${state.turn} rounds.`
        : `The tide closes over your last ember after ${state.turn} rounds. Shuffle up and duel again.`}</p>` +
      `<div class="rules"><div><b>${Math.max(0, state.player.hp)}</b>your life</div>` +
      `<div><b>${Math.max(0, state.enemy.hp)}</b>Sella's life</div>` +
      `<div><b>${state.turn}</b>rounds played</div></div>` +
      `<button id="again" type="button">Duel again</button></div>`;
    $("again").addEventListener("click", () => { newGame(); beginDuel(); });
  } else {
    overlay.className = "";
    overlay.innerHTML = "";
  }
}

// Curated boards for screenshots: ?shot=title|play|win|loss
function shotState(kind) {
  newGame();
  const p = state.player, e = state.enemy;
  p.board = [freshCard("ash-fox", "s1"), freshCard("coal-golem", "s2"), freshCard("lantern-wisp", "s3")];
  e.board = [freshCard("tide-sprite", "s4"), freshCard("reef-knight", "s5"), freshCard("cinder-imp", "s6")];
  p.board[1].hp = 3; e.board[0].hp = 2;
  for (const m of [...p.board, ...e.board]) { m.ready = true; }
  p.hand = [freshCard("storm-heron", "s7"), freshCard("ember-bolt", "s8"),
            freshCard("tide-mend", "s9"), freshCard("phoenix-kin", "s10")];
  e.hand = [freshCard("ash-fox", "s11"), freshCard("spark-surge", "s12"), freshCard("magma-turtle", "s13")];
  p.maxMana = 5; p.mana = 5; e.maxMana = 5; e.mana = 2;
  p.hp = 17; e.hp = 14; state.turn = 5;
  state.log = ["Lantern Wisp singes Tide Sprite.", "Sella summons Reef Knight (Guard).",
               "Turn 5 — your move, 5 mana."];
  if (kind === "play") state.phase = "player";
  if (kind === "win") { state.phase = "over"; state.won = true; e.hp = 0; p.hp = 9; }
  if (kind === "loss") { state.phase = "over"; state.won = false; p.hp = 0; e.hp = 6; }
  render();
}

$("end-turn").addEventListener("click", endTurn);
$("new-game").addEventListener("click", () => { newGame(); beginDuel(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "e" || event.key === "E") endTurn();
  if (event.key === "Enter" && state.phase === "title") beginDuel();
  const index = Number(event.key) - 1;
  if (index >= 0 && index < state.player.hand.length) onHandCard(state.player.hand[index]);
});

const shot = params.get("shot");
if (shot) shotState(shot); else newGame();

// The Emberfall card pool: ember spirits, tide spirits and three spells.
// Every card is an original design; cost is mana, atk/life are combat stats.
export const CARD_POOL = [
  { id: "cinder-imp", name: "Cinder Imp", cost: 1, atk: 2, life: 1, art: "♨", kw: "Rush", text: "Rush. Attacks at once." },
  { id: "ash-fox", name: "Ash Fox", cost: 2, atk: 3, life: 2, art: "🦊", text: "Quick paws, quicker teeth." },
  { id: "tide-sprite", name: "Tide Sprite", cost: 2, atk: 2, life: 3, art: "💧", text: "It hums the harbour bell." },
  { id: "coal-golem", name: "Coal Golem", cost: 3, atk: 2, life: 5, art: "🪨", kw: "Guard", text: "Guard. Enemies must hit it first." },
  { id: "lantern-wisp", name: "Lantern Wisp", cost: 3, atk: 4, life: 3, art: "🏮", text: "It lights the way to trouble." },
  { id: "reef-knight", name: "Reef Knight", cost: 4, atk: 4, life: 5, art: "🐚", kw: "Guard", text: "Guard. A shell that fights back." },
  { id: "storm-heron", name: "Storm Heron", cost: 4, atk: 5, life: 4, art: "🪶", kw: "Rush", text: "Rush. Arrives with the thunder." },
  { id: "magma-turtle", name: "Magma Turtle", cost: 5, atk: 4, life: 8, art: "🐢", kw: "Guard", text: "Guard. Slow, warm, immovable." },
  { id: "phoenix-kin", name: "Phoenix Kin", cost: 6, atk: 7, life: 6, art: "🔥", text: "Every ending is a rehearsal." },
  { id: "ember-bolt", name: "Ember Bolt", cost: 2, spell: "damage", amount: 3, art: "⚡", text: "Deal 3 damage to any target." },
  { id: "tide-mend", name: "Tide Mend", cost: 3, spell: "mend", amount: 6, art: "🌊", text: "Restore 6 life to your keeper. Draw a card." },
  { id: "spark-surge", name: "Spark Surge", cost: 1, spell: "surge", amount: 2, art: "✦", text: "Give a friendly spirit +2 attack." },
];

// A fair 20-card deck for each keeper: cheap spirits early, finishers late.
const DECK_LIST = [
  "cinder-imp", "cinder-imp", "ash-fox", "ash-fox", "tide-sprite", "tide-sprite",
  "coal-golem", "coal-golem", "lantern-wisp", "lantern-wisp", "reef-knight",
  "storm-heron", "magma-turtle", "phoenix-kin", "ember-bolt", "ember-bolt",
  "tide-mend", "spark-surge", "spark-surge", "reef-knight",
];

export function buildDeck(rng) {
  const byId = new Map(CARD_POOL.map((card) => [card.id, card]));
  const deck = DECK_LIST.map((id, i) => ({ ...byId.get(id), uid: `${id}-${i}` }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function freshCard(id, uid) {
  const base = CARD_POOL.find((card) => card.id === id);
  return { ...base, uid, hp: base.life, ready: false, attacked: false };
}

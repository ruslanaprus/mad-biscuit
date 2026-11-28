export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createRound(pool, count, previous = [], random = Math.random) {
  if (!Number.isInteger(count) || count < 6 || count > 9) throw new RangeError('Choose 6–9 pairs.');
  const recent = new Set(previous);
  const shuffled = shuffle(pool, random);
  const candidates = [...shuffled.filter(item => !recent.has(item.id)), ...shuffled.filter(item => recent.has(item.id))];
  const groups = new Set();
  const chosen = [];
  for (const item of candidates) {
    if (groups.has(item.family)) continue;
    groups.add(item.family);
    chosen.push(item);
    if (chosen.length === count) break;
  }
  if (chosen.length !== count) throw new RangeError('Not enough visually distinct biscuits.');
  const names = shuffle(chosen, random);
  let pictures = shuffle(chosen, random);
  // No matching pair begins directly opposite itself.
  for (let attempt = 0; attempt < 20 && pictures.some((item, i) => item.id === names[i].id); attempt++) pictures = shuffle(chosen, random);
  if (pictures.some((item, i) => item.id === names[i].id)) pictures = [...names.slice(1), names[0]];
  return { names, pictures };
}

export class Game {
  constructor() {
    this.score = 0;
    this.streak = 0;
    this.best = 0;
    this.roundNumber = 0;
    this.matched = new Set();
    this.selection = null;
    this.locked = false;
    this.ids = new Set();
  }
  beginRound(round) {
    this.ids = new Set(round.names.map(item => item.id));
    this.matched = new Set();
    this.selection = null;
    this.locked = false;
    this.roundNumber++;
  }
  select(side, id) {
    if (this.locked || !['name', 'picture'].includes(side) || !this.ids.has(id) || this.matched.has(id)) return { type: 'ignored' };
    if (!this.selection || this.selection.side === side) {
      this.selection = this.selection?.id === id && this.selection.side === side ? null : { side, id };
      return { type: 'selection' };
    }
    const first = this.selection;
    this.selection = null;
    if (first.id === id) {
      this.matched.add(id);
      this.score++;
      this.streak++;
      this.best = Math.max(this.best, this.streak);
      return { type: 'correct', id, complete: this.matched.size === this.ids.size };
    }
    this.streak = 0;
    this.locked = true;
    return { type: 'wrong', first, second: { side, id } };
  }
  unlock() { this.locked = false; }
}

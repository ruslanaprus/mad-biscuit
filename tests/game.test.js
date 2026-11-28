import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, Game } from '../game.js';
import { BISCUITS } from '../biscuits.js';
import { access, readFile } from 'node:fs/promises';

test('6–9 pairs: unique biscuits and visual families, shuffled into two matching sets without aligned answers', () => {
  for (const count of [6, 7, 8, 9]) for (let i = 0; i < 50; i++) {
    const round = createRound(BISCUITS, count);
    assert.equal(round.names.length, count);
    assert.equal(round.pictures.length, count);
    assert.equal(new Set(round.names.map(item => item.family)).size, count);
    assert.deepEqual(new Set(round.names.map(item => item.id)), new Set(round.pictures.map(item => item.id)));
    assert.ok(round.names.every((item, index) => item.id !== round.pictures[index].id));
  }
  assert.throws(() => createRound(BISCUITS, 5), RangeError);
  assert.throws(() => createRound(BISCUITS, 10), RangeError);
});

test('correct pairs work in either order and cannot be counted twice', () => {
  const game = new Game();
  const round = createRound(BISCUITS, 6);
  game.beginRound(round);
  const id = round.names[0].id;
  assert.equal(game.select('picture', id).type, 'selection');
  assert.equal(game.select('name', id).type, 'correct');
  assert.equal(game.score, 1);
  assert.equal(game.streak, 1);
  assert.equal(game.select('name', id).type, 'ignored');
  assert.equal(game.score, 1);
});

test('same-column changes and deselection are not mistakes; mismatches reset only the streak and lock rapid input', () => {
  const game = new Game();
  const round = createRound(BISCUITS, 6);
  const [a,b,c] = round.names.map(item => item.id);
  game.beginRound(round);
  game.select('name', a); game.select('picture', a);
  game.select('name', b); game.select('name', c);
  assert.equal(game.streak, 1);
  assert.equal(game.selection.id, c);
  game.select('name', c);
  assert.equal(game.selection, null);
  game.select('name', b);
  assert.equal(game.select('picture', c).type, 'wrong');
  assert.equal(game.streak, 0);
  assert.equal(game.score, 1);
  assert.equal(game.best, 1);
  assert.equal(game.select('name', b).type, 'ignored');
  game.unlock();
  game.select('name', b);
  assert.equal(game.select('picture', b).type, 'correct');
});

test('clearing a round reports completion and the next round preserves points and streak', () => {
  const game = new Game();
  const round = createRound(BISCUITS, 6);
  game.beginRound(round);
  for (const [i,item] of round.names.entries()) {
    game.select('name',item.id);
    assert.equal(game.select('picture',item.id).complete,i===5);
  }
  game.beginRound(createRound(BISCUITS,6,round.names.map(item=>item.id)));
  assert.equal(game.score,6);
  assert.equal(game.streak,6);
  assert.equal(game.roundNumber,2);
  assert.equal(game.matched.size,0);
  assert.equal(game.select('name','unknown').type,'ignored');
});

test('every catalogue image exists and production entry uses local assets', async () => {
  assert.equal(new Set(BISCUITS.map(item=>item.id)).size,BISCUITS.length);
  for (const item of BISCUITS) await access(new URL('../'+item.image,import.meta.url));
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(!html.includes('https://'));
});

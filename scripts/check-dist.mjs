import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { BISCUITS } from '../dist/biscuits.js';

const dist = new URL('../dist/', import.meta.url);
const required = [
  'index.html', 'styles.css', 'app.js', 'game.js', 'biscuits.js',
  'assets/favicon.svg', 'assets/mascot.svg',
  ...BISCUITS.map(biscuit => biscuit.image),
];

await Promise.all(required.map(async file => {
  const url = new URL(file, dist);
  assert.ok(url.href.startsWith(dist.href), `Asset is outside dist/: ${file}`);
  const info = await stat(url);
  assert.ok(info.isFile() && info.size > 0, `Missing or empty deployment file: ${file}`);
}));

console.log(`Deployment ready: ${BISCUITS.length} biscuit images and all required static files are present in dist/.`);

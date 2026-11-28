import { cp, mkdir, rm } from 'node:fs/promises';
const project = new URL('../', import.meta.url);
const dist = new URL('dist/', project);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js', 'game.js', 'biscuits.js', 'assets']) {
  await cp(new URL(file, project), new URL(file, dist), { recursive: true });
}
console.log('Built standalone static game in dist/');

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (path) => readFileSync(path, 'utf8');
const html = read('index.html');
const css = read('scene.css');
const card = read('card.js');
const { notes } = JSON.parse(read('wishes.json'));
const midnight = Date.parse(html.match(/datetime="([^"]+)"/)?.[1]);
assert.ok(Number.isFinite(midnight));
assert.equal(notes.length, 4);
for (const [title, body] of notes) assert.ok(title && body);
assert.ok(!html.includes('id="preview"'));
assert.ok(!html.includes('data:image/webp'));
assert.ok(!css.includes('base64,'));
assert.ok(
  html.includes('./scene.css') && html.includes('./effects.js') && html.includes('./card.js'),
);
assert.ok(html.indexOf('./effects.js') < html.indexOf('./card.js'));
const paths = new Set(
  [
    ...[html, css, card].join('\n').matchAll(/["'](\.\/[\w./-]+\.(?:webp|woff2|json|js|css))["']/g),
  ].map((m) => m[1]),
);
for (const path of paths) assert.ok(existsSync(path), 'Missing ' + path);
assert.equal([...paths].filter((p) => p.endsWith('.webp')).length, 5);
assert.equal([...paths].filter((p) => p.endsWith('.woff2')).length, 8);
new Function(read('effects.js') + '\n' + card);
console.log('Static files, scripts and four notes checked.');

const source = readFileSync('dist/server/index.js');
const { default: worker } = await import(
  'data:text/javascript;base64,' + source.toString('base64')
);
const original = Date.now;
const get = (path) => worker.fetch(new Request('https://example.test/' + path));
try {
  for (const offset of [-86400000, -1, 0, 1, 86400000]) {
    Date.now = () => midnight + offset;
    const page = await (await get('?preview=true#preview')).text();
    assert.ok(!page.includes('SERVER_TIME'));
    assert.ok(!page.includes('id="preview"'));
    assert.ok(!page.includes('<script src=') && !page.includes('./scene.css'));
    assert.ok(page.includes('data:font/woff2;base64,'));
    assert.ok(!notes.some(([title, msg]) => page.includes(title) || page.includes(msg)));
    const scripts = [...page.matchAll(/<script>([\s\S]+?)<\/script>/g)];
    assert.equal(scripts.length, 2);
    new Function(scripts.map((m) => m[1]).join('\n'));
    const response = await get('midnight?date=2099-01-01&preview=1');
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    const info = await response.json();
    assert.equal(info.now, midnight + offset);
    if (offset < 0) assert.deepEqual(Object.keys(info), ['now']);
    else {
      assert.deepEqual(info.contents.notes, notes);
      for (const k of ['cake', 'gifts'])
        assert.match(info.contents[k], /^data:image\/webp;base64,/);
    }
  }
  for (const path of ['wishes.json', 'Preview.html', 'art/cake.webp', 'worker.js']) {
    assert.equal((await get(path)).status, 404);
  }
  console.log('Worker release time, private payload, assets and preview restrictions checked.');
} finally {
  Date.now = original;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => fs.readFileSync(root + p, 'utf8');

test('every bean has deterministic, self-contained SVG artwork and consistent public metadata', () => {
  const beans = JSON.parse(read('catalog/beans.json'));
  const publicBeans = JSON.parse(read('data/beans.json'));
  const index = JSON.parse(read('data/index.json'));
  assert.deepEqual(publicBeans, index.beans);
  const before = {};
  for (const [id, { match, ...b }] of Object.entries(beans)) {
    assert.deepEqual(publicBeans[id], b);
    assert.equal(b.image, `img/beans/${id}.svg`);
    const svg = read('web/' + b.image);
    assert.match(svg, /width="960" height="960" viewBox="0 0 960 960"/);
    assert.doesNotMatch(svg, /DAILY BREW|COLLECTION|ROASTER \/ BAG NOTES|GREEN-COFFEE NOTES|ORIGIN &amp; PROCESS|Original catalogue artwork/i);
    if (id === 'esmeralda') assert.match(svg, /M700 0H960V340Q870 65 700 0/);
    assert.match(svg, /aria-labelledby="title desc"/);
    assert.match(svg, /<title id="title">/);
    assert.doesNotMatch(svg.replace('xmlns="http://www.w3.org/2000/svg"', ''), /<script|<foreignObject|<image|https?:\/\/|onload=|<animate/i);
    before[id] = svg;
    if (b.source === 'Commercial') assert.ok(b.bagNotes?.length, id + ' needs verified bag notes');
  }
  for (const brew of index.brews) {
    const detail = JSON.parse(read(`data/brews/${brew.slug}.json`));
    assert.deepEqual(detail.bean, brew.bean ? { id: brew.bean, ...publicBeans[brew.bean] } : null);
  }
  execFileSync(process.execPath, [root + 'scripts/bean-art.mjs']);
  for (const [id, svg] of Object.entries(before)) assert.equal(read(`web/img/beans/${id}.svg`), svg);
  assert.deepEqual(beans.eltambo.bagNotes, ['Lychee', 'Oolong', 'Mango']);
  assert.equal(beans.geshavillage.roaster, undefined); // no invented packaging identity
});

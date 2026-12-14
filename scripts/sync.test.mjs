import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('curated Pulsar Mini correction recalculates beverage EY without changing other brews', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-pulsar-test-'));
  try {
    for (const d of ['scripts', 'catalog', 'raw', 'data']) fs.mkdirSync(path.join(root, d));
    fs.copyFileSync(fileURLToPath(new URL('./sync.mjs', import.meta.url)), path.join(root, 'scripts/sync.mjs'));
    const catalogs = {
      beans: { huakui: { name: 'Ethiopia Guji Hambella Natural' } },
      brews: { brews: Object.fromEntries([1, 2, 3, 4].map(i => [`session-${i}`, { brewer: 'PulsarMini', roast: 'batch-b', formula: 'beverage' }])) },
      brewers: { Switch: { formula: 'immersion' }, PulsarMini: { formula: 'beverage' } },
      gear: {}, roasts: { roasts: { 'batch-b': { bean: 'huakui', label: 'Guji Hambella B', date: '2026-11-15' } } },
    };
    for (const [name, data] of Object.entries(catalogs)) fs.writeFileSync(path.join(root, 'catalog', name + '.json'), JSON.stringify(data));
    [{}, { tds_percent: null }, { beverage_g: null }, { dose_g: 0 }, {}].forEach((extra, i) => {
      fs.writeFileSync(path.join(root, 'raw', `brew-${i}.json`), JSON.stringify({
        id: `test-session-${i + 1}`, created_at: `2026-12-01T00:0${i}:00Z`, status: 'complete', brewer: 'Switch',
        dose_g: 15, water_ml: 210.4, beverage_g: 169.8, tds_percent: 1.59,
        extraction_percent: 22.70, extraction_formula: 'immersion', ...extra,
      }));
    });
    execFileSync(process.execPath, [path.join(root, 'scripts/sync.mjs')]);
    const { brews } = JSON.parse(fs.readFileSync(path.join(root, 'data/index.json')));
    assert.equal(brews[0].ey, 18);
    assert.equal(brews[0].formula, 'beverage');
    assert.equal(brews[0].brewer, 'PulsarMini');
    assert.equal(brews[0].roast, 'batch-b');
    assert.equal(brews[0].bean, 'huakui');
    for (const b of brews.slice(1, 4)) assert.equal(b.ey, null);
    assert.equal(brews[4].ey, 22.70);
    assert.equal(brews[4].formula, 'immersion');
    assert.equal(brews[4].brewer, 'Switch');
    const detail = JSON.parse(fs.readFileSync(path.join(root, 'data/brews', brews[0].slug + '.json')));
    assert.equal(detail.ey, 18);
    const row = fs.readFileSync(path.join(root, 'data/brews.csv'), 'utf8').split('\n')[1];
    assert.deepEqual(row.split(',').slice(11, 14), ['1.59', '18', 'beverage']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('confirmed early finish crops all curve outputs before smoothing', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-trim-test-'));
  try {
    for (const d of ['scripts', 'catalog', 'raw', 'data']) fs.mkdirSync(path.join(root, d));
    fs.copyFileSync(fileURLToPath(new URL('./sync.mjs', import.meta.url)), path.join(root, 'scripts/sync.mjs'));
    const catalogs = { beans: {}, brews: { brews: { 'session-1': { time: 180, beverage: 211.2 } } }, brewers: { Switch: { formula: 'immersion' } }, gear: {}, roasts: { roasts: {} } };
    for (const [name, data] of Object.entries(catalogs)) fs.writeFileSync(path.join(root, 'catalog', name + '.json'), JSON.stringify(data));
    const record = { id: 'test-session-1', created_at: '2026-12-01T00:57:54Z', status: 'complete', brewer: 'Switch', dose_g: 15, water_ml: 252.4, beverage_g: 201.5, tds_percent: 1.14, extraction_percent: 19.45, elapsed_ms: 216726, probe_trace: {} };
    fs.writeFileSync(path.join(root, 'raw/brew-test.json'), JSON.stringify(record));
    const rows = ['t_ms,weight_g,probe_c,out_g'];
    for (let t = 0; t <= 217000; t += 100) rows.push(`${t},${t <= 180000 ? 250 : 9999},${t <= 180000 ? 76 : 9999},${t <= 180000 ? 211 : 9999}`);
    fs.writeFileSync(path.join(root, 'raw/brew-test-session-1-trace.csv'), rows.join('\n'));
    execFileSync(process.execPath, [path.join(root, 'scripts/sync.mjs')]);
    const { brews: [b] } = JSON.parse(fs.readFileSync(path.join(root, 'data/index.json')));
    assert.equal(b.time, 180);
    assert.equal(b.beverage, 211.2);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'raw/brew-test.json'))).beverage_g, 201.5);
    assert.equal(b.ey, 19.45);
    assert.equal(b.peak, 76);
    const trace = JSON.parse(fs.readFileSync(path.join(root, 'data/traces', b.slug + '.json')));
    for (const series of [trace, b.thumb]) {
      assert.equal(series.t.at(-1), 180);
      assert.ok(series.t.every(t => t <= 180));
      assert.ok(series.w.every(w => w === 250));
      assert.ok(series.p.every(p => p === 76));
      assert.ok(series.o.every(o => o === 211));
    }
    const csv = fs.readFileSync(path.join(root, 'data/csv', b.slug + '.csv'), 'utf8').trim().split('\n');
    assert.equal(csv.at(-1), '180.0,250,76,211');
    assert.ok(!csv.some(row => row.includes('9999')));
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'data/brews', b.slug + '.json'))).time, 180);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('finished brews do not require TDS; unfinished sessions stay private', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-sync-test-'));
  try {
    for (const d of ['scripts', 'catalog', 'raw', 'data']) fs.mkdirSync(path.join(root, d));
    fs.copyFileSync(fileURLToPath(new URL('./sync.mjs', import.meta.url)), path.join(root, 'scripts/sync.mjs'));
    const catalogs = { beans: {}, brews: { brews: {} }, brewers: { V60: { formula: 'beverage' } }, gear: {}, roasts: { roasts: {} } };
    for (const [name, data] of Object.entries(catalogs)) fs.writeFileSync(path.join(root, 'catalog', name + '.json'), JSON.stringify(data));
    const records = [
      { status: 'complete', tds_percent: 1.2, extraction_percent: 20 },
      { status: 'awaiting_tds', tds_percent: null, extraction_percent: null },
      { status: 'complete' },
      { status: 'awaiting_tds', extraction_percent: 20 }, // no yield without TDS
      { status: 'brewing' }, { status: 'aborted' }, { status: 'unknown' },
    ];
    records.forEach((r, i) => fs.writeFileSync(path.join(root, 'raw', `brew-${i}.json`), JSON.stringify({
      id: `test-session-${i + 1}`, created_at: `2026-11-19T00:0${i}:00Z`, brewer: 'V60',
      dose_g: 15, water_ml: 225, beverage_g: 200, brew_ratio: 15, elapsed_ms: 120000, ...r,
    })));
    execFileSync(process.execPath, [path.join(root, 'scripts/sync.mjs')]);
    const { brews } = JSON.parse(fs.readFileSync(path.join(root, 'data/index.json')));
    assert.equal(brews.length, 4);
    assert.equal(brews[0].tds, 1.2);
    assert.equal(brews[0].ey, 20);
    assert.deepEqual(brews.map(b => b.cup), [1, 2, 3, 4]);
    for (const brew of brews.slice(1)) {
      assert.equal(brew.tds, null);
      assert.equal(brew.ey, null);
      const detail = JSON.parse(fs.readFileSync(path.join(root, 'data/brews', brew.slug + '.json')));
      assert.equal(detail.tds, null);
      assert.equal(detail.ey, null);
    }
    const csv = fs.readFileSync(path.join(root, 'data/brews.csv'), 'utf8').trim().split('\n');
    for (const row of csv.slice(2)) assert.deepEqual(row.split(',').slice(11, 13), ['', '']);

    // A confirmed accidental recording stays excluded even with its raw file present.
    fs.writeFileSync(path.join(root, 'catalog/brews.json'), JSON.stringify({ brews: { 'session-2': { exclude: true } } }));
    execFileSync(process.execPath, [path.join(root, 'scripts/sync.mjs')]);
    const updated = JSON.parse(fs.readFileSync(path.join(root, 'data/index.json'))).brews;
    assert.deepEqual(updated.map(b => b.slug), [brews[0].slug, brews[2].slug, brews[3].slug]);
    assert.deepEqual(updated.map(b => b.cup), [1, 2, 3]);
    assert.ok(!fs.existsSync(path.join(root, 'data/brews', brews[1].slug + '.json')));
    assert.ok(fs.existsSync(path.join(root, 'raw/brew-1.json')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

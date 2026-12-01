// Original square SVG catalogue artwork. No remote fonts, images or scripts.
// Photo-based palette references live in catalog/bean-art.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const beans = JSON.parse(fs.readFileSync(path.join(root, 'catalog/beans.json')));
const designs = JSON.parse(fs.readFileSync(path.join(root, 'catalog/bean-art.json')));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const out = path.join(root, 'web/img/beans');
fs.mkdirSync(out, { recursive: true });
for (const [id, b] of Object.entries(beans)) {
  const d = designs[id];
  if (!d) throw new Error('Missing artwork brief: ' + id);
  const home = b.source === 'Home roast';
  const isSey = d.style.startsWith('sey');
  const serif = 'Georgia, Times New Roman, serif';
  const sans = 'Arial, Helvetica, sans-serif';
  const text = (x, y, size, value, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${esc(value)}</text>`;
  const titleSize = Math.min(isSey ? 100 : 108, Math.floor(750 / Math.max(...d.title.map(t => t.length)) * 1.6));
  const titleFont = isSey || d.style === 'saint-frank' ? serif : sans;
  const panelInk = d.style === 'captain' ? '#20221F' : d.ink;
  let motif = '';
  if (home || d.style === 'blend') {
    motif = `<g fill="none" stroke="${d.ink}" stroke-opacity=".12" stroke-width="1.5">` +
      [0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="845" cy="480" rx="${90 + i * 22}" ry="${200 + i * 30}" transform="rotate(-28 845 480)"/>`).join('') + '</g>';
  } else if (d.style === 'sey-limited') {
    // Retain the distinctive upper-right curved corner of the SEY sleeve.
    motif = '<path d="M700 0H960V340Q870 65 700 0" fill="#111111"/>';
  } else if (d.style === 'saint-frank') {
    motif = `<rect x="28" y="28" width="904" height="904" rx="2" fill="none" stroke="${d.accent}" stroke-width="2"/><rect x="44" y="260" width="872" height="640" rx="14" fill="#B5C0C4"/>`;
  } else if (d.style === 'captain') {
    motif = `<rect x="44" y="260" width="872" height="640" rx="14" fill="${d.accent}"/><path d="M64 196H896" stroke="#C6A455" stroke-width="2"/>`;
  } else if (d.style !== 'sey') {
    motif = `<circle cx="865" cy="96" r="200" fill="${d.accent}" opacity=".16"/><circle cx="865" cy="96" r="150" fill="none" stroke="${d.accent}" opacity=".4"/>`;
  }
  // Only a verified roaster name is a brand mark. No house/collection labels.
  const mark = isSey ? 'SEY' : d.style === 'saint-frank' ? 'SAINT FRANK' : home ? '' : b.roaster || '';
  const brand = mark ? text(64, 110, isSey ? 42 : d.style === 'saint-frank' ? 42 : 28, mark,
    `font-family="${esc(d.style === 'saint-frank' ? serif : sans)}" letter-spacing="${isSey ? 10 : 3}"`) : '';
  const top = text(64, mark ? 175 : 110, 23, `${b.origin.toUpperCase()} / ${b.process.toUpperCase()}`, 'letter-spacing="3"');
  const titleY = d.title.length === 1 ? 480 : 420;
  const titles = d.title.map((line, i) => text(62, titleY + i * (titleSize + 12), titleSize, line,
    `fill="${panelInk}" font-family="${esc(titleFont)}" font-weight="${home || d.style === 'captain' ? '600' : '400'}" letter-spacing="${home ? '-2' : '-1'}"`)).join('');
  // Preserve actual flavour descriptors, without secondary label/description copy.
  const noteLines = [];
  for (const note of b.bagNotes || []) {
    const last = noteLines.length - 1;
    if (last >= 0 && (noteLines[last] + ' · ' + note).length <= 48) noteLines[last] += ' · ' + note;
    else noteLines.push(note);
  }
  const notes = noteLines.length ? `<path d="M64 756H896" stroke="${panelInk}" stroke-opacity=".35"/>` +
    noteLines.map((line, i) => text(64, 818 + i * 43, 29, line, `fill="${panelInk}"`)).join('') : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960" role="img" aria-labelledby="title desc"><title id="title">${esc(b.name)}</title><desc id="desc">${esc(b.full)}${b.bagNotes?.length ? '. Supplier notes: ' + esc(b.bagNotes.join(', ')) : ''}.</desc><rect width="960" height="960" fill="${d.bg}"/>${motif}<g fill="${d.ink}" font-family="${sans}">${brand}${top}${titles}${notes}</g></svg>\n`;
  fs.writeFileSync(path.join(out, id + '.svg'), svg);
}
console.log(`Generated ${Object.keys(beans).length} square SVG bean cards.`);

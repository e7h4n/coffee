// Original SVG catalogue artwork. No remote images, fonts or scripts.
// Palette/type references are recorded in catalog/bean-art.json; these are
// illustrations, not photographs or reproductions of official packaging.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const beans = JSON.parse(fs.readFileSync(path.join(root, 'catalog/beans.json')));
const designs = JSON.parse(fs.readFileSync(path.join(root, 'catalog/bean-art.json')));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const out = path.join(root, 'web/img/beans');
fs.mkdirSync(out, { recursive: true });
for (const [id, b] of Object.entries(beans)) {
  const d = designs[id];
  if (!d) throw new Error('Missing artwork brief: ' + id);
  const home = b.source === 'Home roast';
  const text = (x,y,size,value,extra='') => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${esc(value)}</text>`;
  const titleLines = d.title;
  const isSey = d.style.startsWith('sey');
  const titleSize = Math.min(isSey ? 74 : 76, Math.floor(750 / Math.max(...titleLines.map(t=>t.length)) * 1.6));
  const serif = 'Georgia, Times New Roman, serif';
  const sans = 'Arial, Helvetica, sans-serif';
  const titleFont = isSey || d.style === 'saint-frank' ? serif : sans;
  let motif = '';
  if (home || d.style === 'blend') {
    motif = `<g fill="none" stroke="${d.ink}" stroke-opacity=".12" stroke-width="1.5">` +
      [0,1,2,3,4,5].map(i=>`<ellipse cx="845" cy="310" rx="${90+i*22}" ry="${140+i*24}" transform="rotate(-28 845 310)"/>`).join('') + '</g>';
  } else if (d.style === 'sey') {
    motif = `<g stroke="${d.ink}" stroke-opacity=".18"><path d="M64 180H896"/><path d="M64 554H896"/></g>`;
  } else if (d.style === 'sey-limited') {
    motif = '<path d="M700 0H960V340Q870 65 700 0" fill="#111111"/>';
  } else if (d.style === 'saint-frank') {
    motif = `<rect x="28" y="28" width="904" height="544" rx="2" fill="none" stroke="${d.accent}" stroke-width="2"/><rect x="44" y="186" width="872" height="362" rx="14" fill="#B5C0C4"/>`;
  } else if (d.style === 'captain') {
    motif = `<rect x="44" y="186" width="872" height="362" rx="14" fill="${d.accent}"/><path d="M64 150H896" stroke="#C6A455" stroke-width="2"/>`;
  } else {
    motif = `<circle cx="865" cy="96" r="200" fill="${d.accent}" opacity=".16"/><circle cx="865" cy="96" r="150" fill="none" stroke="${d.accent}" opacity=".4"/>`;
  }
  const mark = isSey ? 'SEY' : d.style === 'saint-frank' ? 'SAINT FRANK' : home ? 'DAILY BREW / HOME ROAST' : b.roaster || 'DAILY BREW / COFFEE SELECTION';
  const brand = isSey ? text(64,100,32,mark,`font-family="${sans}" letter-spacing="9"`) : text(64,100,d.style==='saint-frank'?34:21,mark,`font-family="${esc(d.style==='saint-frank'?serif:sans)}" letter-spacing="3"`);
  const top = text(64,155,16,`${b.origin.toUpperCase()}  /  ${b.process.toUpperCase()}`, 'letter-spacing="3"');
  const panelInk = d.style === 'captain' ? '#20221F' : d.ink;
  const titles = titleLines.map((line,i)=>text(62,262+i*(titleSize+6),titleSize,line,`fill="${panelInk}" font-family="${esc(titleFont)}" font-weight="${home||d.style==='captain'?'600':'400'}" letter-spacing="${home?'-2':'-1'}"`)).join('');
  const sub = text(64,414,19,d.sub || b.producer || b.variety || b.region || b.origin, `fill="${panelInk}" letter-spacing=".4"`);
  const label = b.bagNotes?.length ? (home ? 'GREEN-COFFEE NOTES' : 'ROASTER / BAG NOTES') : 'ORIGIN & PROCESS';
  const info = b.bagNotes?.length ? b.bagNotes.join(' · ') : [b.region || b.origin,b.process].join(' · ');
  const infoSize = info.length > 62 ? 17 : 20;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" role="img" aria-labelledby="title desc"><title id="title">${esc(b.name)}</title><desc id="desc">Original catalogue artwork. ${esc(d.reference)} ${esc(label+': '+info)}. Not a product photograph; bag notes are not a review of a brewed cup.</desc><rect width="960" height="600" fill="${d.bg}"/>${motif}<g fill="${d.ink}" font-family="${sans}">${brand}${top}${titles}${sub}<path d="M64 454H896" stroke="${panelInk}" stroke-opacity=".35"/>${text(64,490,13,label,`fill="${panelInk}" letter-spacing="2.5"`)}${text(64,527,infoSize,info,`fill="${panelInk}"`)}${text(64,567,11,'DAILY BREW LOG  /  '+(home?'HOME-ROAST COLLECTION':'COFFEE COLLECTION'),'letter-spacing="2"')}</g></svg>\n`;
  fs.writeFileSync(path.join(out,id+'.svg'),svg);
}
console.log(`Generated ${Object.keys(beans).length} self-contained SVG bean cards.`);

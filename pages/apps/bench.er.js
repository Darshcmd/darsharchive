// Plain English to tables, for the "English to SQL" mini. A few sentence shapes and no language model: the real project is the clever one.
const SMALL = new Set('a an the each every all any some many several multiple lots of one exactly only single most at least more than can may must will could should also is are be been by to for in on from with it its their them they which that who has have'.split(' '));
const ODD = { people: 'person', children: 'child', movies: 'movie', cookies: 'cookie' };
export const singular = (w) => (Object.hasOwn(ODD, w) ? ODD[w] : /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'y' : /(ss|us|is)$/.test(w) ? w : /(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, ''));
const MANY = /\b(many|several|multiple|lots of|some|more than one)\b/, HAS = /\b(?:has|have|stores?|with|records?|includes?|contains?)\b/, clean = (s) => s.toLowerCase().replace(/[^a-z0-9\s,]/g, ' ').replace(/\s+/g, ' ').trim();
const words = (s) => clean(s).split(' ').filter((w) => w && !SMALL.has(w)), noun = (s) => { const w = words(s); return w.length ? singular(w[w.length - 1]) : ''; }, col = (s) => words(s).join('_');
/** A brief in, { entities: [{ name, attrs }], links: [{ a, verb, b, many, back }] } out. many: one a has many b. back: one b has many a (null: the brief does not say). */
export function readBrief(brief) {
  const entities = [], links = [], add = (n) => { let e = entities.find((x) => x.name === n); if (!e && n && entities.length < 4) entities.push(e = { name: n, attrs: [] }); return e; };
  const rows = String(brief).split(/[.;\n!?]+/).map(clean).filter(Boolean), later = [];
  for (const s of rows) {
    const has = HAS.exec(s);
    if (has && has.index > 0) {
      const who = noun(s.slice(0, has.index)), rest = s.slice(has.index + has[0].length).trim(), items = rest.split(/,|\band\b/).map((x) => x.trim()).filter(Boolean);
      if (!who) continue; add(who); let lots = false;
      for (const i of items) { if (MANY.test(i)) lots = true; if (lots && plural(noun(i)) === words(i).at(-1)) { const b = noun(i); if (b !== who && add(b)) later.push({ a: who, verb: 'has', b, many: true }); } else if (col(i)) later.push({ attr: who, name: col(i) }); }
      continue;
    }
    const w = s.replace(/,/g, '').split(' '), core = w.map((x, i) => [x, i]).filter(([x]) => !SMALL.has(x)); if (core.length < 3) continue;
    const a = singular(core[0][0]), verb = core[1][0], b = singular(core[core.length - 1][0]), tail = w.slice(core[1][1] + 1).join(' '), lots = core[core.length - 1][0] !== b && !/\b(one|exactly|single)\b/.test(tail);
    if (a === b || !add(a) || !add(b)) continue; later.push({ a, verb: singular(verb).replace(/^(\w+)i$/, '$1y'), b, many: MANY.test(tail) || lots });
  }
  for (const r of later) {
    if (r.attr) { const e = entities.find((x) => x.name === r.attr), other = entities.find((x) => x.name === singular(r.name) && x !== e); if (other) later.push({ a: r.attr, verb: 'has', b: other.name, many: false }); else if (e && !e.attrs.includes(r.name) && e.attrs.length < 6) e.attrs.push(r.name); continue; }
    if (!entities.some((x) => x.name === r.a) || !entities.some((x) => x.name === r.b)) continue;
    const same = links.find((l) => l.a === r.b && l.b === r.a), dup = links.find((l) => l.a === r.a && l.b === r.b); if (same) same.back = r.many; else if (!dup && links.length < 4) links.push({ a: r.a, verb: r.verb, b: r.b, many: r.many, back: null });
  }
  return { entities, links };
}
/** What the brief left out, one question at a time. */
export function openQuestion({ entities, links }) {
  const l = links.find((x) => x.back === null); if (l) return { kind: 'back', link: l, text: `Can the same ${l.b} have many ${plural(l.a)}?` };
  const e = entities.find((x) => !x.attrs.length); return e ? { kind: 'attrs', entity: e, text: `What should be stored about ${/^[aeiou]/.test(e.name) ? 'an' : 'a'} ${e.name}?` } : null;
}
export const plural = (w) => Object.keys(ODD).find((k) => ODD[k] === w) || (/[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/.test(w) ? w + 'es' : w + 's');
// whole words only, so a country is not a count and a language has no age; a phone number is not for adding up
const TYPE = [[/(^|_)(phone|mobile|roll|card|account|serial|registration)_number$/, 'VARCHAR(120)'], [/(^|_)(date|birthday|birthdate|deadline|due)s?(_|$)/, 'DATE'], [/(^|_)(price|cost|fee|amount|salary|cgpa|rating)s?(_|$)/, 'DECIMAL(10,2)'], [/(^|_)(year|age|credit|count|quantity|number|floor|capacity|mark)s?(_|$)/, 'INTEGER'], [/(^|_)(description|address|note|text)s?(_|$)/, 'TEXT']];
export const typeOf = (a) => (TYPE.find(([r]) => r.test(a)) || [0, 'VARCHAR(120)'])[1];
export function toSql({ entities, links }, dialect = 'PostgreSQL') {
  const id = dialect === 'MySQL' ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : dialect === 'SQLite' ? 'INTEGER PRIMARY KEY' : 'SERIAL PRIMARY KEY', q = (s) => (/^(order|group|user|table|index|key|check|column)$|^\d/.test(s) ? (dialect === 'MySQL' ? '`' + s + '`' : `"${s}"`) : s), fk = (t, extra = '') => `  ${t}_id INTEGER${extra}`, refs = [], cross = [];
  const cols = Object.fromEntries(entities.map((e) => [e.name, [`  ${e.name}_id ${id}`, ...e.attrs.filter((a) => a !== e.name + '_id' && a !== 'id').map((a) => `  ${q(a)} ${typeOf(a)}`)]]));
  for (const l of links) {
    if (l.many && l.back) cross.push([l.a, l.b]); else { const [one, many] = l.many ? [l.a, l.b] : l.back ? [l.b, l.a] : [l.b, l.a]; cols[many] = cols[many].filter((c) => !c.startsWith(`  ${one}_id `)); cols[many].push(fk(one, l.many || l.back !== false ? '' : ' UNIQUE')); refs.push([many, one]); }
  }
  const order = [], left = entities.map((e) => e.name); while (left.length) { const n = left.find((x) => !refs.some(([m, o]) => m === x && o !== x && left.includes(o))) || left[0]; order.push(n); left.splice(left.indexOf(n), 1); }
  const out = order.map((n) => `CREATE TABLE ${q(n)} (\n${[...cols[n], ...refs.filter(([m]) => m === n).map(([, o]) => `  FOREIGN KEY (${o}_id) REFERENCES ${q(o)} (${o}_id)`)].join(',\n')}\n);`);
  for (const [a, b] of cross) out.push(`CREATE TABLE ${a}_${b} (\n${[fk(a), fk(b), `  PRIMARY KEY (${a}_id, ${b}_id)`, `  FOREIGN KEY (${a}_id) REFERENCES ${q(a)} (${a}_id)`, `  FOREIGN KEY (${b}_id) REFERENCES ${q(b)} (${b}_id)`].join(',\n')}\n);`);
  return out.join('\n\n');
}
const X = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Chen notation: boxes for things, ovals for what is stored, diamonds for how they are linked. */
export function toSvg({ entities, links }) {
  const n = entities.length, at = n < 4 ? entities.map((_, i) => [n === 1 ? 400 : n === 2 ? 180 + i * 440 : 130 + i * 270, 190]) : [[200, 105], [600, 105], [600, 285], [200, 285]], pos = Object.fromEntries(entities.map((e, i) => [e.name, at[i]])), out = [], put = [];
  const t = (x, y, s, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${more}>${X(s)}</text>`, short = (s, k) => (s.length > k ? s.slice(0, k - 1) + '.' : s);
  entities.forEach((e, i) => { const [x, y] = at[i], up = n === 4 ? (y < 190 ? 1 : 0) : 2; e.attrs.forEach((a, k) => { const side = up === 2 ? k % 2 : 1 - up, slot = up === 2 ? Math.floor(k / 2) : k, total = up === 2 ? Math.ceil((e.attrs.length - (k % 2)) / 2) : e.attrs.length, gap = Math.min(n === 1 ? 170 : 92, (n === 4 ? 340 : 250) / total), ax = x + (slot - (total - 1) / 2) * gap, ay = side ? y + (n === 4 ? 70 : 96 + (slot % 2) * 34) : y - (n === 4 ? 70 : 96 + (slot % 2) * 34); out.push(`<path d="M${x} ${y}L${ax} ${ay}" stroke="#7d8a98"/>`); put.push(`<ellipse cx="${ax}" cy="${ay}" rx="${Math.min(58, gap / 2 + 10)}" ry="16" fill="#fff" stroke="#2f7d5a"/>${t(ax, ay + 4, short(a.replace(/_/g, ' '), 13), 'font-size="14"')}`); }); });
  links.forEach((l, i) => { const [x1, y1] = pos[l.a], [x2, y2] = pos[l.b], far = n === 3 && Math.abs(x1 - x2) > 300, mx = (x1 + x2) / 2, my = far ? 344 : (y1 + y2) / 2, d = far ? `M${x1} ${y1}L${mx} ${my}L${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`, k = 0.36; out.push(`<path d="${d}" stroke="#234b7a" stroke-width="2" fill="none"/>`);
    put.push(`<path d="M${mx - 54} ${my}L${mx} ${my - 26}L${mx + 54} ${my}L${mx} ${my + 26}Z" fill="#fff3bf" stroke="#c08a00" stroke-width="2"/>${t(mx, my + 4, short(l.verb, 11), 'font-size="13"')}`); const mark = (x, y, s) => put.push(`<circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#234b7a"/>${t(x, y + 5, s, 'font-weight="bold" font-size="13"')}`); mark(lerp2(x1, mx, 1 - k), lerp2(y1, my, 1 - k), l.back === null ? '?' : l.back ? 'N' : '1'); mark(lerp2(x2, mx, 1 - k), lerp2(y2, my, 1 - k), l.many ? 'N' : '1'); });
  entities.forEach((e, i) => { const [x, y] = at[i]; put.push(`<rect x="${x - 58}" y="${y - 22}" width="116" height="44" fill="#d9e8ff" stroke="#234b7a" stroke-width="2"/>${t(x, y + 5, short(e.name.toUpperCase(), 12), 'font-weight="bold" font-size="15"')}`); });
  const deep = Math.max(0, ...entities.map((e) => e.attrs.length)), top = n === 4 ? 10 : deep > 2 ? 34 : deep ? 70 : 140, foot = n === 4 ? 380 : links.some((l) => Math.abs(pos[l.a][0] - pos[l.b][0]) > 300 && n === 3) ? 376 : deep > 3 ? 346 : deep > 1 ? 312 : 240;
  return `<svg class="er-svg" viewBox="0 ${top} 800 ${foot - top}" role="img" aria-label="Diagram: ${X(entities.map((e) => e.name).join(', '))}" font-family="Tahoma, sans-serif" fill="#1d2733">${out.join('')}${put.join('')}</svg>`;
}
const lerp2 = (a, b, t) => a + (b - a) * t;

// content/dream.json이 카드, 스레드, 소품, 출처 규칙을 지키는지 검사하는 도구
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const questions = read('questions.json'), bank = questions.dreamWorlds.worlds;
const dreamFile = read('dream.json'), dream = dreamFile.worlds;
const doorWords = questions.questions.find((q) => q.id === dreamFile.question).doors.map((d) => d.word);
const info = Object.fromEntries(bank.map((w) => [w.id, w]));
const errors = [];
const built = bank.filter((w) => w.status === 'built').map((w) => w.id);
for (const id of built) if (!dream.some((w) => w.id === id)) errors.push(`${id}: built world missing from dream.json`);

const words = (s) => s.trim().split(/\s+/).length;
const typeOk = (from, to, type) => {
  if (!info[to]) return false;
  const same = info[from].door === info[to].door;
  return type === 'leap' ? !same : type === 'deeper' || type === 'sideways' ? same : false;
};
let unchecked = 0;
for (const w of dream) {
  const e = (m) => errors.push(`${w.id}: ${m}`);
  if (!info[w.id]) { e('not in questions.json'); continue; }
  if (w.word !== info[w.id].door) e(`word ${w.word} is not its door ${info[w.id].door}`);
  // reachability: every place is listed under one of the question's door words in the hall
  if (!doorWords.includes(w.word)) e(`word ${w.word} is not a door word of the question (${doorWords})`);
  const n = words(w.card);
  if (n < 80 || n > 140) e(`card is ${n} words`);
  if (w.links.length < 2 || w.links.length > 4) e(`${w.links.length} linked words`);
  for (const l of w.links) {
    if (!w.card.includes(l.term)) e(`linked term "${l.term}" is not in the card`);
    if (!typeOk(w.id, l.to, l.type)) e(`link to ${l.to} can't be ${l.type}`);
  }
  if (w.threads.length < 3 || w.threads.length > 5) e(`${w.threads.length} threads`);
  if (w.threads.filter((t) => info[t.to]?.status === 'built').length < 2) e('fewer than 2 threads lead to built worlds');
  for (const t of w.threads) {
    if (t.to === w.id) e('thread to itself');
    if (!typeOk(w.id, t.to, t.type)) e(`thread to ${t.to} can't be ${t.type}`);
    if (words(t.tease) >= 12 || !t.tease.endsWith('?')) e(`teaser "${t.tease}" must be a question under 12 words`);
  }
  if (w.props.length !== 3) e(`${w.props.length} props`);
  if (!w.claims.length) e('no claims');
  for (const c of w.claims) { if (!c.source) e(`no source: ${c.text}`); if (!c.checked) unchecked++; }
  if (w.checked !== w.claims.every((c) => c.checked)) e('checked flag disagrees with its claims');
  // room tiers: a hero room has a prediction and 2-3 key points, each backed by a checked claim
  if (w.tier !== 'hero' && w.tier !== 'glimpse') e(`tier is ${w.tier}`);
  if (w.tier === 'hero') {
    const p = w.predict;
    if (!p || !p.question || !Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4) e('hero needs predict with 2-4 options');
    else {
      if (!Number.isInteger(p.answer) || p.answer < 0 || p.answer >= p.options.length) e(`predict answer ${p.answer} is out of range`);
      if (!p.reveal || words(p.reveal) > 30) e('predict reveal is missing or over 30 words');
    }
    if (!Array.isArray(w.keyPoints) || w.keyPoints.length < 2 || w.keyPoints.length > 3) e('hero needs 2-3 keyPoints');
  }
  for (const k of w.keyPoints || []) if (!(w.claims[k.claim] && w.claims[k.claim].checked)) e(`key point "${k.text}" has no checked claim`);
  // a discovery writes a line into the journal: each needs a tip, a line and only checked claims
  for (const x of w.discoveries || []) { if (!x.id || !x.tip || !x.line) e('a discovery needs id, tip and line'); if (!(x.claims || []).length || !x.claims.every((c) => w.claims[c] && w.claims[c].checked)) e(`discovery "${x.id}" has an unchecked or missing claim`); }
}
// new glimpses (content/glimpses.json): a 40-60 word card, 1-2 key points, 1-2 doors to real places, checked claims with sources, and a frame
const glimpses = read('glimpses.json').glimpses, places = new Set([...dream.map((w) => w.id), ...glimpses.map((g) => g.id)]);
const wordOf = Object.fromEntries([...dream.map((w) => [w.id, w.word]), ...glimpses.map((g) => [g.id, g.word])]);
for (const g of glimpses) {
  const e = (m) => errors.push(`${g.id}: ${m}`);
  if (places.has(g.id) && dream.some((w) => w.id === g.id)) e('is both a glimpse and a dream.json world');
  if (!doorWords.includes(g.word)) e(`word ${g.word} is not a door word`);
  if (!info[g.id] || info[g.id].door !== g.word) e('not listed under its word in questions.json');
  const n = words(g.card); if (n < 40 || n > 60) e(`glimpse card is ${n} words`);
  if (g.keyPoints.length < 1 || g.keyPoints.length > 2) e(`${g.keyPoints.length} key points`);
  if (g.doors.length < 1 || g.doors.length > 2) e(`${g.doors.length} doors`);
  for (const d of g.doors) {
    if (!places.has(d.to)) e(`door to ${d.to}, which is not a place`);
    else if ((wordOf[d.to] === g.word) !== (d.type !== 'leap')) e(`door to ${d.to} can't be ${d.type}`);
  }
  if (!g.claims.length || g.claims.some((c) => !c.checked || !c.source)) e('every claim needs a source and checked: true');
  if (!words(g.tease) || words(g.tease) >= 12 || !g.tease.endsWith('?')) e(`teaser "${g.tease}" must be a question under 12 words`);
}
// every glimpse, new or converted, needs its painted frame
for (const id of [...glimpses.map((g) => g.id), ...dream.filter((w) => w.tier === 'glimpse').map((w) => w.id)]) {
  if (!fs.existsSync(path.join(root, 'assets/glimpse', `glimpse-${id}.jpg`))) errors.push(`${id}: no frame at assets/glimpse/glimpse-${id}.jpg`);
}
// Wikipedia is not a source (docs/revision/spec-questions.md)
const WIKI = /wikipedia\.org/i;
for (const w of [...dream, ...glimpses]) for (const c of w.claims) if (WIKI.test(c.source || '')) errors.push(`${w.id}: Wikipedia is not a source: ${c.text.slice(0, 50)}`);
// every place of every question with its tease, for doors between questions
const qFile = (id) => { const f = path.join(root, 'content/questions', `${id}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const teaseIn = { [dreamFile.question]: Object.fromEntries([...bank.map((w) => [w.id, w.teaser]), ...glimpses.map((g) => [g.id, g.tease])].filter(([id]) => places.has(id))) };
for (const Qn of questions.questions) if (Qn.id !== dreamFile.question) teaseIn[Qn.id] = Object.fromEntries(((qFile(Qn.id) || {}).places || []).map((p) => [p.id, p.tease]));
// a door to another question: { q, to, tease }, q one of this question's threadsInto, each of those used by exactly one place
function checkAcross(Qn, ps, e) {
  const into = Qn.threadsInto || [];
  for (const p of ps) {
    const a = p.across; if (!a) continue;
    if (!into.includes(a.q)) { e(p.id, `across to ${a.q}, which is not in threadsInto (${into})`); continue; }
    if (!(a.to in (teaseIn[a.q] || {}))) e(p.id, `across to ${a.q}/${a.to}, which is not a place there`);
    else if (a.tease !== teaseIn[a.q][a.to]) e(p.id, `across tease must copy ${a.to}'s tease exactly: "${teaseIn[a.q][a.to]}"`);
  }
  for (const q of into) { const n = ps.filter((p) => p.across && p.across.q === q).length; if (n !== 1) e('-', `${n} places go across to ${q}, want 1`); }
}
checkAcross(questions.questions.find((q) => q.id === dreamFile.question), [...dream, ...glimpses], (id, m) => errors.push(`${dreamFile.question}/${id}: ${m}`));
// every other question: content/questions/<id>.json, three places per door word
let qPlaces = 0, qFiles = 0;
const allIds = new Set(places);
for (const Qn of questions.questions.filter((q) => q.id !== dreamFile.question)) {
  const qf = qFile(Qn.id);
  if (!qf) { errors.push(`${Qn.id}: no content/questions/${Qn.id}.json`); continue; }
  const ps = qf.places || [], qw = Qn.doors.map((d) => d.word), byId = Object.fromEntries(ps.map((p) => [p.id, p]));
  qFiles++; qPlaces += ps.length;
  const e = (id, m) => errors.push(`${Qn.id}/${id}: ${m}`);
  if (qf.id !== Qn.id) e('-', `file id is ${qf.id}`);
  if (!qf.island || !qf.island.text) e('-', 'no island text');
  for (const w of qw) { const n = ps.filter((p) => p.word === w).length; if (n !== 3) e('-', `${n} places under "${w}", want 3`); }
  checkAcross(Qn, ps, e);
  for (const p of ps) {
    if (!ps.some((o) => o !== p && (o.doors || []).some((d) => d.to === p.id))) e(p.id, 'no door comes in from another place');
    if (allIds.has(p.id)) e(p.id, 'id is not unique'); allIds.add(p.id);
    if (!p.id.startsWith(`${Qn.id}-`) || p.id !== p.id.toLowerCase()) e(p.id, `id must start with "${Qn.id}-" and be lower case`);
    if (!qw.includes(p.word)) e(p.id, `word "${p.word}" is not a door word (${qw})`);
    const tw = p.title ? words(p.title) : 0; if (tw < 2 || tw > 5) e(p.id, `title is ${tw} words`);
    if (!p.place || words(p.place) >= 8) e(p.id, 'place missing or 8+ words');
    if (!p.tease || words(p.tease) >= 12 || !p.tease.endsWith('?')) e(p.id, `teaser "${p.tease}" must be a question under 12 words`);
    const n = p.card ? words(p.card) : 0; if (n < 40 || n > 60) e(p.id, `card is ${n} words`);
    if (!Array.isArray(p.keyPoints) || p.keyPoints.length < 1 || p.keyPoints.length > 2) e(p.id, 'needs 1-2 key points');
    if (!Array.isArray(p.doors) || p.doors.length !== 2) e(p.id, 'needs exactly 2 doors');
    for (const d of p.doors || []) {
      const to = byId[d.to];
      if (!to || d.to === p.id) { e(p.id, `door to ${d.to}, which is not another place here`); continue; }
      if ((to.word === p.word) !== (d.type !== 'leap') || !['deeper', 'sideways', 'leap'].includes(d.type)) e(p.id, `door to ${d.to} can't be ${d.type}`);
    }
    if (!(p.doors || []).some((d) => d.type === 'leap')) e(p.id, 'no leap door');
    if (!Array.isArray(p.claims) || !p.claims.length) e(p.id, 'no claims');
    for (const c of p.claims || []) {
      if (!c.source || !/^https?:\/\//.test(c.source) || !c.checked || !c.quote || !c.checkedOn) e(p.id, `claim needs source, checked, quote, checkedOn: ${c.text}`);
      else if (words(c.quote) > 30) e(p.id, `quote over 30 words: ${c.quote.slice(0, 40)}…`);
      if (WIKI.test(c.source || '')) e(p.id, `Wikipedia is not a source: ${c.text.slice(0, 50)}`);
    }
  }
}
// painted places: every line a run of words from the place's checked card, every door a thread whose word is in a line, the painting on disk
const story = read('story.json').places, cards = Object.fromEntries([...dream.map((w) => [w.id, w]), ...glimpses.map((g) => [g.id, { ...g, threads: g.doors }])]);
const squash = (t) => t.replace(/\s+/g, ' ').trim();
for (const [id, sp] of Object.entries(story)) {
  const w = cards[id], e = (m) => errors.push(`story ${id}: ${m}`);
  if (!w) { e('no such place'); continue; }
  if (!w.claims.every((c) => c.checked)) e('the card is not fully checked');
  if (!fs.existsSync(path.join(root, sp.img))) e(`no painting at ${sp.img}`);
  if (sp.overlay && !fs.existsSync(path.join(root, sp.overlay.src))) e(`no overlay at ${sp.overlay.src}`);
  if (sp.pano && !fs.existsSync(path.join(root, sp.pano))) e(`no panorama at ${sp.pano}`);
  if (!sp.alt || !Array.isArray(sp.arrive) || !sp.full) e('needs alt, arrive and full');
  if (!Array.isArray(sp.finds) || sp.finds.length < 2 || sp.finds.length > 5) e('needs 2 to 5 finds');
  const ids = new Set();
  for (const f of sp.finds || []) {
    if (ids.has(f.id)) e(`two finds called ${f.id}`); ids.add(f.id);
    if (!f.tip || !f.line || !Array.isArray(f.at) || f.at.some((v) => v < 0 || v > 1)) e(`find ${f.id} needs tip, line and at inside the painting`);
    else if (!squash(w.card).includes(squash(f.line))) e(`find ${f.id}: line is not in the card: ${f.line.slice(0, 60)}`);
    if (f.react && !['glow', 'wiggle', 'ink'].includes(f.react.kind)) e(`find ${f.id}: unknown reaction ${f.react.kind}`);
  }
  for (const d of sp.doors || []) {
    if (!(w.threads || []).some((t) => t.to === d.to)) e(`door ${d.term} leads to ${d.to}, which is not a thread from here`);
    if (!(sp.finds || []).some((f) => (f.line || '').includes(d.term))) e(`door word "${d.term}" is in no line`);
  }
}
console.log(`questions: ${qFiles} files, ${qPlaces} places`);
// scenes written before their paintings: the same rules for lines and doors
const drafts = read('story-drafts.json').places;
for (const [id, sp] of Object.entries(drafts)) {
  const w = cards[id], e = (m) => errors.push(`story draft ${id}: ${m}`);
  if (!w) { e('no such place'); continue; }
  for (const f of sp.finds) if (!squash(w.card).includes(squash(f.line))) e(`find ${f.id}: line is not in the card: ${f.line.slice(0, 60)}`);
  for (const d of sp.doors) {
    if (!(w.threads || []).some((t) => t.to === d.to)) e(`door ${d.term} leads to ${d.to}, which is not a thread from here`);
    if (!sp.finds.some((f) => f.line.includes(d.term))) e(`door word "${d.term}" is in no line`);
  }
}
console.log(`story: ${Object.keys(story).length} painted places, ${Object.keys(drafts).length} written ahead`);
// the five other questions' journeys: every fact and keepsake checked and sourced, threads lead to scenes that exist, each scene page is there
const SPOTS = ['the clock', 'the hearth', 'the door', 'the reading chair', 'the stairs', 'the window'];
let jScenes = 0;
for (const f of fs.readdirSync(path.join(root, 'content/journeys'))) {
  const J = read('journeys/' + f), e = (m) => errors.push(`journey ${f}: ${m}`), ids = Object.keys(J.scenes);
  if (!J.scenes[J.first]) e(`first scene ${J.first} is missing`);
  if (JSON.stringify(J.order.slice().sort()) !== JSON.stringify(ids.slice().sort())) e('order does not list every scene once');
  if (!J.why || !J.why.intro || !J.why.close) e('needs why.intro and why.close');
  const spots = new Set();
  for (const [id, sc] of Object.entries(J.scenes)) {
    jScenes++;
    if (!fs.existsSync(path.join(root, 'scenes', id + '.html'))) e(`${id}: no scenes/${id}.html`);
    if (sc.parent && !J.scenes[sc.parent]) e(`${id}: parent ${sc.parent} is not a scene`);
    for (const t of sc.threads) if (!J.scenes[t.to]) e(`${id}: thread to ${t.to}, which is not a scene`);
    if (sc.facts.length < 3) e(`${id}: only ${sc.facts.length} facts`);
    for (const x of sc.facts) if (x.checked !== true || !x.source || !/^https:\/\//.test(x.source.url)) e(`${id}: unchecked or unsourced fact: ${x.text.slice(0, 50)}`);
    const k = sc.keepsake;
    if (k.checked !== true || !k.source || !/^https:\/\//.test(k.source.url)) e(`${id}: keepsake is unchecked or unsourced`);
    if (!SPOTS.includes(k.spot)) e(`${id}: keepsake spot ${k.spot} is not a piece of the Keep's furniture`);
    if (spots.has(k.spot)) e(`${id}: two keepsakes on ${k.spot}`); spots.add(k.spot);
    if (!Array.isArray(k.wrong) || k.wrong.length !== 2) e(`${id}: keepsake needs two wrong meanings`);
  }
  if ((J.decoys || []).some((d) => ids.some((id) => J.scenes[id].keepsake.object === d))) e('a decoy is a real keepsake');
}
console.log(`journeys: ${fs.readdirSync(path.join(root, 'content/journeys')).length} questions, ${jScenes} scenes`);
console.log(`content: ${dream.length} worlds and ${glimpses.length} glimpses,`, `${dream.flatMap((w) => w.claims).length + glimpses.flatMap((g) => g.claims).length} claims,`, `${unchecked} unchecked`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

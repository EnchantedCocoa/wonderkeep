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
}
console.log(`content: ${dream.length} worlds, ${dream.flatMap((w) => w.claims).length} claims, ${unchecked} unchecked`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

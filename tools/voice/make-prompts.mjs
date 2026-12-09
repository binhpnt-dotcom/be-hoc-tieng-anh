// Sinh nội dung cần đọc cho từng lô (mỗi lô = một file mp3) vào tools/voice/prompts.json.
// Chạy: node tools/voice/make-prompts.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const W = JSON.parse(readFileSync(new URL('../../app/data/words.json', import.meta.url), 'utf8'));
const src = readFileSync(new URL('../../app/js/data.js', import.meta.url), 'utf8');
const PHRASES = Object.fromEntries([...src.matchAll(/^\s+(\w+):\s*'([^']+)',?$/gm)].map((m) => [m[1], m[2]]));
// Chỉ các câu app thực sự đọc (xem speech.js và các màn hình)
const USED = ['hello', 'play', 'find', 'match', 'great', 'welldone', 'awesome', 'yay', 'sticker', 'rest', 'test'];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const line = (s) => (/[.!?]$/.test(s) ? s : s + '.');
const q = (t, w) => w.q || (t.ask || 'Where is the {w}?').replace('{w}', w.en);

const batches = [];
for (const t of W.topics) {
  batches.push({ file: `en/${t.id}.mp3`, lang: 'en', kind: 'word', topic: t.id, lines: t.words.map((w) => line(cap(w.en))) });
  batches.push({ file: `en/q-${t.id}.mp3`, lang: 'en', kind: 'q', topic: t.id, lines: t.words.map((w) => q(t, w)) });
}
batches.push({ file: 'en/topics.mp3', lang: 'en', kind: 'topic', lines: W.topics.map((t) => line(t.en)) });
batches.push({ file: 'en/phrases.mp3', lang: 'en', kind: 'phrase', ids: USED.map((k) => 'p-' + k), lines: USED.map((k) => PHRASES[k]) });
for (const t of W.topics) {
  batches.push({ file: `vi/${t.id}.mp3`, lang: 'vi', kind: 'word', topic: t.id, lines: t.words.map((w) => line(cap(w.vi))) });
}
for (const b of batches) b.prompt = b.lines.join('\n');

const sum = (f) => batches.filter(f).reduce((a, b) => a + b.prompt.length, 0);
writeFileSync(new URL('./prompts.json', import.meta.url), JSON.stringify(batches, null, 1) + '\n');
console.log({
  batches: batches.length,
  enWords: sum((b) => b.lang === 'en' && b.kind === 'word'),
  enWordsNoFarm: sum((b) => b.lang === 'en' && b.kind === 'word' && b.topic !== 'farm'),
  questions: sum((b) => b.kind === 'q'),
  topics: sum((b) => b.kind === 'topic'),
  phrases: sum((b) => b.kind === 'phrase'),
  vi: sum((b) => b.lang === 'vi'),
  totalLeft: sum((b) => !(b.lang === 'en' && b.kind === 'word' && b.topic === 'farm')),
});
console.log(batches.find((b) => b.file === 'en/farm.mp3').prompt === 'Cow.\nPig.\nHorse.\nSheep.\nGoat.\nChicken.\nDuck.\nDog.\nCat.\nRabbit.\nDonkey.\nTurkey.' ? 'farm khớp bản thử' : 'farm KHÁC bản thử');

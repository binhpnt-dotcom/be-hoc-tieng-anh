// Sinh nội dung cần đọc cho những câu CHƯA có giọng thu sẵn vào tools/voice/prompts.json.
// Mỗi lô = một file mp3. Từ mới thêm vào một chủ đề được gom thành lô riêng (vd. en/farm-2.mp3),
// nên không phải thu lại các từ đã có giọng.
// Chạy: node tools/voice/make-prompts.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const W = JSON.parse(readFileSync(new URL('../../app/data/words.json', import.meta.url), 'utf8'));
const M = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url), 'utf8'));
const src = readFileSync(new URL('../../app/js/data.js', import.meta.url), 'utf8');
const PHRASES = Object.fromEntries([...src.matchAll(/^\s+(\w+):\s*'([^']+)',?$/gm)].map((m) => [m[1], m[2]]));
// Chỉ các câu app thực sự đọc (xem speech.js và các màn hình)
const USED = ['hello', 'play', 'find', 'match', 'great', 'welldone', 'awesome', 'yay', 'sticker', 'rest', 'test'];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const line = (s) => (/[.!?]$/.test(s) ? s : s + '.');
const q = (t, w) => w.q || (t.ask || 'Where is the {w}?').replace('{w}', w.en);

// Câu nào đã có giọng (theo manifest). Lô giọng tạm (temp, xem giong-tam.py) vẫn tính là chưa thu,
// và lô thu mới dùng lại đúng tên file của lô tạm để ghi đè lên.
const recorded = { en: new Set(), vi: new Set() };
for (const b of M.batches) {
  if (b.use === false || b.temp) continue;
  const ids = b.ids || (b.kind === 'topic' ? W.topics.map((t) => 't-' + t.id) : []);
  for (const id of ids) recorded[b.lang].add(id);
}
const files = new Set(M.batches.filter((b) => !b.temp).map((b) => b.file));
const nextFile = (dir, name) => {
  for (let i = 2; ; i++) {
    const f = `${dir}/${name}-${i}.mp3`;
    if (!files.has(f)) { files.add(f); return f; }
  }
};

const batches = [];
const add = (lang, kind, topic, name, items) => {
  if (!items.length) return;
  const b = { file: nextFile(lang, name), lang, kind };
  if (topic) b.topic = topic;
  b.ids = items.map((x) => x.id);
  b.lines = items.map((x) => x.text);
  batches.push(b);
};

for (const t of W.topics) {
  add('en', 'word', t.id, t.id, t.words.filter((w) => !recorded.en.has(w.id)).map((w) => ({ id: w.id, text: line(cap(w.en)) })));
  add('en', 'q', t.id, `q-${t.id}`, t.words.filter((w) => !recorded.en.has('q-' + w.id)).map((w) => ({ id: 'q-' + w.id, text: q(t, w) })));
}
add('en', 'topic', null, 'topics', [...W.topics, ...(W.mix ? [W.mix] : [])].filter((t) => !recorded.en.has('t-' + t.id)).map((t) => ({ id: 't-' + t.id, text: line(t.en) })));
add('en', 'phrase', null, 'phrases', USED.filter((k) => !recorded.en.has('p-' + k)).map((k) => ({ id: 'p-' + k, text: PHRASES[k] })));
for (const t of W.topics) {
  add('vi', 'word', t.id, t.id, t.words.filter((w) => !recorded.vi.has(w.id)).map((w) => ({ id: w.id, text: line(cap(w.vi)) })));
}
for (const b of batches) b.prompt = b.lines.join('\n');

const sum = (f) => batches.filter(f).reduce((a, b) => a + b.prompt.length, 0);
writeFileSync(new URL('./prompts.json', import.meta.url), JSON.stringify(batches, null, 1) + '\n');
console.log({
  batches: batches.length,
  lines: batches.reduce((a, b) => a + b.lines.length, 0),
  enWords: sum((b) => b.lang === 'en' && b.kind === 'word'),
  questions: sum((b) => b.kind === 'q'),
  vi: sum((b) => b.lang === 'vi'),
  totalChars: sum(() => true),
});

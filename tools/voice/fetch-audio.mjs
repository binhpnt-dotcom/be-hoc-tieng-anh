// Tải file giọng đã tạo trên ElevenLabs về app/audio và ghi mốc thời gian từng câu vào manifest.json.
// Dùng: node tools/voice/fetch-audio.mjs <kết quả creative_get_flow_run_status>.json ... [--dry]
// Mỗi file JSON là kết quả của creative_get_flow_run_status (cần media[].url, prompt, duration_secs, words).
// sessions.txt cho biết session nào là file nào. Mốc câu = từ đầu tới từ cuối của dòng (đếm theo khoảng trắng).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const APP = join(HERE, '..', '..', 'app');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const inputs = args.filter((a) => a !== '--dry');

const sessions = new Map(
  readFileSync(join(HERE, 'sessions.txt'), 'utf8').split(/\r?\n/).filter(Boolean)
    .map((l) => l.trim().split(/\s+/)).map(([file, id]) => [id, file]),
);
const prompts = JSON.parse(readFileSync(join(HERE, 'prompts.json'), 'utf8'));
const manifestPath = join(HERE, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

const norm = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const r3 = (x) => Math.round(x * 1000) / 1000;

const found = new Map();
for (const f of inputs) {
  for (const m of JSON.parse(readFileSync(f, 'utf8')).media || []) {
    const sid = m.url.match(/content_generation\/([^/]+)\//)?.[1];
    const file = sessions.get(sid);
    if (!file) { console.warn(`Bỏ qua session lạ ${sid}`); continue; }
    found.set(file, { ...m, sid });
  }
}

const problems = [];
const batches = [];
for (const p of prompts) {
  const m = found.get(p.file);
  if (!m) {
    if (!manifest.batches.some((b) => b.file === p.file)) problems.push(`${p.file}: chưa có bản tạo`);
    continue;
  }
  if (norm(m.prompt) !== norm(p.prompt)) { problems.push(`${p.file}: chữ đã đọc khác prompts.json`); continue; }
  const words = m.words.filter((w) => w.type === 'word');
  let k = 0;
  const t = [];
  for (const line of p.lines) {
    const n = line.trim().split(/\s+/).length;
    const chunk = words.slice(k, k + n);
    k += n;
    if (chunk.length !== n || norm(chunk.map((w) => w.text).join(' ')) !== norm(line)) {
      problems.push(`${p.file}: dòng "${line}" không khớp từ trả về "${chunk.map((w) => w.text).join(' ')}"`);
      break;
    }
    t.push([r3(chunk[0].start), r3(chunk[n - 1].end)]);
  }
  if (t.length !== p.lines.length) continue;
  if (k !== words.length) problems.push(`${p.file}: thừa ${words.length - k} từ`);
  const b = { file: p.file, lang: p.lang, kind: p.kind };
  if (p.topic) b.topic = p.topic;
  if (p.ids) b.ids = p.ids;
  Object.assign(b, { model: m.model_id, session: m.sid, dur: r3(m.duration_secs), t });
  batches.push({ b, url: m.url });
}

console.log(`${batches.length}/${prompts.length} lô khớp.`);
for (const x of problems) console.log('  !', x);
if (dry) process.exit(0);

for (const { b, url } of batches) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${b.file}: tải lỗi ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2000 || !(buf[0] === 0x49 || buf[0] === 0xff)) throw new Error(`${b.file}: không giống mp3`);
  const out = join(APP, 'audio', b.file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buf);
  console.log(`  ${b.file}  ${(buf.length / 1024).toFixed(0)} KB  ${b.dur}s`);
}

// Giữ lô đã có trong manifest mà lần này không tải lại; lô tải mới thay bản cũ cùng tên file.
const fresh = new Map(batches.map(({ b }) => [b.file, b]));
const kept = manifest.batches.filter((b) => !fresh.has(b.file));
manifest.batches = [...kept, ...fresh.values()];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json: ${manifest.batches.length} lô.`);

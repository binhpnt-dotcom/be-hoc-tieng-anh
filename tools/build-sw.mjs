// Tạo app/sw.js, app/offline.json (danh sách file để chơi offline) và app/audio/index.json (các file giọng thu sẵn đang có).
// Chạy lại mỗi khi sửa app:  node tools/build-sw.mjs

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../app/', import.meta.url));

// 1. Danh sách giọng thu sẵn → app/audio/index.json
//    clips[lang][id] = [file, bắt đầu, kết thúc] (giây). Lấy từ tools/voice/manifest.json:
//    mỗi lô là một file đọc nhiều câu, kèm mốc thời gian từng câu. Lô có use: false (bản thử) vào mục alt.
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const words = JSON.parse(readFileSync(join(APP, 'data', 'words.json'), 'utf8'));
const manifestPath = join(ROOT, 'tools', 'voice', 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { batches: [] };
const audio = { clips: { en: {}, vi: {} }, alt: {} };
const r3 = (x) => Math.round(x * 1000) / 1000;

function idsFor(b) {
  if (b.ids) return b.ids;
  if (b.kind === 'topic') return words.topics.map((t) => 't-' + t.id);
  const topic = words.topics.find((t) => t.id === b.topic);
  if (!topic) throw new Error(`${b.file}: không có chủ đề "${b.topic}"`);
  return topic.words.map((w) => (b.kind === 'q' ? 'q-' : '') + w.id);
}

for (const b of manifest.batches) {
  if (!existsSync(join(APP, 'audio', b.file))) throw new Error(`Thiếu file audio/${b.file}`);
  const ids = idsFor(b);
  if (ids.length !== b.t.length) throw new Error(`${b.file}: ${ids.length} câu nhưng ${b.t.length} mốc thời gian`);
  const out = b.use === false ? (audio.alt[b.file] = {}) : null;
  b.t.forEach(([s, e], i) => {
    // Nới mỗi đầu một chút cho khỏi mất âm đầu/cuối, nhưng không qua điểm giữa khoảng lặng với câu bên cạnh.
    const before = i ? (b.t[i - 1][1] + s) / 2 : 0;
    const after = i < b.t.length - 1 ? (e + b.t[i + 1][0]) / 2 : (b.dur ?? e + 0.2);
    const start = r3(Math.max(0, before, s - 0.04));
    const end = r3(Math.min(e + 0.14, after));
    if (out) out[ids[i]] = [start, end];
    else audio.clips[b.lang][ids[i]] = [b.file, start, end];
  });
}
mkdirSync(join(APP, 'audio'), { recursive: true });
writeFileSync(join(APP, 'audio', 'index.json'), JSON.stringify(audio) + '\n');

// 2. Mọi file của app, chia hai phần:
//    - khung (HTML, JS, CSS, dữ liệu, biểu tượng, khoảng 0,3 MB): sw.js lưu trọn khi cài;
//    - hình và giọng (img/e/*.webp, audio/*.mp3, khoảng 16 MB): app/js/offline.js tải dần từng file
//      theo app/offline.json, nên tắt app giữa chừng thì lần sau tải tiếp phần còn thiếu.
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name.startsWith('.')) return [];
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const isMedia = (f) => /^img\/e\/.+\.webp$/.test(f) || /^audio\/.+\.mp3$/.test(f);
const all = walk(APP)
  .map((f) => relative(APP, f).split(sep).join('/'))
  .filter((f) => f !== 'sw.js' && f !== 'offline.json')
  .sort();

const media = {};
let mediaBytes = 0;
for (const f of all.filter(isMedia)) {
  const buf = readFileSync(join(APP, f));
  media[f] = [createHash('sha256').update(buf).digest('hex').slice(0, 10), buf.length];
  mediaBytes += buf.length;
}
writeFileSync(join(APP, 'offline.json'), JSON.stringify({ media }) + '\n');

const shellFiles = [...all.filter((f) => !isMedia(f)), 'offline.json'].sort();
const hash = createHash('sha256');
let shellBytes = 0;
for (const f of shellFiles) {
  const buf = readFileSync(join(APP, f));
  shellBytes += buf.length;
  hash.update(f).update(buf);
}
// offline.json nằm trong phần khung và chứa mã băm từng hình, từng mp3: đổi bất kỳ file nào cũng ra phiên bản mới.
const version = 'be-hoc-' + hash.digest('hex').slice(0, 12);
const shell = ['./', ...shellFiles.map((f) => './' + f)];

const sw = `// TỰ SINH bởi tools/build-sw.mjs — đừng sửa tay.
const VERSION = '${version}';
const MEDIA_CACHE = 'be-hoc-media'; // hình và giọng, do js/offline.js tải dần vào
const SHELL = ${JSON.stringify(shell, null, 0)};
const MATCH = { ignoreSearch: true, ignoreVary: true };

// Khi cài chỉ lưu phần khung (nhẹ) nên xong trong vài giây, kể cả mạng chậm.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Safari trên iPhone đòi phản hồi từng đoạn (206) khi phát âm thanh thẳng từ địa chỉ file.
async function partial(req, res) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\\d*)-(\\d*)/.exec(req.headers.get('range') || '');
  const size = buf.byteLength;
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': \`bytes \${start}-\${end}/\${size}\`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    let hit = await caches.match(req, MATCH);
    if (!hit && req.mode === 'navigate') hit = await caches.match('./', MATCH);
    if (hit) return req.headers.has('range') ? partial(req, hit) : hit;
    return fetch(req);
  })());
});
`;

writeFileSync(join(APP, 'sw.js'), sw);
console.log(`sw.js: khung ${shell.length} file (${Math.round(shellBytes / 1024)} KB), hình và giọng ${Object.keys(media).length} file (${(mediaBytes / 1024 / 1024).toFixed(2)} MB), phiên bản ${version}`);
console.log(`audio/index.json: ${Object.keys(audio.clips.en).length} câu tiếng Anh, ${Object.keys(audio.clips.vi).length} câu tiếng Việt, ${Object.keys(audio.alt).length} bản thử`);

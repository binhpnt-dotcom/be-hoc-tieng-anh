// Tính lại mốc [bắt đầu, kết thúc] từng câu trong manifest.json từ khoảng lặng thật của file mp3.
// Mốc từ của ElevenLabs chỉ dùng làm gợi ý vị trí (với tiếng Việt có khi lệch hẳn), điểm cắt luôn rơi vào khoảng lặng.
// Dùng: node tools/voice/split-lines.mjs <khoảng-lặng>.json [--dry]
// File khoảng lặng: { "<file>": { "n": số khung 10 ms, "sil": [[khung đầu, khung cuối), ...] } }, đo ở ngưỡng −40 dB
// so với khung to nhất (đo trong trình duyệt bằng decodeAudioData, xem ghi chú KE-HOACH.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [silPath, ...rest] = process.argv.slice(2);
const dry = rest.includes('--dry');
const silAll = JSON.parse(readFileSync(silPath, 'utf8'));
const manifestPath = join(HERE, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const LAMBDA = 0.2; // phạt mỗi giây lệch khỏi chỗ ElevenLabs gợi ý
const sec = (f) => f / 100;
const r2 = (x) => Math.round(x * 100) / 100;

const flagged = [];
for (const b of manifest.batches) {
  const d = silAll[b.file];
  if (!d) { flagged.push(`${b.file}: chưa đo khoảng lặng`); continue; }
  // Gộp các đoạn lặng chỉ cách nhau ≤ 20 ms.
  const runs = [];
  for (const [s, e] of d.sil) {
    const last = runs.at(-1);
    if (last && s - last[1] <= 2) last[1] = e; else runs.push([s, e]);
  }
  const lead = runs[0]?.[0] === 0 ? runs[0][1] : 0;
  const trail = runs.at(-1)?.[1] === d.n ? runs.at(-1)[0] : d.n;
  const inner = runs.filter(([s, e]) => s > 0 && e < d.n && s >= lead && e <= trail);
  const L = b.t.length;
  const exp = b.t.slice(0, -1).map((x, k) => (x[1] + b.t[k + 1][0]) / 2);
  const len = inner.map(([s, e]) => sec(e - s));
  const mid = inner.map(([s, e]) => sec(s + e) / 2);
  const score = (j, k) => len[j] - LAMBDA * Math.abs(mid[j] - exp[k]);
  // best[k][j]: điểm tốt nhất khi ranh giới k là đoạn lặng j (ranh giới đi theo thứ tự).
  const K = L - 1, J = inner.length;
  if (J < K) { flagged.push(`${b.file}: chỉ có ${J} khoảng lặng cho ${K} ranh giới`); continue; }
  const best = Array.from({ length: K }, () => new Array(J).fill(-Infinity));
  const from = Array.from({ length: K }, () => new Array(J).fill(-1));
  for (let j = 0; j < J; j++) best[0][j] = score(j, 0);
  for (let k = 1; k < K; k++) {
    let run = -Infinity, arg = -1;
    for (let j = 0; j < J; j++) {
      if (j > 0 && best[k - 1][j - 1] > run) { run = best[k - 1][j - 1]; arg = j - 1; }
      if (arg >= 0) { best[k][j] = run + score(j, k); from[k][j] = arg; }
    }
  }
  let j = best[K - 1].indexOf(Math.max(...best[K - 1]));
  let pick = [];
  for (let k = K - 1; k >= 0; k--) { pick[k] = j; j = from[k][j]; }
  // Khi K khoảng lặng dài nhất tách bạch hẳn với phần còn lại thì tin chúng hơn gợi ý của ElevenLabs.
  const order = len.map((_, q) => q).sort((a, c) => len[c] - len[a]);
  const longest = order.slice(0, K).sort((a, c) => a - c);
  const gapRatio = len[order[K - 1]] / Math.max(0.01, len[order[K]] ?? 0);
  if (gapRatio >= 1.4) pick = longest;
  const how = gapRatio >= 1.4 ? 'dài nhất' : 'theo gợi ý';
  const t = [];
  for (let i = 0; i < L; i++) {
    const s = i ? inner[pick[i - 1]][1] : lead;
    const e = i < K ? inner[pick[i]][0] : trail;
    t.push([sec(s), sec(e)]);
  }
  const chosen = pick.map((p) => len[p]);
  const minChosen = Math.min(...chosen);
  const maxOther = Math.max(0, ...len.filter((_, q) => !pick.includes(q)));
  const maxDev = Math.max(...pick.map((p, k) => Math.abs(mid[p] - exp[k])));
  const shortest = Math.min(...t.map(([s, e]) => e - s));
  const note = `${b.file} [${how}]: lặng chọn ngắn nhất ${r2(minChosen)}s, lặng bỏ dài nhất ${r2(maxOther)}s, lệch gợi ý tối đa ${r2(maxDev)}s, câu ngắn nhất ${r2(shortest)}s`;
  if (minChosen < 0.18 || maxOther > 0.75 * minChosen || (how !== 'dài nhất' && maxDev > 0.6) || shortest < 0.25) flagged.push(note);
  else console.log('  ok', note);
  b.t = t;
  b.cut = 'silence';
}

console.log(`\nCần nghe lại (${flagged.length}):`);
for (const x of flagged) console.log('  !', x);
if (!dry) {
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Đã ghi manifest.json');
}

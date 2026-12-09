// Âm thanh của app.
// - Giọng đọc: ưu tiên giọng thu sẵn. Mỗi file mp3 đọc nhiều câu liền nhau; audio/index.json ghi câu nào
//   nằm ở đoạn nào ([file, bắt đầu, kết thúc] tính bằng giây). Câu chưa thu thì dùng giọng có sẵn của máy.
// - Hiệu ứng (pop, chime…): tự tạo bằng Web Audio, không cần file.
// iPhone chỉ cho phát tiếng sau lần chạm đầu tiên, nên unlock() phải được gọi trong một lần chạm.

import { store } from './store.js';

const RATES = {
  slow: { file: 0.82, tts: 0.6 },
  mid: { file: 0.92, tts: 0.72 },
  normal: { file: 1, tts: 0.88 },
};

const clips = { en: new Map(), vi: new Map() };
const voices = { en: null, vi: null };
let player = null;
let ctx = null;
let token = 0;
let unlocked = false;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function initAudio() {
  try {
    const res = await fetch('audio/index.json');
    const j = await res.json();
    for (const lang of ['en', 'vi']) clips[lang] = new Map(Object.entries(j.clips?.[lang] || {}));
  } catch { /* chưa có bộ giọng thu sẵn */ }

  if ('speechSynthesis' in window) {
    pickVoices();
    speechSynthesis.addEventListener?.('voiceschanged', pickVoices);
  }
  try {
    // Safari mới: phát tiếng kể cả khi iPhone gạt nút im lặng.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { /* trình duyệt không hỗ trợ */ }
}

function pickVoices() {
  const all = speechSynthesis.getVoices();
  const pick = (langPrefix, preferred) => {
    const list = all.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(langPrefix));
    for (const name of preferred) {
      const v = list.find((x) => x.name.includes(name));
      if (v) return v;
    }
    return list.find((v) => v.localService) || list[0] || null;
  };
  voices.en = pick('en-us', ['Samantha', 'Ava', 'Allison', 'Aria', 'Jenny', 'Google US English', 'Zira'])
    || pick('en', ['Karen', 'Moira', 'Daniel']);
  voices.vi = pick('vi', ['Linh', 'HoaiMy', 'Google Tiếng Việt', 'An']);
}

function silentWav() {
  // 0,05 giây im lặng, 8 kHz, 8-bit mono
  const n = 400;
  const buf = new Uint8Array(44 + n);
  const dv = new DataView(buf.buffer);
  const str = (o, s) => [...s].forEach((c, i) => buf[o + i] = c.charCodeAt(0));
  str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE');
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  str(36, 'data'); dv.setUint32(40, n, true);
  buf.fill(128, 44);
  let bin = '';
  buf.forEach((b) => bin += String.fromCharCode(b));
  return 'data:audio/wav;base64,' + btoa(bin);
}

// Gọi trong mỗi lần chạm: lần đầu mở khóa tiếng trên iPhone, các lần sau đánh thức lại nếu iOS đã tạm dừng.
export function unlock() {
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
    player.setAttribute('playsinline', '');
  }
  if (!unlocked) {
    unlocked = true;
    player.src = silentWav();
    player.play().catch(() => {});
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}

export function stop() {
  token++;
  if (player) player.pause();
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
}

// Đọc một chuỗi câu nối tiếp. Mỗi phần tử: { text, lang: 'en' | 'vi', id?, slow? } hoặc { pause: ms }.
// Gọi say() mới sẽ cắt câu đang đọc. Trả về true nếu đọc hết mà không bị cắt.
export async function say(seq) {
  const wasBusy = 'speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending);
  stop();
  const my = token;
  if (wasBusy) await wait(60);
  for (const item of seq) {
    if (my !== token) return false;
    if (item.pause) { await wait(item.pause); continue; }
    await speakOne(item);
  }
  return my === token;
}

function speakOne(item) {
  const r = RATES[store.s.rate] || RATES.mid;
  const lang = item.lang || 'en';
  const clip = item.id && clips[lang]?.get(item.id);
  if (clip) {
    const [file, start, end] = clip;
    return playClip(file, start, end, item.slow ? r.file * 0.8 : r.file)
      .then((ok) => (ok ? undefined : tts(item.text, lang, item.slow ? r.tts * 0.75 : r.tts)));
  }
  return tts(item.text, lang, item.slow ? r.tts * 0.75 : r.tts);
}

// Phát đoạn [start, end] (giây) của audio/<file>. Trả về true nếu phát được, hoặc nếu bị câu mới cắt ngang
// (khi đó không cần đọc bù bằng giọng máy).
// Dùng thẻ <audio> (không bị nút gạt im lặng của iPhone tắt tiếng, giữ được cao độ khi đọc chậm).
// Mỗi lần phát chỉ gắn và gỡ bộ nghe sự kiện của chính nó, để lần phát cũ đang dọn dẹp không phá lần phát mới.
let clipSeq = 0;
export function playClip(file, start, end, rate = 1) {
  return new Promise((resolve) => {
    if (!player) player = new Audio();
    const p = player;
    const my = token;
    const me = ++clipSeq;
    let done = false;
    let started = false;
    let raf = 0;
    let timer = 0;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      p.removeEventListener('error', onError);
      p.removeEventListener('ended', onEnded);
      p.removeEventListener('loadedmetadata', onMeta);
      p.removeEventListener('timeupdate', check);
      if (me === clipSeq && !p.paused) p.pause();
      resolve(ok || my !== token);
    };
    // Dừng đúng lúc hết câu; timeupdate để dự phòng khi màn hình không vẽ khung hình.
    const check = () => {
      if (done || !started) return;
      if (my !== token || me !== clipSeq) return finish(true);
      if (p.currentTime >= end) return finish(true);
      // Không tua được tới câu cần đọc: thà dùng giọng máy còn hơn đọc nhầm câu đầu file.
      if (p.currentTime < start - 0.3) return finish(false);
      raf = requestAnimationFrame(check);
    };
    const go = () => {
      if (done) return;
      if (my !== token || me !== clipSeq) return finish(true);
      p.preservesPitch = true;
      p.webkitPreservesPitch = true;
      p.defaultPlaybackRate = rate;
      p.playbackRate = rate;
      p.currentTime = start;
      timer = setTimeout(() => finish(true), ((end - start) / rate) * 1000 + 1500);
      p.play().then(() => {
        if (done) return;
        // Phát lại sau khi đã chạy hết file, trình duyệt có thể tự tua về 0: đặt lại điểm bắt đầu.
        if (p.currentTime < start - 0.15 || p.currentTime > end) p.currentTime = start;
        started = true;
        p.addEventListener('timeupdate', check);
        raf = requestAnimationFrame(check);
      }).catch(() => finish(false));
    };
    const onError = () => finish(false);
    const onEnded = () => { if (started) finish(true); };
    const onMeta = () => { clearTimeout(timer); go(); };
    p.addEventListener('error', onError);
    p.addEventListener('ended', onEnded);
    timer = setTimeout(() => finish(false), 6000);
    const whenReady = () => {
      if (p.readyState >= 1) onMeta();
      else p.addEventListener('loadedmetadata', onMeta, { once: true });
    };
    const loaded = blobs.get(file);
    if (loaded && p.src === loaded) { touch(file); whenReady(); return; }
    fileUrl(file).then((url) => {
      if (done) return;
      if (my !== token || me !== clipSeq) return finish(true);
      p.src = url;
      p.load();
      whenReady();
    }).catch(() => finish(false));
  });
}

// Mỗi file giọng được tải nguyên vào bộ nhớ (blob) rồi mới phát: blob luôn tua được tới giữa file,
// không phụ thuộc máy chủ hay service worker có trả từng khúc (Range) hay không. Giữ vài file gần nhất.
const blobs = new Map();
const touch = (file) => { const u = blobs.get(file); blobs.delete(file); blobs.set(file, u); };
async function fileUrl(file) {
  if (blobs.has(file)) { touch(file); return blobs.get(file); }
  const res = await fetch(new URL(`audio/${file}`, document.baseURI));
  if (!res.ok) throw new Error(`audio/${file}: ${res.status}`);
  const url = URL.createObjectURL(await res.blob());
  blobs.set(file, url);
  while (blobs.size > 6) {
    const [old, oldUrl] = blobs.entries().next().value;
    blobs.delete(old);
    if (player?.src !== oldUrl) URL.revokeObjectURL(oldUrl);
  }
  return url;
}

function tts(text, lang, rate) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window) || !text) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
    const v = voices[lang];
    if (v) u.voice = v;
    u.rate = rate;
    u.pitch = lang === 'en' ? 1.08 : 1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    // iOS đôi khi không báo đọc xong, nên có hạn giờ dự phòng
    const timer = setTimeout(finish, 1500 + (text.length * 150) / rate);
    u.onend = finish;
    u.onerror = finish;
    speechSynthesis.resume?.();
    speechSynthesis.speak(u);
  });
}

export function voiceInfo() {
  return {
    recordedEn: clips.en.size,
    recordedVi: clips.vi.size,
    ttsEn: voices.en ? voices.en.name : null,
    ttsVi: voices.vi ? voices.vi.name : null,
  };
}

// ---------- Hiệu ứng âm thanh ----------
export function sfx(name) {
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + 0.01;
  const tone = (freq, start, dur, type = 'sine', vol = 0.16, freqEnd = 0) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0 + start);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + start + dur);
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + start);
    o.stop(t0 + start + dur + 0.03);
  };
  switch (name) {
    case 'tap': tone(660, 0, 0.08, 'sine', 0.1, 990); break;
    case 'pop': tone(380, 0, 0.13, 'triangle', 0.18, 1300); break;
    case 'flip': tone(520, 0, 0.07, 'triangle', 0.1, 820); break;
    case 'good': tone(784, 0, 0.14, 'sine', 0.16); tone(1175, 0.1, 0.25, 'sine', 0.16); break;
    case 'boop': tone(320, 0, 0.2, 'sine', 0.1, 230); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.28, 'triangle', 0.14)); break;
    case 'gift': tone(400, 0, 0.32, 'triangle', 0.13, 1600); tone(1568, 0.3, 0.35, 'sine', 0.12); break;
    default: break;
  }
}

// Các hàm dựng giao diện dùng chung: tạo phần tử, chạm an toàn cho bé, vẽ hình, pháo giấy, nút giữ 3 giây.

import { unlock } from './audio.js';
import { data } from './data.js';

// ---------- Tạo phần tử ----------
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'onTap') onTap(el, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k.startsWith('--')) el.style.setProperty(k, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// ---------- Chạm an toàn cho trẻ nhỏ ----------
// Bé hay tì cả bàn tay lên màn hình: khi có từ 2 điểm chạm trở lên thì bỏ qua các lần chạm trong chốc lát.
// Đếm theo pointerId; ngón đầu tiên của một lần chạm mới (isPrimary) xoá sổ cũ, để số đếm không bị lệch
// khi pointerup rơi vào một phần tử đã bị gỡ khỏi trang (ví dụ giữ nút rồi màn hình đổi).
const active = new Set();
let blockUntil = 0;
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  if (e.isPrimary) active.clear();
  active.add(e.pointerId);
  if (active.size > 1) blockUntil = performance.now() + 450;
}, true);
const release = (e) => { active.delete(e.pointerId); };
window.addEventListener('pointerup', release, true);
window.addEventListener('pointercancel', release, true);
document.addEventListener('visibilitychange', () => active.clear());
document.addEventListener('click', () => unlock(), true);
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

export function onTap(el, fn) {
  el.addEventListener('click', (e) => {
    if (performance.now() < blockUntil) return;
    fn(e);
  });
}

export function replayAnim(el, cls = 'tapped') {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

// ---------- Hình ----------
export function img(key, cls) {
  return h('img', { class: cls, src: `img/e/${key}.webp`, alt: '', draggable: 'false', decoding: 'async' });
}

export function pic(word, cls = 'pic') {
  const box = h('div', { class: cls });
  if (word.draw) box.innerHTML = drawSvg(word.draw);
  else if (word.url) box.append(h('img', { class: 'mine', src: word.url, alt: '', draggable: 'false', decoding: 'async' })); // sticker riêng
  else box.append(img(word.id));
  return box;
}

export function topicIcon(topic, cls = 'pic') {
  const w = data.word(topic.icon);
  if (w) return pic(w, cls);
  const box = h('div', { class: cls });
  box.append(img(topic.icon));
  return box;
}

let gid = 0;
const NUM_COLORS = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#F43F5E', '#0EA5E9', '#84CC16'];

function roundRect(x, y, w, hh, r) {
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + hh - r}Q${x + w} ${y + hh} ${x + w - r} ${y + hh}H${x + r}Q${x} ${y + hh} ${x} ${y + hh - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

function poly(points) {
  return 'M' + points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L') + 'Z';
}

function regular(n, r, cx, cy, start = -90) {
  return poly(Array.from({ length: n }, (_, i) => {
    const a = ((start + (360 / n) * i) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }));
}

function starPath() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 45;
    const a = ((-90 + 36 * i) * Math.PI) / 180;
    pts.push([50 + r * Math.cos(a), 54 + r * Math.sin(a)]);
  }
  return poly(pts);
}

const SHAPES = {
  circle: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0-80 0Z',
  oval: 'M6 50a44 30 0 1 0 88 0a44 30 0 1 0-88 0Z',
  square: roundRect(14, 14, 72, 72, 8),
  rectangle: roundRect(4, 27, 92, 46, 8),
  triangle: 'M50 10L93 86H7Z',
  diamond: 'M50 5L90 50L50 95L10 50Z',
  star: starPath(),
  heart: 'M50 88C22 68 6 50 14 30C21 13 42 12 50 30C58 12 79 13 86 30C94 50 78 68 50 88Z',
  cross: poly([[37, 8], [63, 8], [63, 37], [92, 37], [92, 63], [63, 63], [63, 92], [37, 92], [37, 63], [8, 63], [8, 37], [37, 37]]),
  arrow: poly([[6, 38], [52, 38], [52, 18], [94, 50], [52, 82], [52, 62], [6, 62]]),
  pentagon: regular(5, 44, 50, 54),
  hexagon: regular(6, 44, 50, 50, -90),
  octagon: regular(8, 44, 50, 50, -67.5),
  crescent: 'M77 10A42 42 0 1 0 77 90A50 50 0 0 1 77 10Z',
  semicircle: 'M8 68A42 42 0 0 1 92 68Z',
  trapezoid: poly([[28, 24], [72, 24], [94, 78], [6, 78]]),
};

const BLOB = 'M50 7C73 5 93 21 91 45C97 69 77 93 52 91C27 96 6 78 9 53C3 29 25 9 50 7Z';

export function drawSvg(d) {
  const id = `g${++gid}`;
  if (d.type === 'color') {
    const white = d.value.toUpperCase() === '#FFFFFF';
    const gold = d.value.toUpperCase() === '#D4A017';
    const silver = d.value.toUpperCase() === '#C0C0C0';
    const fill = gold ? `url(#${id}gold)` : silver ? `url(#${id}silver)` : d.value;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
      <radialGradient id="${id}" cx="32%" cy="26%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FCE38A"/><stop offset=".5" stop-color="#E0AE2C"/><stop offset="1" stop-color="#B98510"/></linearGradient>
      <linearGradient id="${id}silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F5F7"/><stop offset=".5" stop-color="#C3C7CE"/><stop offset="1" stop-color="#8B9099"/></linearGradient></defs>
      <path d="${BLOB}" fill="${fill}" stroke="${white ? '#A99CC0' : 'rgba(0,0,0,.10)'}" stroke-width="${white ? 3.5 : 2}"/>
      <path d="${BLOB}" fill="url(#${id})"/></svg>`;
  }
  if (d.type === 'number') {
    const n = d.n;
    const color = NUM_COLORS[(n - 1) % NUM_COLORS.length];
    // Trên 10: hàng trên đủ 10 chấm, hàng dưới là phần lẻ (13 = 10 và 3), chấm nhỏ lại cho vừa.
    const rows = n <= 6 ? [n] : n <= 10 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [10, n - 10];
    const big = n > 10;
    const dots = rows.map((count, ri) => {
      const y = rows.length === 1 ? 82 : 76 + ri * 14;
      const gap = big ? 9 : 13;
      const x0 = big ? 50 - 4.5 * gap : 50 - ((count - 1) * gap) / 2;
      return Array.from({ length: count }, (_, i) => `<circle cx="${x0 + i * gap}" cy="${y}" r="${big ? 3.8 : 5.2}" fill="${color}"/>`).join('');
    }).join('');
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <text x="50" y="${rows.length === 1 ? 58 : 52}" text-anchor="middle" font-size="${n >= 10 ? 50 : 58}" font-weight="900"
        font-family="ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" fill="${color}" stroke="#fff" stroke-width="2.5" paint-order="stroke">${n}</text>
      ${dots}</svg>`;
  }
  if (d.type === 'shape') {
    const p = SHAPES[d.shape] || SHAPES.circle;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}c"><path d="${p}"/></clipPath></defs>
      <g clip-path="url(#${id}c)"><path d="${p}" fill="${d.value}"/>
      <ellipse cx="34" cy="28" rx="20" ry="11" fill="#fff" opacity=".32" transform="rotate(-28 34 28)"/></g>
      <path d="${p}" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }
  return '';
}

// ---------- Biểu tượng ----------
const S = (inner, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;
export const icon = {
  back: S('<path d="M15 5l-7 7 7 7"/>'),
  next: S('<path d="M9 5l7 7-7 7"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  home: S('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>'),
  replay: S('<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/>'),
  check: S('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3.2"'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" fill="#fff"/></svg>',
  gear: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>', 'class="gear" stroke-width="2"'),
  cardBack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" fill="#fff" opacity=".92"/></svg>',
};

// ---------- Pháo giấy ----------
const CONFETTI = ['#FF7A59', '#FFC93C', '#2EC48A', '#4BA8F5', '#9B6BFF', '#F472B6'];
export function confetti(root, n = 46) {
  const layer = h('div', { class: 'confetti' });
  for (let i = 0; i < n; i++) {
    const c = h('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = CONFETTI[i % CONFETTI.length];
    c.style.animationDelay = `${Math.random() * 0.35}s`;
    c.style.animationDuration = `${1.2 + Math.random() * 0.9}s`;
    c.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
    c.style.setProperty('--rot', `${360 + Math.random() * 540}deg`);
    layer.append(c);
  }
  root.append(layer);
  setTimeout(() => layer.remove(), 2600);
}

// ---------- Thông báo nhỏ cho bố mẹ ----------
export function toast(root, msg, ms = 2400) {
  root.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  root.append(t);
  setTimeout(() => t.remove(), ms);
}

// ---------- Nút phải giữ 3 giây mới mở (để bé không vô tình vào khu phụ huynh) ----------
export function holdButton({ onDone, onShort, ms = 3000, label = 'Khu phụ huynh: giữ 3 giây' }) {
  const btn = h('button', { class: 'btn-round hold', 'aria-label': label, '--hold-ms': `${ms}ms` });
  btn.innerHTML = `${icon.gear}<svg class="ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37"/></svg>`;
  let timer = null;
  let started = 0;
  const cancel = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    btn.classList.remove('holding');
    if (performance.now() - started < 600) onShort?.();
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    started = performance.now();
    btn.classList.add('holding');
    timer = setTimeout(() => {
      timer = null;
      btn.classList.remove('holding');
      onDone();
    }, ms);
  });
  btn.addEventListener('pointerup', cancel);
  btn.addEventListener('pointerleave', cancel);
  btn.addEventListener('pointercancel', cancel);
  return btn;
}

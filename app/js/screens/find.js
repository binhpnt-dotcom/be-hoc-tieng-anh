// Tìm hình: app hỏi "Where is the cow?", bé chạm vào đúng hình. Mỗi lượt 5 câu.
// Mỗi câu bé chỉ được chạm một lần: nhầm thì app chỉ hình đúng rồi sang câu sau.
// Đúng cả 5 câu ngay lần chạm đầu mới được sticker.
// Số hình tự điều chỉnh từ 2 đến 4: đúng liền 3 câu thì thêm 1 hình, nhầm 2 câu trong một lượt thì bớt 1 hình.

import { say, sfx, stop } from '../audio.js';
import { data, PHRASES, questionFor, shuffle } from '../data.js';
import { back, go } from '../nav.js';
import { askFor, praise, sayMiss } from '../speech.js';
import { save, store } from '../store.js';
import { confetti, h, icon, img, onTap, pic } from '../ui.js';
import { celebrate } from './reward.js';

const ROUND = 5;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function find({ params }) {
  const t = data.topic(params.id);
  const p = store.p;
  const el = h('section', { class: 'screen tinted', '--tint': t.tint });
  let alive = true;
  let qn = 0;
  let target = null;
  let misses = 0; // số câu nhầm trong lượt này
  let locked = false;
  const used = new Set();
  let stopCelebrate = null;

  const backBtn = h('button', { class: 'btn-round pressable', 'aria-label': 'Quay lại', html: icon.back, onTap: () => { sfx('tap'); back(); } });
  const dots = h('div', { class: 'dots' }, Array.from({ length: ROUND }, () => h('i')));
  const qText = h('div', { class: 'q' });
  const ask = h('button', { class: 'ask pressable', 'aria-label': 'Nghe lại câu hỏi' }, img('ui-speaker'), qText);
  onTap(ask, () => { if (target && !locked) talk(askFor(target)); });
  const grid = h('div', { class: 'choices' });

  el.append(
    h('header', { class: 'bar' }, backBtn, dots, h('div', { class: 'spacer' })),
    ask,
    grid,
  );

  function talk(promise) {
    ask.classList.add('talking');
    Promise.resolve(promise).finally(() => ask.classList.remove('talking'));
    return promise;
  }

  function weight(w) {
    const right = p.right[w.id] || 0;
    const wrong = p.wrong[w.id] || 0;
    return 1 + (wrong * 2) / (1 + right) + (right === 0 ? 1 : 0);
  }

  function pickTarget() {
    let pool = t.words.filter((w) => !used.has(w.id));
    if (!pool.length) pool = t.words;
    const total = pool.reduce((s, w) => s + weight(w), 0);
    let r = Math.random() * total;
    for (const w of pool) {
      r -= weight(w);
      if (r <= 0) return w;
    }
    return pool[pool.length - 1];
  }

  function next(first = false) {
    if (!alive) return;
    if (qn >= ROUND) { finish(); return; }
    const n = Math.max(2, Math.min(4, p.findChoices || 3));
    target = pickTarget();
    used.add(target.id);
    locked = false;
    const others = shuffle(t.words.filter((w) => w.id !== target.id && w.en !== target.en)).slice(0, n - 1);
    const options = shuffle([target, ...others]);

    grid.className = `choices n${n}`;
    grid.replaceChildren(...options.map((w) => {
      const b = h('button', { class: 'choice', 'aria-label': w.en }, pic(w));
      b.word = w;
      onTap(b, () => choose(w, b));
      return b;
    }));
    qText.textContent = questionFor(target);

    if (first) {
      talk(say([{ id: 'p-find', text: PHRASES.find, lang: 'en' }, { pause: 300 }, { id: `q-${target.id}`, text: questionFor(target), lang: 'en' }]));
    } else {
      talk(askFor(target));
    }
  }

  async function choose(w, btn) {
    if (locked) return;
    locked = true; // mỗi câu chỉ chạm một lần
    grid.classList.add('locked');
    const right = w.id === target.id;
    if (right) {
      btn.classList.add('good');
      sfx('good');
      confetti(el, 18);
      store.bump('right', w.id);
      p.findStreak = (p.findStreak || 0) + 1;
      if (p.findStreak >= 3 && p.findChoices < 4) { p.findChoices += 1; p.findStreak = 0; }
    } else {
      misses += 1;
      store.bump('wrong', target.id);
      btn.classList.add('bad');
      [...grid.children].find((b) => b.word === target)?.classList.add('reveal');
      sfx('boop');
      p.findStreak = 0;
      if (misses === 2 && p.findChoices > 2) p.findChoices -= 1;
    }
    save();
    dots.children[qn].classList.add(right ? 'on' : 'miss');
    qn += 1;
    // Đúng: đọc từ rồi khen. Nhầm: đọc tên hình bé chạm, rồi tên hình đúng (đang sáng lên).
    await Promise.race([right ? praise(target) : talk(sayMiss(w, target)), wait(right ? 3500 : 4500)]);
    await wait(right ? 250 : 600);
    next();
  }

  function finish() {
    stopCelebrate = celebrate(el, {
      sticker: misses === 0,
      onAgain: () => go('find', params, true),
      onDone: () => back(),
    });
  }

  setTimeout(() => next(true), 250);

  return {
    el,
    cleanup: () => { alive = false; stop(); stopCelebrate?.(); },
  };
}

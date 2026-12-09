// Tìm hình: app hỏi "Where is the cow?", bé chạm vào đúng hình. Mỗi lượt 5 câu.
// Số hình tự điều chỉnh từ 2 đến 4: đúng liền 3 câu thì thêm 1 hình, nhầm nhiều thì bớt 1 hình.

import { say, sfx, stop } from '../audio.js';
import { data, PHRASES, questionFor, shuffle } from '../data.js';
import { back, go } from '../nav.js';
import { askFor, praise, sayWrongThenAsk } from '../speech.js';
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
  let wrongs = 0;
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
    wrongs = 0;
    locked = false;
    const others = shuffle(t.words.filter((w) => w.id !== target.id)).slice(0, n - 1);
    const options = shuffle([target, ...others]);

    grid.className = `choices n${n}`;
    grid.replaceChildren(...options.map((w) => {
      const b = h('button', { class: 'choice', 'aria-label': w.en }, pic(w));
      onTap(b, () => choose(w, b));
      return b;
    }));
    qText.textContent = questionFor(target);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < qn));

    if (first) {
      talk(say([{ id: 'p-find', text: PHRASES.find, lang: 'en' }, { pause: 300 }, { id: `q-${target.id}`, text: questionFor(target), lang: 'en' }]));
    } else {
      talk(askFor(target));
    }
  }

  async function choose(w, btn) {
    if (locked || btn.disabled) return;
    if (w.id === target.id) {
      locked = true;
      grid.classList.add('locked');
      btn.classList.add('good');
      sfx('good');
      confetti(el, 18);
      if (wrongs === 0) {
        store.bump('right', w.id);
        p.findStreak = (p.findStreak || 0) + 1;
        if (p.findStreak >= 3 && p.findChoices < 4) { p.findChoices += 1; p.findStreak = 0; }
      } else {
        p.findStreak = 0;
        if (wrongs >= 2 && p.findChoices > 2) p.findChoices -= 1;
      }
      save();
      qn += 1;
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i < qn));
      await Promise.race([praise(target), wait(3500)]);
      await wait(250);
      next();
    } else {
      wrongs += 1;
      store.bump('wrong', target.id);
      btn.classList.add('bad');
      btn.disabled = true;
      sfx('boop');
      talk(sayWrongThenAsk(w, target));
    }
  }

  function finish() {
    stopCelebrate = celebrate(el, {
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

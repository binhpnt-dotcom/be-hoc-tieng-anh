// Lật thẻ ghép đôi: 6 thẻ (3 cặp), thắng 2 ván thì lên 8 thẻ (4 cặp). Lật thẻ nào app đọc từ đó.

import { sfx, stop } from '../audio.js';
import { data, shuffle } from '../data.js';
import { back, go } from '../nav.js';
import { sayPhrase, sayWord } from '../speech.js';
import { save, store } from '../store.js';
import { h, icon, onTap, pic } from '../ui.js';
import { celebrate } from './reward.js';

export function memory({ params }) {
  const t = data.topic(params.id);
  const pairs = (store.p.memoryWins || 0) >= 2 ? 4 : 3;
  const picks = shuffle(t.words).slice(0, pairs);
  const deck = shuffle([...picks, ...picks]);
  const el = h('section', { class: 'screen tinted', '--tint': t.tint });
  let open = [];
  let matched = 0;
  let busy = false;
  let alive = true;
  let stopCelebrate = null;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

  const backBtn = h('button', { class: 'btn-round pressable', 'aria-label': 'Quay lại', html: icon.back, onTap: () => { sfx('tap'); back(); } });
  const dots = h('div', { class: 'dots' }, Array.from({ length: pairs }, () => h('i')));
  const grid = h('div', { class: 'mem' });

  grid.append(...deck.map((w) => {
    const card = h('button', { class: 'mcard', 'aria-label': 'Thẻ úp' },
      h('div', { class: 'inner' },
        h('div', { class: 'face back', html: icon.cardBack }),
        h('div', { class: 'face front' }, pic(w)),
      ),
    );
    card.word = w;
    onTap(card, () => flip(card));
    return card;
  }));

  el.append(h('header', { class: 'bar' }, backBtn, dots, h('div', { class: 'spacer' })), grid);

  function flip(card) {
    if (busy || card.classList.contains('up')) return;
    card.classList.add('up');
    card.setAttribute('aria-label', card.word.en);
    sfx('flip');
    sayWord(card.word);
    open.push(card);
    if (open.length < 2) return;

    busy = true;
    const [a, b] = open;
    open = [];
    if (a.word.id === b.word.id) {
      later(() => {
        a.classList.add('done');
        b.classList.add('done');
        sfx('good');
        matched += 1;
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i < matched));
        busy = false;
        if (matched === pairs) later(win, 800);
      }, 450);
    } else {
      later(() => {
        a.classList.remove('up');
        b.classList.remove('up');
        a.setAttribute('aria-label', 'Thẻ úp');
        b.setAttribute('aria-label', 'Thẻ úp');
        busy = false;
      }, 1400);
    }
  }

  function win() {
    store.p.memoryWins = (store.p.memoryWins || 0) + 1;
    save();
    stopCelebrate = celebrate(el, {
      onAgain: () => go('memory', params, true),
      onDone: () => back(),
    });
  }

  later(() => sayPhrase('match'), 250);

  return {
    el,
    cleanup: () => { alive = false; timers.forEach(clearTimeout); stop(); stopCelebrate?.(); },
  };
}

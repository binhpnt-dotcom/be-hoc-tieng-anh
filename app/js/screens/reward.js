// Ăn mừng khi xong một lượt chơi và tặng sticker.
// sticker: false khi bé có nhầm trong lượt: khen nhẹ, không có quà, nút Chơi lại nhún nhảy mời chơi tiếp.

import { sfx, stop } from '../audio.js';
import { data, pickOne } from '../data.js';
import { save, store } from '../store.js';
import { sayPhrase, sayWord } from '../speech.js';
import { confetti, h, icon, img, onTap, pic } from '../ui.js';

export function earnSticker() {
  const got = new Set(store.p.stickers);
  const left = data.stickerPool.filter((w) => !got.has(w.id));
  if (!left.length) return null;
  const w = pickOne(left);
  store.p.stickers.push(w.id);
  save(true);
  return w;
}

export function celebrate(root, { onAgain, onDone, sticker: earned = true }) {
  let alive = true;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

  const hero = h('div');
  const msg = h('div', { class: 'msg' }, 'Yay!');
  const hint = h('div', { class: 'tap-hint' });
  const row = h('div', { class: 'row' });
  const ov = h('div', { class: 'overlay' }, hero, msg, hint, row);
  root.append(ov);

  if (!earned) {
    sfx('good');
    msg.textContent = 'Let’s play!';
    showButtons(img('ui-star', 'hero'), true);
    sayPhrase('play');
    return () => { alive = false; timers.forEach(clearTimeout); };
  }

  sfx('win');
  confetti(ov);
  hero.replaceChildren(img('ui-party', 'hero'));
  sayPhrase('yay');

  later(() => {
    const sticker = earnSticker();
    if (!sticker) { showButtons(img('ui-trophy', 'hero')); return; }
    const gift = h('button', { class: 'gift-btn', 'aria-label': 'Mở quà' }, img('ui-gift', 'hero gift'));
    hero.replaceChildren(gift);
    msg.textContent = '';
    hint.textContent = '👆';
    sayPhrase('sticker');
    onTap(gift, () => {
      sfx('gift');
      confetti(ov, 30);
      hint.textContent = '';
      msg.textContent = sticker.en;
      const big = pic(sticker, 'pic hero sticker');
      onTap(big, () => sayWord(sticker));
      showButtons(big);
      sayWord(sticker);
    });
  }, 1900);

  function showButtons(heroEl, nudge = false) {
    hero.replaceChildren(heroEl);
    const again = h('button', { class: `btn-round pressable${nudge ? ' nudge' : ''}`, 'aria-label': 'Chơi lại', html: icon.replay });
    onTap(again, () => { sfx('tap'); finish(onAgain); });
    const done = h('button', { class: 'btn-round go pressable', 'aria-label': 'Xong', html: icon.check });
    onTap(done, () => { sfx('tap'); finish(onDone); });
    row.replaceChildren(again, done);
  }

  function finish(fn) {
    alive = false;
    timers.forEach(clearTimeout);
    stop();
    ov.remove();
    fn?.();
  }

  return () => { alive = false; timers.forEach(clearTimeout); };
}

// Sổ sticker: 48 con vật. Sticker đã nhận hiện màu, chưa nhận hiện bóng mờ.

import { sfx, stop } from '../audio.js';
import { data } from '../data.js';
import { back } from '../nav.js';
import { sayWord } from '../speech.js';
import { store } from '../store.js';
import { h, icon, onTap, pic, replayAnim } from '../ui.js';

export function stickers() {
  const pool = data.stickerPool;
  const got = new Set(store.p.stickers);

  const backBtn = h('button', { class: 'btn-round pressable', 'aria-label': 'Quay lại', html: icon.back, onTap: () => { sfx('tap'); back(); } });
  const grid = h('div', { class: 'stickers' }, pool.map((w) => {
    const has = got.has(w.id);
    const slot = h('button', { class: `slot${has ? '' : ' locked'}`, 'aria-label': has ? w.en : 'Chưa có' }, pic(w));
    onTap(slot, () => {
      if (!has) { sfx('boop'); return; }
      replayAnim(slot);
      sayWord(w);
    });
    return slot;
  }));

  const el = h('section', { class: 'screen' },
    h('header', { class: 'bar' }, backBtn, h('div', { class: 'title' }, `Stickers ${got.size}/${pool.length}`), h('div', { class: 'spacer' })),
    h('div', { class: 'scroll' }, grid),
  );
  return { el, cleanup: () => stop() };
}

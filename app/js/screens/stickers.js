// Sổ sticker: sticker riêng của nhà mình (nếu có) rồi 48 con vật. Đã nhận hiện màu, chưa nhận hiện bóng mờ.

import { sfx, stop } from '../audio.js';
import { back } from '../nav.js';
import { saySticker } from '../speech.js';
import { store } from '../store.js';
import { h, icon, onTap, pic, replayAnim } from '../ui.js';
import { allStickers } from './reward.js';

export function stickers() {
  const pool = allStickers();
  const got = new Set(store.p.stickers);
  const count = pool.filter((w) => got.has(w.id)).length;

  const backBtn = h('button', { class: 'btn-round pressable', 'aria-label': 'Quay lại', html: icon.back, onTap: () => { sfx('tap'); back(); } });
  const grid = h('div', { class: 'stickers' }, pool.map((w) => {
    const has = got.has(w.id);
    const slot = h('button', { class: `slot${has ? '' : ' locked'}`, 'aria-label': has ? (w.en || 'Sticker') : 'Chưa có' }, pic(w));
    onTap(slot, () => {
      if (!has) { sfx('boop'); return; }
      replayAnim(slot);
      saySticker(w);
    });
    return slot;
  }));

  const el = h('section', { class: 'screen' },
    h('header', { class: 'bar' }, backBtn, h('div', { class: 'title' }, `Stickers ${count}/${pool.length}`), h('div', { class: 'spacer' })),
    h('div', { class: 'scroll' }, grid),
  );
  return { el, cleanup: () => stop() };
}

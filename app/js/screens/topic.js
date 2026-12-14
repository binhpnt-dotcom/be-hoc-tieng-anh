// Một chủ đề: lưới thẻ (Xem thẻ), chạm để phóng to và nghe; nút vào Tìm hình và Lật thẻ.
// Chủ đề trộn có thêm nút xúc xắc để lấy bộ từ khác.

import { say, sfx, stop } from '../audio.js';
import { data, shuffleMix } from '../data.js';
import { go, home } from '../nav.js';
import { store } from '../store.js';
import { sayWord } from '../speech.js';
import { h, icon, img, onTap, pic, replayAnim } from '../ui.js';

export function topic({ params }) {
  const t = data.topic(params.id);
  const words = t.words;
  const el = h('section', { class: 'screen tinted', '--tint': t.tint });
  let viewer = null;

  const backBtn = h('button', { class: 'btn-round pressable', 'aria-label': 'Về màn hình chính', html: icon.home, onTap: () => { sfx('tap'); home(); } });
  const titleBtn = h('button', { class: 'title', onTap: () => say([{ id: `t-${t.id}`, text: t.en, lang: 'en' }]) }, t.en);

  const grid = h('div', { class: 'grid2' }, words.map((w, i) => {
    const card = h('button', { class: 'tile card pressable', 'aria-label': `${w.en} – ${w.vi}` }, pic(w), h('div', { class: 'label' }, w.en));
    onTap(card, () => { sfx('tap'); openViewer(i); });
    return card;
  }));

  const findBtn = h('button', { class: 'play-btn find', 'aria-label': 'Chơi Tìm hình' }, img('ui-search'), 'Find');
  onTap(findBtn, () => { sfx('pop'); go('find', { id: t.id }); });
  const matchBtn = h('button', { class: 'play-btn match', 'aria-label': 'Chơi Lật thẻ' }, img('ui-cards'), 'Match');
  onTap(matchBtn, () => { sfx('pop'); go('memory', { id: t.id }); });

  el.append(
    h('header', { class: 'bar' }, backBtn, titleBtn, t.id === 'mix' ? reshuffleBtn() : h('div', { class: 'spacer' })),
    h('div', { class: 'scroll has-dock' }, grid),
    h('nav', { class: 'dock' }, findBtn, matchBtn),
  );

  function reshuffleBtn() {
    const b = h('button', { class: 'btn-round pressable', 'aria-label': 'Đổi bộ từ khác' }, img('dice'));
    onTap(b, () => { sfx('flip'); shuffleMix(store.s.hidden); go('topic', { id: 'mix' }, true); });
    return b;
  }

  // ---------- Xem thẻ phóng to ----------
  function openViewer(start) {
    let idx = start;
    const big = h('div', { class: 'big' });
    const wordEl = h('div', { class: 'word' });
    const viEl = h('div', { class: 'vi' });
    const counter = h('div', { class: 'counter' });

    const close = h('button', { class: 'btn-round pressable', 'aria-label': 'Đóng', html: icon.close });
    onTap(close, () => { sfx('tap'); closeViewer(); });
    const prev = h('button', { class: 'btn-round pressable', 'aria-label': 'Thẻ trước', html: icon.back });
    onTap(prev, () => move(-1));
    const next = h('button', { class: 'btn-round pressable', 'aria-label': 'Thẻ sau', html: icon.next });
    onTap(next, () => move(1));
    let swiped = false;
    onTap(big, () => { if (swiped) { swiped = false; return; } replayAnim(big, 'bump'); sayWord(words[idx], { twice: false }); });

    const stage = h('div', { class: 'stage' }, big, wordEl, viEl);
    viewer = h('div', { class: 'viewer', '--tint': t.tint },
      h('header', { class: 'bar' }, close, h('div', { class: 'title' }, t.en), h('div', { class: 'spacer' })),
      stage,
      h('div', { class: 'nav' }, prev, counter, next),
    );

    // Vuốt ngang để sang thẻ khác
    let x0 = null;
    stage.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) { swiped = true; setTimeout(() => { swiped = false; }, 400); move(dx < 0 ? 1 : -1); }
    });

    function show() {
      const w = words[idx];
      big.replaceChildren(pic(w));
      wordEl.textContent = w.en;
      viEl.textContent = w.vi;
      counter.textContent = `${idx + 1} / ${words.length}`;
      replayAnim(big, 'bump');
      sayWord(w, { twice: true });
    }

    function move(d) {
      sfx('flip');
      idx = (idx + d + words.length) % words.length;
      show();
    }

    el.append(viewer);
    show();
  }

  function closeViewer() {
    stop();
    viewer?.remove();
    viewer = null;
  }

  return { el, cleanup: () => stop() };
}

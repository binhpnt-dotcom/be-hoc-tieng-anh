// Màn mở đầu và màn hình chính (20 chủ đề, cộng ô "Mix it up" trộn từ của mọi chủ đề).

import { say, sfx } from '../audio.js';
import { data, shuffleMix } from '../data.js';
import { go, reset } from '../nav.js';
import { offlineText, onOffline } from '../offline.js';
import { sayHello } from '../speech.js';
import { store, timeIsUp } from '../store.js';
import { h, holdButton, icon, img, onTap, pic, replayAnim, toast, topicIcon } from '../ui.js';

export function splash() {
  const name = store.s.name.trim();
  // Dòng nhỏ cho bố mẹ: app đã lưu đủ để chơi khi không có mạng chưa.
  const note = h('div', { class: 'offline-note', role: 'status' });
  const unwatch = onOffline((st) => {
    note.textContent = offlineText(st);
    note.dataset.status = st.status;
  });
  const el = h('section', { class: 'screen splash' },
    img('ui-chick', 'hero'),
    h('div', { class: 'name' }, name ? `Hi, ${name}!` : 'Hello!'),
    h('button', {
      class: 'big-play',
      'aria-label': 'Bắt đầu chơi',
      html: icon.play,
      onTap: () => {
        sfx('pop');
        if (timeIsUp()) { reset('bye'); return; }
        sayHello();
        reset('home');
      },
    }),
    note,
  );
  return { el, cleanup: unwatch };
}

export function home() {
  const s = store.s;
  const topics = data.topics.filter((t) => !s.hidden.includes(t.id));
  const count = store.p.stickers.length;

  const el = h('section', { class: 'screen' });
  let leaving = false;
  let navTimer = null;

  const stickerBtn = h('button', {
    class: 'btn-round pressable',
    'aria-label': 'Sổ sticker',
    onTap: () => { sfx('tap'); go('stickers'); },
  }, img('ui-book'), count ? h('span', { class: 'badge' }, count) : null);

  const parentBtn = holdButton({
    onDone: () => go('parent'),
    onShort: () => toast(el, 'Bố mẹ giữ nút này 3 giây để mở khu phụ huynh'),
  });

  function tileFor(t, art, cls = '', before = null) {
    const tile = h('button', {
      class: `tile pressable ${cls}`,
      '--tint': t.tint,
      'aria-label': `${t.en} – ${t.vi}`,
    }, art, h('div', { class: 'label' }, t.en));
    onTap(tile, () => {
      if (leaving) return;
      leaving = true;
      replayAnim(tile);
      sfx('tap');
      before?.();
      say([{ id: `t-${t.id}`, text: t.en, lang: 'en' }]);
      navTimer = setTimeout(() => go('topic', { id: t.id }), 380);
    });
    return tile;
  }

  // Ô trộn chỉ có nghĩa khi đang hiện từ hai chủ đề trở lên. Mỗi lần chạm vào lấy bộ từ mới.
  const mix = data.mix;
  const mixTile = mix && topics.length >= 2
    ? tileFor(mix, h('div', { class: 'mosaic' }, mix.icons.map((id) => pic(data.word(id)))), 'mix', () => shuffleMix(s.hidden))
    : null;

  const grid = h('div', { class: 'grid2' }, mixTile, topics.map((t) => tileFor(t, topicIcon(t))));

  el.append(
    h('header', { class: 'bar' }, stickerBtn, h('div', { class: 'title' }, 'Bé học tiếng Anh'), parentBtn),
    h('div', { class: 'scroll' },
      h('div', { class: 'hello' }, img('wave'), s.name.trim() ? `Hi, ${s.name.trim()}!` : 'Hello!'),
      grid,
    ),
  );
  return { el, cleanup: () => clearTimeout(navTimer) };
}

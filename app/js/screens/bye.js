// Hết giờ chơi: màn "Bye bye" khóa app. Bố mẹ giữ nút bánh răng 3 giây để mở.

import { say } from '../audio.js';
import { PHRASES } from '../data.js';
import { go } from '../nav.js';
import { h, holdButton, img, toast } from '../ui.js';

export function bye() {
  const stars = h('div', { class: 'stars' }, Array.from({ length: 22 }, () => {
    const s = h('i');
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 60}%`;
    s.style.animationDelay = `${Math.random() * 2.4}s`;
    return s;
  }));

  const el = h('section', { class: 'screen bye' });
  const corner = h('div', { class: 'corner' }, holdButton({
    onDone: () => go('parent'),
    onShort: () => toast(el, 'Bố mẹ giữ nút này 3 giây để mở khu phụ huynh'),
  }));

  el.append(
    stars,
    corner,
    img('ui-sleep', 'hero'),
    h('div', { class: 'msg' }, 'Bye bye!'),
    h('div', { class: 'sub' }, 'Hết giờ chơi rồi. Bố mẹ giữ nút bánh răng 3 giây để mở thêm lượt mới.'),
  );

  setTimeout(() => say([{ id: 'p-rest', text: PHRASES.rest, lang: 'en' }]), 300);
  return { el };
}

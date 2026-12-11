// Khởi động app: nạp dữ liệu, âm thanh, chuyển màn, hẹn giờ, chạy offline.

import { initAudio } from './audio.js';
import { loadData } from './data.js';
import { loadMyStickers } from './mystickers.js';
import { currentName, initNav, reset } from './nav.js';
import { startOffline } from './offline.js';
import { bye } from './screens/bye.js';
import { find } from './screens/find.js';
import { home, splash } from './screens/home.js';
import { memory } from './screens/memory.js';
import { parent } from './screens/parent.js';
import { stickers } from './screens/stickers.js';
import { topic } from './screens/topic.js';
import { resumeSession, save, tickSession, timeIsUp } from './store.js';

const NOT_COUNTED = new Set(['splash', 'parent', 'bye']);

async function boot() {
  const root = document.getElementById('app');
  await Promise.all([loadData(), initAudio(), loadMyStickers()]);
  initNav(root, { splash, home, topic, find, memory, stickers, parent, bye });
  reset('splash');

  // Đếm giờ chơi khi app đang mở trên màn hình (không tính màn mở đầu, khu phụ huynh, màn hết giờ).
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const screen = currentName();
    if (NOT_COUNTED.has(screen)) return;
    tickSession();
    if (timeIsUp()) reset('bye');
  }, 5000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (!NOT_COUNTED.has(currentName())) tickSession();
      save(true);
    } else if (!NOT_COUNTED.has(currentName())) {
      resumeSession();
      if (timeIsUp()) reset('bye');
    }
  });

  if (registerServiceWorker()) startOffline();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return false;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Khi đang sửa app trên máy tính thì không bật bộ nhớ offline (trừ khi thêm ?sw=1 để thử).
  if (local && !new URLSearchParams(location.search).has('sw')) return false;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  return true;
}

boot().catch((err) => {
  document.getElementById('app').textContent = 'Có lỗi khi mở app. Hãy tắt app rồi mở lại.';
  console.error(err);
});

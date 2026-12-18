// Lưu hình và giọng đọc vào máy để bé chơi được khi không có mạng.
//
// sw.js lưu phần khung app (HTML, JS, dữ liệu, khoảng 0,3 MB) ngay khi cài. Phần nặng (hình và mp3,
// khoảng 20 MB) tải dần ở đây, từng file một: tắt app giữa chừng thì lần sau chỉ tải tiếp phần còn
// thiếu. Danh sách file kèm mã băm lấy từ offline.json (do tools/build-sw.mjs sinh ra); file nào đổi
// nội dung thì mã băm đổi, bản cũ bị xóa và bản mới được tải về.

const MEDIA_CACHE = 'be-hoc-media'; // trùng tên trong sw.js
const WORKERS = 4;
const MAX_FAILS = 3; // hỏng liền mấy file thì coi như mất mạng, đợi lần sau

const state = { status: 'off', done: 0, total: 0, doneBytes: 0, totalBytes: 0 };
const subs = new Set();
let running = null;

export const offlineState = () => ({ ...state });

/** Gọi fn ngay với trạng thái hiện tại và mỗi lần trạng thái đổi. Trả về hàm hủy theo dõi. */
export function onOffline(fn) {
  subs.add(fn);
  fn(offlineState());
  return () => subs.delete(fn);
}

function set(patch) {
  Object.assign(state, patch);
  for (const fn of subs) fn(offlineState());
}

export function startOffline() {
  if (!('caches' in window) || !('serviceWorker' in navigator)) {
    set({ status: 'unsupported' });
    return;
  }
  checkOffline();
  window.addEventListener('online', () => checkOffline());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.status === 'paused') checkOffline();
  });
}

/** Kiểm tra lại và tải tiếp phần còn thiếu. Gọi nhiều lần cùng lúc chỉ chạy một lượt. */
export function checkOffline() {
  if (state.status === 'unsupported') return Promise.resolve();
  running ??= fill()
    .catch(() => set({ status: 'paused' }))
    .finally(() => { running = null; });
  return running;
}

async function fill() {
  if (state.status !== 'loading') set({ status: 'checking' });
  const list = await (await fetch('offline.json')).json();

  const want = new Map();
  for (const [path, [hash, size]] of Object.entries(list.media)) {
    want.set(new URL(`${path}?v=${hash}`, document.baseURI).href, size);
  }
  let totalBytes = 0;
  for (const size of want.values()) totalBytes += size;

  // Xóa bản cũ trước khi tải bản mới, để sw.js không trả nhầm bản cũ cho lần tải này.
  const cache = await caches.open(MEDIA_CACHE);
  const have = new Set();
  for (const req of await cache.keys()) {
    if (want.has(req.url)) have.add(req.url);
    else await cache.delete(req);
  }
  let done = have.size;
  let doneBytes = 0;
  for (const url of have) doneBytes += want.get(url);
  set({ total: want.size, totalBytes, done, doneBytes });

  const todo = [...want.keys()].filter((url) => !have.has(url));
  if (todo.length) set({ status: 'loading' });
  let fails = 0;
  const worker = async () => {
    while (todo.length && fails < MAX_FAILS) {
      const url = todo.shift();
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status}`);
        await cache.put(url, res);
        fails = 0;
        done += 1;
        doneBytes += want.get(url);
        set({ done, doneBytes });
      } catch {
        fails += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));

  if (done < want.size) {
    set({ status: 'paused' });
    return;
  }
  // Phần khung do sw.js giữ: chỉ báo xong khi sw.js đã cài xong.
  if (!(await swActive())) {
    set({ status: 'paused' });
    return;
  }
  set({ status: 'ready' });
  Promise.resolve(navigator.storage?.persist?.()).catch(() => {});
}

async function swActive(ms = 60000) {
  const timeout = new Promise((resolve) => setTimeout(resolve, ms, null));
  const reg = await Promise.race([navigator.serviceWorker.ready, timeout]);
  return Boolean(reg?.active);
}

const mb = (bytes) => (bytes / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

/** Câu báo trạng thái cho bố mẹ. detail = true thì thêm số file và dung lượng. */
export function offlineText(st, detail = false) {
  const pct = st.totalBytes ? Math.floor((st.doneBytes / st.totalBytes) * 100) : 0;
  const extra = detail && st.total ? ` (${st.done}/${st.total} file, ${mb(st.doneBytes)}/${mb(st.totalBytes)} MB)` : '';
  switch (st.status) {
    case 'loading':
      return `Đang tải để chơi khi không có mạng: ${pct}%${extra}. Giữ app mở đến khi xong nhé.`;
    case 'paused':
      return st.total && st.done === st.total
        ? 'Đã tải xong hình và tiếng nhưng app chưa cài xong. Tắt hẳn app rồi mở lại khi có mạng.'
        : `Mới tải được ${pct}%${extra}. Mở app lúc có mạng để tải tiếp.`;
    case 'ready':
      return `Đã sẵn sàng chơi khi không có mạng${detail ? ` (${mb(st.totalBytes)} MB đã lưu trên máy)` : ''}.`;
    case 'unsupported':
      return detail ? 'Trình duyệt này không lưu được app để chơi khi không có mạng.' : '';
    default:
      return '';
  }
}

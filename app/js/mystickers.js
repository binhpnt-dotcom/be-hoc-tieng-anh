// Sticker riêng của nhà mình: bố mẹ chọn ảnh trong máy (khu phụ huynh), bé nhận dần như sticker con vật.
//
// Ảnh được thu nhỏ (cạnh dài tối đa 512 px) rồi lưu trong IndexedDB của chính máy này: không nằm trong
// mã nguồn app, không gửi đi đâu. Xoá app khỏi màn hình chính thì ảnh cũng mất theo.

const DB = 'be-hoc-tieng-anh';
const STORE = 'my-stickers';
const MAX_SIDE = 512;

// [{ id, en, url, added, mine: true }]: en là tên bố mẹ đặt (có thể trống), url là địa chỉ tạm của ảnh.
let list = [];

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

const toItem = (row) => ({ id: row.id, en: row.name || '', url: URL.createObjectURL(row.blob), added: row.added, mine: true });

/** Đọc các sticker riêng đã lưu. Gọi một lần khi mở app; lỗi thì coi như chưa có. */
export async function loadMyStickers() {
  if (!('indexedDB' in window)) return list;
  try {
    const rows = await run('readonly', (s) => s.getAll());
    list.forEach((x) => URL.revokeObjectURL(x.url));
    list = rows.sort((a, b) => a.added - b.added).map(toItem);
  } catch {
    list = [];
  }
  return list;
}

/** Các sticker riêng, theo thứ tự bố mẹ thêm vào. */
export const myStickers = () => list;

export async function addMySticker(file, name = '') {
  const blob = await shrink(file);
  const row = {
    id: `my-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    blob,
    added: Date.now(),
  };
  await run('readwrite', (s) => s.put(row));
  const item = toItem(row);
  list.push(item);
  return item;
}

export async function removeMySticker(id) {
  await run('readwrite', (s) => s.delete(id));
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) {
    URL.revokeObjectURL(list[i].url);
    list.splice(i, 1);
  }
}

// Thu nhỏ ảnh cho nhẹ. Ảnh chụp (JPEG) giữ JPEG; ảnh khác lưu PNG để giữ nền trong suốt.
async function shrink(file) {
  const src = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = src;
    await im.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const out = await new Promise((resolve) => c.toBlob(resolve, type, 0.86));
    if (!out) throw new Error('Không thu nhỏ được ảnh');
    return out;
  } finally {
    URL.revokeObjectURL(src);
  }
}

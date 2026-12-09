// Lưu cài đặt và tiến độ của bé ngay trên máy (localStorage). Không gửi đi đâu.

const KEY = 'be-hoc-tieng-anh.v1';
export const SESSION_GAP_MS = 30 * 60 * 1000; // nghỉ quá 30 phút thì tính là lượt chơi mới

function defaults() {
  return {
    settings: {
      name: '',
      vi: false,          // đọc thêm nghĩa tiếng Việt
      rate: 'mid',        // slow | mid | normal
      limitMin: 15,       // 0 = không hẹn giờ
      hidden: [],         // id các chủ đề bị ẩn
    },
    progress: {
      heard: {},          // id từ -> số lần nghe
      right: {},          // id từ -> số lần tìm đúng
      wrong: {},          // id từ -> số lần chọn nhầm
      findChoices: 3,     // số hình trong trò Tìm hình (tự tăng giảm 2–4)
      findStreak: 0,
      memoryWins: 0,
      stickers: [],       // id các sticker đã nhận, theo thứ tự
    },
    session: { used: 0, last: 0 },
    daily: {},            // 'YYYY-MM-DD' -> ms đã chơi
  };
}

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  for (const k of Object.keys(base)) {
    const b = base[k];
    const s = saved[k];
    if (s === undefined) continue;
    const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    if (isObj(b) && isObj(s)) {
      // Bảng tra (heard, right, wrong, daily) mặc định rỗng: lấy nguyên bảng đã lưu.
      base[k] = Object.keys(b).length ? merge(b, s) : { ...s };
    } else {
      base[k] = s;
    }
  }
  return base;
}

let state = defaults();
try {
  state = merge(defaults(), JSON.parse(localStorage.getItem(KEY) || 'null'));
} catch {
  state = defaults();
}

let timer = null;
export function save(now = false) {
  clearTimeout(timer);
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ đầy: bỏ qua */ }
  };
  if (now) write(); else timer = setTimeout(write, 300);
}

export const store = {
  get s() { return state.settings; },
  get p() { return state.progress; },
  get session() { return state.session; },
  get daily() { return state.daily; },
  set(key, value) { state.settings[key] = value; save(); },
  bump(kind, id) {
    const m = state.progress[kind];
    m[id] = (m[id] || 0) + 1;
    save();
  },
  resetProgress() {
    const keep = state.settings;
    state = defaults();
    state.settings = keep;
    save(true);
  },
};

export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Cộng thời gian chơi. Gọi định kỳ khi app đang hiện trên màn hình.
export function tickSession(now = Date.now()) {
  const ses = state.session;
  if (!ses.last || now - ses.last > SESSION_GAP_MS) {
    ses.used = 0;
  } else {
    const delta = Math.min(now - ses.last, 10_000); // máy ngủ thì không cộng dồn
    ses.used += delta;
    const d = today();
    state.daily[d] = (state.daily[d] || 0) + delta;
  }
  ses.last = now;
  save();
}

// Quay lại app sau khi ẩn: không cộng khoảng thời gian bị ẩn, chỉ kiểm tra có phải lượt mới không.
export function resumeSession(now = Date.now()) {
  const ses = state.session;
  if (!ses.last || now - ses.last > SESSION_GAP_MS) ses.used = 0;
  ses.last = now;
  save();
}

export function startNewSession() {
  state.session.used = 0;
  state.session.last = Date.now();
  save(true);
}

export function timeIsUp() {
  const lim = state.settings.limitMin;
  if (!lim) return false;
  const ses = state.session;
  if (!ses.last || Date.now() - ses.last > SESSION_GAP_MS) return false;
  return ses.used >= lim * 60_000;
}

// Nạp danh sách từ (data/words.json) và các hàm tra cứu.

export const STICKER_TOPICS = ['farm', 'wild', 'sea', 'bugs'];

export const PHRASES = {
  hello: 'Hello! Let’s play!',
  play: 'Let’s play!',
  find: 'Let’s find it!',
  match: 'Let’s match!',
  great: 'Great job!',
  welldone: 'Well done!',
  yay: 'Yay! You did it!',
  awesome: 'Awesome!',
  sticker: 'You got a sticker!',
  open: 'Open it!',
  rest: 'Time to rest! Bye bye!',
  more: 'One more time!',
  test: 'Hello! Let’s learn English!',
};

export const PRAISE = ['great', 'welldone', 'awesome', 'yay'];

let db = null;
let mix = null;

export async function loadData() {
  const res = await fetch('data/words.json');
  const json = await res.json();
  const topics = json.topics;
  const byId = new Map();
  const topicOf = new Map();
  for (const t of topics) {
    for (const w of t.words) {
      byId.set(w.id, w);
      topicOf.set(w.id, t);
    }
  }
  db = { topics, byId, topicOf, ui: json.ui || {} };
  mix = json.mix ? { ...json.mix, words: [] } : null;
  return db;
}

export const data = {
  get topics() { return db.topics; },
  topic(id) {
    if (id === 'mix') return mix.words.length ? mix : shuffleMix();
    return db.topics.find((t) => t.id === id);
  },
  get mix() { return mix; },
  word(id) { return db.byId.get(id); },
  topicOf(id) { return db.topicOf.get(id); },
  get allWords() { return [...db.byId.values()]; },
  get stickerPool() {
    return db.topics.filter((t) => STICKER_TOPICS.includes(t.id)).flatMap((t) => t.words);
  },
};

// Chủ đề trộn: lấy ngẫu nhiên mix.size từ, lần lượt mỗi chủ đề (đang hiện) một từ,
// bỏ từ trùng tên tiếng Anh (vd. "orange" quả cam và màu cam) để câu hỏi không có hai đáp án.
export function shuffleMix(hidden = []) {
  const shown = db.topics.filter((t) => !hidden.includes(t.id));
  const pools = shuffle(shown.length ? shown : db.topics).map((t) => shuffle(t.words));
  const seen = new Set();
  const out = [];
  while (out.length < mix.size && pools.some((p) => p.length)) {
    for (const p of pools) {
      if (out.length >= mix.size) break;
      while (p.length) {
        const w = p.pop();
        const key = w.en.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(w);
        break;
      }
    }
  }
  mix.words = out;
  return mix;
}

// Câu hỏi trong trò Tìm hình: "Where is the cow?"
export function questionFor(word) {
  if (word.q) return word.q;
  const t = data.topicOf(word.id);
  return (t?.ask || 'Where is the {w}?').replace('{w}', word.en);
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

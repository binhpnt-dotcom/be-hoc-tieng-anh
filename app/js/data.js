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
  return db;
}

export const data = {
  get topics() { return db.topics; },
  topic(id) { return db.topics.find((t) => t.id === id); },
  word(id) { return db.byId.get(id); },
  topicOf(id) { return db.topicOf.get(id); },
  get allWords() { return [...db.byId.values()]; },
  get stickerPool() {
    return db.topics.filter((t) => STICKER_TOPICS.includes(t.id)).flatMap((t) => t.words);
  },
};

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

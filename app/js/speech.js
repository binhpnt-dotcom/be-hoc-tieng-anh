// Các câu app đọc cho bé, ghép từ âm thanh và văn bản.
// Mỗi câu có id riêng để sau này thay bằng file thu sẵn (audio/en/<id>.mp3).

import { say } from './audio.js';
import { PHRASES, PRAISE, pickOne, questionFor } from './data.js';
import { store } from './store.js';

const en = (id, text, extra = {}) => ({ id, text, lang: 'en', ...extra });
const vi = (id, text) => ({ id, text, lang: 'vi' });

// Đọc một từ: "cow" (rồi "con bò" nếu bật tiếng Việt).
export function sayWord(w, { twice = false } = {}) {
  store.bump('heard', w.id);
  const seq = [en(w.id, w.en)];
  if (twice) seq.push({ pause: 450 }, en(w.id, w.en, { slow: true }));
  if (store.s.vi) seq.push({ pause: 350 }, vi(w.id, w.vi));
  return say(seq);
}

// Đọc tên sticker. Sticker riêng của nhà mình đọc tên bố mẹ đặt bằng giọng của máy (không có file thu sẵn).
export function saySticker(w) {
  if (!w.mine) return sayWord(w);
  return w.en ? say([en(null, w.en)]) : Promise.resolve();
}

export function askFor(w) {
  return say([en(`q-${w.id}`, questionFor(w))]);
}

export function sayPhrase(key) {
  return say([en(`p-${key}`, PHRASES[key])]);
}

export function praise(w) {
  const k = pickOne(PRAISE);
  const seq = [];
  if (w) seq.push(en(w.id, w.en), { pause: 250 });
  seq.push(en(`p-${k}`, PHRASES[k]));
  return say(seq);
}

// Chọn nhầm: đọc tên hình bé vừa chạm, rồi tên hình đúng.
export function sayMiss(tapped, target) {
  return say([en(tapped.id, tapped.en), { pause: 600 }, en(target.id, target.en)]);
}

export function sayHello() {
  const name = store.s.name.trim();
  // Tên bé chỉ đọc được bằng giọng của máy, vì file thu sẵn không biết tên bé.
  if (name) return say([en(null, `Hello, ${name}!`), { pause: 200 }, en('p-play', PHRASES.play)]);
  return sayPhrase('hello');
}

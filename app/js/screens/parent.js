// Khu phụ huynh (tiếng Việt, cho người lớn): tên bé, chơi offline, sticker riêng, giọng đọc, hẹn giờ, chủ đề, báo cáo, hướng dẫn, xóa tiến độ.

import { say, stop, voiceInfo } from '../audio.js';
import { data, PHRASES } from '../data.js';
import { home } from '../nav.js';
import { addMySticker, myStickers, removeMySticker } from '../mystickers.js';
import { checkOffline, offlineText, onOffline } from '../offline.js';
import { save, startNewSession, store, today } from '../store.js';
import { h, onTap, pic, toast, topicIcon } from '../ui.js';

const VERSION = '1.0';

function seg(options, value, onChange) {
  const wrap = h('div', { class: 'seg', role: 'radiogroup' });
  const render = (v) => {
    wrap.replaceChildren(...options.map(([val, label]) => {
      const b = h('button', { class: v === val ? 'on' : '', role: 'radio', 'aria-checked': String(v === val) }, label);
      onTap(b, () => { onChange(val); render(val); });
      return b;
    }));
  };
  render(value);
  return wrap;
}

function toggle(checked, onChange, label) {
  const input = h('input', { type: 'checkbox', 'aria-label': label });
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch' }, input, h('span'));
}

function minutes(ms) {
  return Math.round(ms / 60000);
}

export function parent() {
  const s = store.s;
  const p = store.p;
  const el = h('section', { class: 'screen pz' });

  const done = h('button', { class: 'pz-done' }, 'Xong');
  onTap(done, () => { stop(); home(); });

  // ---------- Tên bé ----------
  const nameInput = h('input', { class: 'field', type: 'text', 'aria-label': 'Tên bé', maxlength: '20', placeholder: 'Ví dụ: Bông', autocomplete: 'off', autocapitalize: 'words' });
  nameInput.value = s.name;
  nameInput.addEventListener('input', () => store.set('name', nameInput.value));
  const secName = h('div', { class: 'sec' },
    h('h2', {}, 'Tên bé'),
    nameInput,
    h('div', { class: 'help' }, 'App chào bé bằng tên này. Tên chỉ lưu trên máy này.'),
  );

  // ---------- Chơi khi không có mạng ----------
  const offLine = h('p', { role: 'status' });
  const recheck = h('button', { class: 'btn' }, 'Kiểm tra lại');
  onTap(recheck, () => checkOffline());
  const unwatch = onOffline((st) => {
    offLine.textContent = offlineText(st, true)
      || 'App chỉ lưu để chơi offline khi mở từ màn hình chính iPhone (trên máy tính đang sửa app thì tắt).';
    recheck.hidden = !['paused', 'ready'].includes(st.status);
  });
  const secOffline = h('div', { class: 'sec' },
    h('h2', {}, 'Chơi khi không có mạng'),
    offLine,
    recheck,
  );

  // ---------- Sticker riêng của nhà mình ----------
  const myGrid = h('div', { class: 'my-stickers' });
  const myName = h('input', { class: 'field', type: 'text', maxlength: '24', placeholder: 'Tên sticker (không bắt buộc), ví dụ: Gấu bông', 'aria-label': 'Tên sticker', autocomplete: 'off' });
  const myFile = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
  const myAdd = h('button', { class: 'btn primary' }, 'Thêm ảnh');
  onTap(myAdd, () => myFile.click());
  myFile.addEventListener('change', async () => {
    const files = [...myFile.files];
    myFile.value = '';
    if (!files.length) return;
    let added = 0;
    for (const f of files) {
      try { await addMySticker(f, myName.value); added += 1; } catch { /* ảnh hỏng: bỏ qua */ }
    }
    myName.value = '';
    drawMine();
    toast(el, added ? `Đã thêm ${added} sticker` : 'Không mở được ảnh này. Hãy chọn ảnh khác.');
  });

  function askRemove(x) {
    const keep = h('button', { class: 'btn' }, 'Giữ lại');
    const del = h('button', { class: 'btn danger' }, 'Xóa sticker');
    const modal = h('div', { class: 'modal-back' },
      h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true' },
        h('h3', {}, 'Xóa sticker này?'),
        h('p', {}, 'Ảnh bị xóa khỏi máy và khỏi sổ sticker của bé.'),
        h('div', { class: 'acts' }, keep, del)));
    onTap(keep, () => modal.remove());
    onTap(del, async () => {
      modal.remove();
      try { await removeMySticker(x.id); } catch { toast(el, 'Chưa xóa được, thử lại nhé.'); return; }
      store.p.stickers = store.p.stickers.filter((id) => id !== x.id);
      save(true);
      drawMine();
    });
    el.append(modal);
  }

  function drawMine() {
    const got = new Set(store.p.stickers);
    const items = myStickers();
    myGrid.hidden = !items.length;
    myGrid.replaceChildren(...items.map((x) => {
      const del = h('button', { class: 'my-del', 'aria-label': `Xóa sticker ${x.en}`.trim() }, '×');
      onTap(del, () => askRemove(x));
      return h('div', { class: 'my-item' },
        pic(x),
        h('div', { class: 'my-name' }, x.en || 'Không tên'),
        h('div', { class: 'help' }, got.has(x.id) ? 'Bé đã nhận' : 'Chưa nhận'),
        del);
    }));
  }
  drawMine();

  const secMine = h('div', { class: 'sec' },
    h('h2', {}, 'Sticker riêng của nhà mình'),
    h('p', {}, 'Chọn ảnh trong máy để làm sticker, ví dụ ảnh đồ chơi hay nhân vật bé thích. Bé được tặng các sticker này trước, theo thứ tự thêm vào, rồi mới đến sticker con vật.'),
    myGrid,
    myName,
    myFile,
    myAdd,
    h('div', { class: 'help' }, 'Ảnh chỉ lưu trên máy này, không gửi đi đâu và không có trong mã nguồn app. Xóa app khỏi màn hình chính thì ảnh cũng mất.'),
  );

  // ---------- Giọng đọc ----------
  const v = voiceInfo();
  const voiceLines = [];
  if (v.recordedEn) {
    voiceLines.push(`Đang dùng giọng thu sẵn: ${v.recordedEn} câu tiếng Anh, ${v.recordedVi} câu tiếng Việt.`);
  } else {
    voiceLines.push(v.ttsEn
      ? `Chưa có giọng thu sẵn, app đang dùng giọng có sẵn của máy (${v.ttsEn}). Giọng thu sẵn sẽ được thêm ở bản sau.`
      : 'Chưa có giọng thu sẵn, và máy này chưa có giọng tiếng Anh.');
  }
  const viWarn = h('div', { class: 'help' });
  const updateViWarn = () => {
    viWarn.textContent = (store.s.vi && !v.recordedVi && !v.ttsVi)
      ? 'Máy chưa có giọng tiếng Việt. Trên iPhone: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt để tải về.'
      : '';
  };
  updateViWarn();

  const test = h('button', { class: 'btn primary' }, 'Nghe thử');
  onTap(test, () => {
    const seq = [{ id: 'p-test', text: PHRASES.test, lang: 'en' }];
    if (store.s.vi) seq.push({ pause: 300 }, { id: 'p-test', text: 'Xin chào! Cùng học tiếng Anh nhé!', lang: 'vi' });
    say(seq);
  });

  const secVoice = h('div', { class: 'sec' },
    h('h2', {}, 'Giọng đọc'),
    h('div', { class: 'row-between' },
      h('div', {}, h('b', {}, 'Đọc thêm nghĩa tiếng Việt'), h('div', { class: 'help' }, 'Ví dụ: “cow” … “con bò”')),
      toggle(s.vi, (on) => { store.set('vi', on); updateViWarn(); }, 'Đọc thêm nghĩa tiếng Việt'),
    ),
    viWarn,
    h('div', { style: { margin: '12px 0 6px', fontWeight: '800' } }, 'Tốc độ đọc'),
    seg([['slow', 'Chậm'], ['mid', 'Vừa'], ['normal', 'Bình thường']], s.rate, (val) => store.set('rate', val)),
    h('p', {}, voiceLines.join(' ')),
    test,
  );

  // ---------- Hẹn giờ ----------
  const usedLine = h('p');
  const updateUsed = () => {
    const ses = store.session;
    const fresh = !ses.last || Date.now() - ses.last > 30 * 60 * 1000;
    usedLine.textContent = `Lượt này bé đã chơi ${fresh ? 0 : minutes(ses.used)} phút.`;
  };
  updateUsed();
  const newSession = h('button', { class: 'btn' }, 'Bắt đầu lượt mới');
  onTap(newSession, () => { startNewSession(); updateUsed(); toast(el, 'Đã bắt đầu lượt chơi mới'); });

  const secTimer = h('div', { class: 'sec' },
    h('h2', {}, 'Hẹn giờ mỗi lượt chơi'),
    seg([[0, 'Tắt'], [10, '10′'], [15, '15′'], [20, '20′'], [30, '30′']], s.limitMin, (val) => store.set('limitMin', val)),
    usedLine,
    newSession,
    h('div', { class: 'help' }, 'Hết giờ, app hiện màn “Bye bye” và khóa lại. Nếu bé nghỉ quá 30 phút, lần mở sau tự tính là lượt mới.'),
  );

  // ---------- Báo cáo ----------
  const all = data.allWords;
  const heard = all.filter((w) => p.heard[w.id]).length;
  const right = all.filter((w) => p.right[w.id]).length;
  const d = new Date();
  let week = 0;
  for (let i = 0; i < 7; i++) {
    week += store.daily[today(d)] || 0;
    d.setDate(d.getDate() - 1);
  }
  const todayMs = store.daily[today()] || 0;

  const mistakes = all
    .filter((w) => p.wrong[w.id])
    .sort((a, b) => (p.wrong[b.id] - (p.right[b.id] || 0)) - (p.wrong[a.id] - (p.right[a.id] || 0)))
    .slice(0, 5);

  const stat = (num, label) => h('div', { class: 'stat' }, h('b', {}, num), h('span', {}, label));
  const secReport = h('div', { class: 'sec' },
    h('h2', {}, 'Báo cáo'),
    h('div', { class: 'stats' },
      stat(`${minutes(todayMs)} phút`, 'Hôm nay'),
      stat(`${minutes(week)} phút`, '7 ngày qua'),
      stat(`${heard}/${all.length}`, 'Từ bé đã nghe'),
      stat(`${right}/${all.length}`, 'Từ bé đã tìm đúng'),
      stat(`${p.stickers.length}/${data.stickerPool.length}`, 'Sticker'),
      stat(`${p.findChoices} hình`, 'Mức Tìm hình hiện tại'),
    ),
    h('div', { style: { margin: '14px 0 6px', fontWeight: '800' } }, 'Từ bé hay nhầm'),
    mistakes.length
      ? mistakes.map((w) => h('div', { class: 'topic-row' }, pic(w),
        h('div', { class: 'names' }, h('b', {}, `${w.en} – ${w.vi}`), h('small', {}, `nhầm ${p.wrong[w.id]} lần, đúng ${p.right[w.id] || 0} lần`))))
      : h('p', {}, 'Chưa có. Cho bé chơi Tìm hình vài lượt là sẽ có số liệu.'),
    h('div', { style: { margin: '14px 0 6px', fontWeight: '800' } }, 'Số từ đã nghe theo chủ đề'),
    data.topics.map((t) => {
      const n = t.words.filter((w) => p.heard[w.id]).length;
      return h('div', { class: 'topic-row' }, topicIcon(t),
        h('div', { class: 'names' }, h('b', {}, t.vi),
          h('div', { class: 'meter' }, h('i', { style: { width: `${(n / t.words.length) * 100}%` } }))),
        h('small', {}, `${n}/${t.words.length}`));
    }),
  );

  // ---------- Chủ đề ----------
  const secTopics = h('div', { class: 'sec' },
    h('h2', {}, 'Chủ đề hiện trên màn hình chính'),
    data.topics.map((t) => {
      const sw = toggle(!s.hidden.includes(t.id), (on) => {
        const hidden = new Set(store.s.hidden);
        if (on) hidden.delete(t.id);
        else hidden.add(t.id);
        if (hidden.size >= data.topics.length) {
          sw.querySelector('input').checked = true;
          toast(el, 'Phải để lại ít nhất một chủ đề');
          return;
        }
        store.set('hidden', [...hidden]);
      }, `Hiện chủ đề ${t.vi}`);
      return h('div', { class: 'topic-row' }, topicIcon(t),
        h('div', { class: 'names' }, h('b', {}, t.vi), h('small', {}, t.en)), sw);
    }),
  );

  // ---------- Hướng dẫn ----------
  const guide = (title, items, ordered = true) => h('details', {},
    h('summary', {}, title),
    h(ordered ? 'ol' : 'ul', {}, items.map((x) => h('li', {}, x))));

  const secGuide = h('div', { class: 'sec' },
    h('h2', {}, 'Hướng dẫn cho bố mẹ'),
    guide('Cài app vào màn hình chính iPhone', [
      'Mở trang app bằng Safari.',
      'Bấm nút Chia sẻ (ô vuông có mũi tên chỉ lên).',
      'Chọn “Thêm vào MH chính”, rồi bấm Thêm.',
      'Mở app từ màn hình chính khi có mạng và giữ app mở khoảng 1 phút, đến khi màn hình đầu hiện “Đã sẵn sàng chơi khi không có mạng”. Sau đó chơi được cả khi không có mạng.',
    ]),
    guide('Khóa bé trong app (Truy cập được hướng dẫn)', [
      'Vào Cài đặt → Trợ năng → Truy cập được hướng dẫn. Bật lên và đặt mật mã.',
      'Mở app, bấm nhanh 3 lần nút sườn, chọn Bắt đầu. Bé sẽ không thoát ra ngoài được.',
      'Muốn thoát: bấm nhanh 3 lần nút sườn rồi nhập mật mã.',
    ]),
    guide('Cách bé nhận sticker', [
      'Tìm hình: mỗi câu bé chỉ được chạm một lần. Chạm nhầm thì app đọc tên hình bé chạm, chỉ hình đúng rồi sang câu sau. Đúng cả 5 câu mới được sticker.',
      'Lật thẻ: mỗi ván có một hàng sao (5 sao với 6 thẻ, 6 sao với 8 thẻ). Lật hai thẻ không giống nhau thì mất một sao. Xong ván mà còn sao thì được sticker.',
      'Không được sticker thì app mời bé chơi lại, không chê. Sticker đã nhận vẫn giữ nguyên.',
    ], false),
    guide('Không nghe thấy tiếng', [
      'Tăng âm lượng bằng nút bên sườn.',
      'Gạt nút im lặng bên sườn iPhone về phía không có vạch màu cam.',
      'Vuốt tắt hẳn app rồi mở lại.',
    ], false),
    guide('Chơi cùng con để con học tốt hơn', [
      'Ngồi cạnh con và nhắc lại từ con vừa nghe.',
      'Hỏi thêm: “Con bò kêu thế nào?”, “Quả táo màu gì?”.',
      'Chỉ đồ vật thật trong nhà và nói tên tiếng Anh.',
      'Mỗi ngày 1–2 lượt ngắn là đủ. Viện Nhi khoa Mỹ khuyên trẻ 2–5 tuổi xem màn hình tối đa khoảng 1 giờ mỗi ngày.',
    ], false),
  );

  // ---------- Xóa tiến độ ----------
  const resetBtn = h('button', { class: 'btn danger' }, 'Xóa tiến độ…');
  onTap(resetBtn, () => {
    const keep = h('button', { class: 'btn' }, 'Giữ lại');
    const del = h('button', { class: 'btn danger' }, 'Xóa tiến độ');
    const modal = h('div', { class: 'modal-back' },
      h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true' },
        h('h3', {}, 'Xóa tiến độ của bé?'),
        h('p', {}, 'Toàn bộ sticker, báo cáo và số từ đã học sẽ bị xóa. Không khôi phục được. Tên bé và cài đặt vẫn giữ nguyên.'),
        h('div', { class: 'acts' }, keep, del)));
    onTap(keep, () => modal.remove());
    onTap(del, () => {
      store.resetProgress();
      modal.remove();
      home();
    });
    el.append(modal);
  });

  const secReset = h('div', { class: 'sec' },
    h('h2', {}, 'Xóa tiến độ'),
    h('p', {}, 'Xóa sticker, báo cáo và số từ đã học của bé.'),
    resetBtn,
  );

  el.append(
    h('header', { class: 'bar' }, h('div', { class: 'spacer' }), h('div', { class: 'title' }, 'Khu phụ huynh'), done),
    h('div', { class: 'scroll' },
      secName, secOffline, secMine, secVoice, secTimer, secReport, secTopics, secGuide, secReset,
      h('p', { class: 'help', style: { textAlign: 'center', padding: '4px 10px 10px' } },
        `Bé học tiếng Anh ${VERSION} · Hình: Microsoft Fluent Emoji (giấy phép MIT) · Giọng đọc: ElevenLabs (elevenlabs.io) · Mọi dữ liệu chỉ lưu trên máy này.`),
    ),
  );

  return { el, cleanup: () => { stop(); unwatch(); } };
}

# Bé học tiếng Anh

App web cho bé 3–4 tuổi học 387 từ tiếng Anh trong 20 chủ đề, cộng chủ đề "Mix it up" trộn ngẫu nhiên 20 từ của mọi chủ đề: hình to, chạm vào là đọc. Cài vào màn hình chính của iPhone và chơi được khi không có mạng.

- **Xem thẻ**: chạm thẻ để nghe từ, đọc chậm lại, có thể bật thêm nghĩa tiếng Việt.
- **Tìm hình**: nghe "Where is the …?" rồi chạm đúng hình. Số hình tăng dần khi bé làm tốt.
- **Lật thẻ**: tìm hai thẻ giống nhau.
- **Sổ sticker**: quà sau mỗi lượt chơi.
- **Khu phụ huynh** (giữ nút bánh răng 3 giây): tên bé, tốc độ đọc, nghĩa tiếng Việt, hẹn giờ chơi, chọn chủ đề.

Mọi cài đặt và tiến độ chỉ lưu trên máy, không gửi đi đâu.

## Cài lên iPhone

Mở trang bằng Safari, bấm nút Chia sẻ, chọn **Thêm vào Màn hình chính**. Mở app từ màn hình chính khi có mạng và giữ app mở đến khi màn hình đầu hiện "Đã sẵn sàng chơi khi không có mạng" (app tải khoảng 20 MB hình và giọng đọc, tắt giữa chừng thì lần sau tải tiếp). Sau đó chơi được khi tắt mạng.

## Sửa app

App là HTML và JavaScript thuần, không cần bước build. Thư mục `app/` là toàn bộ trang web.

```
python -m http.server 5173 --directory app
```

Sau mỗi lần sửa file trong `app/`, chạy `node tools/build-sw.mjs` để cập nhật danh sách file chạy offline. Trên máy tính (localhost) bộ nhớ offline tắt sẵn; thêm `?sw=1` vào địa chỉ để thử, thử xong nhớ gỡ service worker trong công cụ trình duyệt kẻo nó tiếp tục trả bản cũ.

Chơi offline: `sw.js` lưu phần khung (HTML, JS, dữ liệu) khi cài; `js/offline.js` tải dần hình và mp3 theo `offline.json` vào bộ nhớ riêng, từng file một.

Giọng đọc: mỗi chủ đề là một file mp3 đọc liền các câu. `tools/voice/manifest.json` ghi mốc thời gian từng câu, `tools/build-sw.mjs` sinh ra `app/audio/index.json`. Cách làm lại một file giọng: xem đầu các file `tools/voice/fetch-audio.mjs` và `tools/voice/split-lines.mjs`. Thêm từ mới: ghi vào `app/data/words.json`, chạy `python tools/fetch_emoji.py <thư mục tạm> app` (chỉ tải hình còn thiếu), rồi `node tools/voice/make-prompts.mjs` để ra danh sách câu chưa có giọng (gom thành file riêng như `en/farm-2.mp3`). Khi chưa thu bằng ElevenLabs, chạy `python tools/voice/giong-tam.py` để đọc tạm bằng giọng Microsoft (cần gói `edge-tts`); lô tạm ghi `"temp": true` trong manifest và sẽ bị ghi đè khi thu bằng ElevenLabs. Câu chưa có file nào thì app đọc bằng giọng của máy.

## Nguồn

Hình: [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT). Giọng đọc: [ElevenLabs](https://elevenlabs.io), một số từ mới tạm dùng giọng đọc của Microsoft. Chi tiết trong `app/THIRD-PARTY-NOTICES.txt`.

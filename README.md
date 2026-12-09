# Bé học tiếng Anh

App web cho bé 3–4 tuổi học 240 từ tiếng Anh trong 20 chủ đề: hình to, chạm vào là đọc. Cài vào màn hình chính của iPhone và chơi được khi không có mạng.

- **Xem thẻ**: chạm thẻ để nghe từ, đọc chậm lại, có thể bật thêm nghĩa tiếng Việt.
- **Tìm hình**: nghe "Where is the …?" rồi chạm đúng hình. Số hình tăng dần khi bé làm tốt.
- **Lật thẻ**: tìm hai thẻ giống nhau.
- **Sổ sticker**: quà sau mỗi lượt chơi.
- **Khu phụ huynh** (giữ nút bánh răng 3 giây): tên bé, tốc độ đọc, nghĩa tiếng Việt, hẹn giờ chơi, chọn chủ đề.

Mọi cài đặt và tiến độ chỉ lưu trên máy, không gửi đi đâu.

## Cài lên iPhone

Mở trang bằng Safari, bấm nút Chia sẻ, chọn **Thêm vào Màn hình chính**. Mở app một lần khi có mạng để app tải đủ hình và giọng đọc (khoảng 16 MB), sau đó chơi được khi tắt mạng.

## Sửa app

App là HTML và JavaScript thuần, không cần bước build. Thư mục `app/` là toàn bộ trang web.

```
python -m http.server 5173 --directory app
```

Sau mỗi lần sửa file trong `app/`, chạy `node tools/build-sw.mjs` để cập nhật danh sách file chạy offline. Trên máy tính (localhost) bộ nhớ offline tắt sẵn; thêm `?sw=1` vào địa chỉ để thử.

Giọng đọc: mỗi chủ đề là một file mp3 đọc liền các câu. `tools/voice/manifest.json` ghi mốc thời gian từng câu, `tools/build-sw.mjs` sinh ra `app/audio/index.json`. Cách làm lại một file giọng: xem đầu các file `tools/voice/fetch-audio.mjs` và `tools/voice/split-lines.mjs`.

## Nguồn

Hình: [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT). Giọng đọc: [ElevenLabs](https://elevenlabs.io). Chi tiết trong `app/THIRD-PARTY-NOTICES.txt`.

"""Giọng tạm cho những câu chưa thu bằng ElevenLabs: giọng đọc Microsoft, qua gói edge-tts.

Đọc tools/voice/prompts.json (do make-prompts.mjs sinh). Mỗi câu đọc riêng một lần rồi nối thành một file mp3
cho cả lô, cùng tên file với lô ElevenLabs sau này. File ghi vào app/audio/, lô thêm vào manifest.json với
"temp": true. Khi thu bằng ElevenLabs, fetch-audio.mjs ghi đè lô cùng tên file, còn make-prompts.mjs coi lô
temp là chưa thu.
Gói edge-tts gửi chữ của từng câu tới dịch vụ đọc của trình duyệt Edge, không gửi gì khác.
Cài: python -m pip install --user edge-tts   (chạy không có -I, để Python thấy gói vừa cài)
Dùng: python tools/voice/giong-tam.py [--thu <thư mục>]
      --thu: chỉ làm 2 lô đầu và 1 lô tiếng Việt, ghi vào <thư mục>, không sửa manifest.json.
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
VOICE = {'en': 'en-US-AvaNeural', 'vi': 'vi-VN-HoaiMyNeural'}
RATE = '-10%'
TICK = 1e-7  # mốc thời gian của dịch vụ tính bằng 100 ns
TAIL = 0.35  # giữ bấy nhiêu giây sau từ cuối; phần im lặng còn lại bỏ đi cho file nhỏ

BITRATE = {1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
           2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]}
SAMPLERATE = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def mp3_frames(data, keep=None):
    """Bỏ thẻ ID3 ở đầu và khung cuối bị cụt; nếu có keep thì chỉ giữ các khung trong keep giây đầu.
    Cắt đuôi theo ranh giới khung là an toàn: dữ liệu của một khung mp3 chỉ nằm ở khung đó hoặc các khung trước.
    Trả về (các khung mp3, số giây, số mẫu mỗi giây)."""
    i = 0
    if data[:3] == b'ID3':
        i = 10 + ((data[6] & 0x7F) << 21 | (data[7] & 0x7F) << 14 | (data[8] & 0x7F) << 7 | (data[9] & 0x7F))
    start, end, secs, rate = i, i, 0.0, None
    while i + 4 <= len(data):
        h = int.from_bytes(data[i:i + 4], 'big')
        ver, layer = (h >> 19) & 3, (h >> 17) & 3
        if (h >> 21) & 0x7FF != 0x7FF or layer != 1 or ver == 1:
            raise ValueError(f'byte {i}: không phải khung mp3 Layer III')
        sr = SAMPLERATE[ver][(h >> 10) & 3]
        if rate and sr != rate:
            raise ValueError('đổi tần số lấy mẫu giữa chừng')
        rate = sr
        spf = 1152 if ver == 3 else 576
        flen = spf // 8 * BITRATE[1 if ver == 3 else 2][(h >> 12) & 15] * 1000 // sr + ((h >> 9) & 1)
        if i + flen > len(data) or (keep is not None and secs >= keep):
            break
        i += flen
        end = i
        secs += spf / sr
    return data[start:end], secs, rate


async def speak(text, lang, sem):
    """Đọc một câu. Trả về (khung mp3, số giây, (bắt đầu, kết thúc) của tiếng nói trong đoạn)."""
    for attempt in range(3):
        try:
            async with sem:
                # Mốc từng từ: khít với tiếng nói hơn mốc cả câu (mốc câu tính cả khoảng nghỉ sau dấu chấm).
                com = edge_tts.Communicate(text, VOICE[lang], rate=RATE, boundary='WordBoundary')
                audio, marks = bytearray(), []
                async for ch in com.stream():
                    if ch['type'] == 'audio':
                        audio += ch['data']
                    elif ch['type'].endswith('Boundary'):
                        marks.append((ch['offset'] * TICK, (ch['offset'] + ch['duration']) * TICK))
                await asyncio.sleep(0.4)
            if not audio or not marks:
                raise RuntimeError('không có tiếng hoặc không có mốc')
            s, e = min(m[0] for m in marks), max(m[1] for m in marks)
            data, secs, rate = mp3_frames(bytes(audio), keep=e + TAIL)
            return data, secs, rate, (s, e)
        except Exception as e:  # mạng chập chờn: thử lại
            if attempt == 2:
                raise RuntimeError(f'"{text}": {e}') from e
            await asyncio.sleep(2 + attempt * 3)


r3 = lambda x: round(x + 0.0, 3)


async def make_batch(b, out_dir, sem):
    parts = await asyncio.gather(*(speak(line, b['lang'], sem) for line in b['lines']))
    if len({p[2] for p in parts}) != 1:
        raise RuntimeError(f'{b["file"]}: các câu có tần số lấy mẫu khác nhau')
    blob, t, at = bytearray(), [], 0.0
    for data, secs, _, (s, e) in parts:
        blob += data
        t.append([r3(at + s), r3(at + min(e, secs))])
        at += secs
    path = out_dir / b['file']
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(bytes(blob))
    entry = {'file': b['file'], 'lang': b['lang'], 'kind': b['kind']}
    if b.get('topic'):
        entry['topic'] = b['topic']
    entry.update({'model': 'edge-tts', 'voice': VOICE[b['lang']], 'temp': True, 'dur': r3(at), 't': t,
                  'cut': 'boundary', 'ids': b['ids']})
    print(f'{b["file"]}: {len(t)} câu, {at:.1f} giây, {len(blob) // 1024} KB', flush=True)
    return entry


async def main():
    args = sys.argv[1:]
    trial = '--thu' in args
    prompts = json.loads((ROOT / 'tools/voice/prompts.json').read_text(encoding='utf-8'))
    sem = asyncio.Semaphore(2)
    if trial:
        out_dir = Path(args[args.index('--thu') + 1])
        prompts = prompts[:2] + [next(b for b in prompts if b['lang'] == 'vi')]
        entries = await asyncio.gather(*(make_batch(b, out_dir, sem) for b in prompts))
        (out_dir / 'giong-tam.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding='utf-8')
        return

    out_dir = ROOT / 'app/audio'
    mpath = ROOT / 'tools/voice/manifest.json'
    manifest = json.loads(mpath.read_text(encoding='utf-8'))
    have = {b['file']: b for b in manifest['batches']}
    clash = [b['file'] for b in prompts if b['file'] in have and not have[b['file']].get('temp')]
    if clash:
        raise SystemExit(f'Đã có giọng ElevenLabs, không ghi đè: {clash}')
    # Lô tạm đã làm xong ở lần chạy trước (cùng câu, file còn đó) thì bỏ qua, trừ khi có --lai.
    done = lambda b: (have.get(b['file'], {}).get('ids') == b['ids'] and (out_dir / b['file']).exists())
    todo = [b for b in prompts if '--lai' in args or not done(b)]
    print(f'{len(prompts) - len(todo)} lô đã có giọng tạm, làm {len(todo)} lô.', flush=True)
    tag = ' temp: true = giọng tạm (Microsoft, tools/voice/giong-tam.py), thu bằng ElevenLabs thì thay.'
    if tag not in manifest['note']:
        manifest['note'] += tag
    lock = asyncio.Lock()

    async def one(b):
        entry = await make_batch(b, out_dir, sem)
        async with lock:  # lưu ngay sau mỗi lô, để lỗi mạng giữa chừng không mất phần đã làm
            manifest['batches'] = [x for x in manifest['batches'] if x['file'] != entry['file']] + [entry]
            mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    results = await asyncio.gather(*(one(b) for b in todo), return_exceptions=True)
    failed = [(b['file'], r) for b, r in zip(todo, results) if isinstance(r, BaseException)]
    for f, e in failed:
        print(f'LỖI {f}: {e}')
    print(f'Xong {len(todo) - len(failed)}/{len(todo)} lô.' + (' Chạy lại lệnh này để làm tiếp lô lỗi.' if failed else ''))
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(main())

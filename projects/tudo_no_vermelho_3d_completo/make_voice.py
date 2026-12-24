# Complete PT-BR story (~26s): Hook + Middle + Payoff (with intentional DEAD SILENCE drop
# right before "SETE VERMELHO!") narrated by our Boy using pt-BR-AntonioNeural.
import asyncio
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
import edge_tts

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
SR = 48000
VOICE = "pt-BR-AntonioNeural"

LINES = [
    ("s01", 0.22, "Mano, esse urso maluco vendeu TUDO o que tinha... até as próprias roupas!", "+12%", "+3Hz"),
    ("s02", 0.24, "Casa, carro, relógio... e alugou um smoking só pra ir pra Las Vegas.", "+12%", "+2Hz"),
    ("s03", 0.24, "Tudo pra apostar numa única jogada de roleta!", "+14%", "+3Hz"),
    ("s04", 0.26, "Ele empurrou cento e trinta e cinco mil dólares... tudo no vermelho!", "+12%", "+2Hz"),
    ("s05", 0.22, "O cassino inteiro parou. Ninguém acreditava no que tava vendo.", "+12%", "+2Hz"),
    ("s06", 0.90, "A bolinha girou... girou... e todo mundo prendeu a respiração...", "+6%", "+1Hz"),
    ("s07", 0.24, "SETE VERMELHO! O doido dobrou tudo e saiu com duzentos e setenta mil!", "+15%", "+5Hz"),
    ("s08", 0.35, "Coragem ou loucura? Me diz aí, você teria essa coragem?", "+12%", "+3Hz"),
]


async def synth_all():
    for lid, _, text, rate, pitch in LINES:
        mp3 = WORK / f"{lid}.mp3"
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text=text, voice=VOICE, rate=rate, pitch=pitch).save(str(mp3))
                print(f"Synthesized {lid}: {text}")
                break
            except Exception as e:
                print(f"Retry {attempt+1} {lid}: {type(e).__name__}")
                await asyncio.sleep(1.2)


def main():
    asyncio.run(synth_all())
    clips = []
    manifest = []
    cursor = 0.10

    for lid, gap, text, _, _ in LINES:
        mp3 = WORK / f"{lid}.mp3"
        wav = WORK / f"{lid}.wav"
        subprocess.run([
            FFMPEG, "-y", "-i", str(mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse",
            "-ar", str(SR), "-ac", "1", str(wav)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sr, data = wavfile.read(str(wav))
        s = data.astype(np.float32) / 32768.0 if data.dtype == np.int16 else data.astype(np.float32)
        if s.ndim > 1:
            s = s.mean(axis=1)
        s *= 0.88 / (float(np.max(np.abs(s))) + 1e-9)
        fn = min(int(0.012 * SR), len(s) // 6)
        if fn > 0:
            s[:fn] *= np.linspace(0, 1, fn, dtype=np.float32)
            s[-fn:] *= np.linspace(1, 0, fn, dtype=np.float32)
        dur = len(s) / SR
        clips.append((cursor, s))
        manifest.append({"id": lid, "text": text, "start": round(cursor, 3), "end": round(cursor + dur, 3)})
        cursor += dur + gap

    total_sec = round(cursor + 0.2, 2)
    master = np.zeros(int(round(total_sec * SR)), dtype=np.float32)
    for t0, s in clips:
        i0 = int(round(t0 * SR))
        i1 = min(len(master), i0 + len(s))
        master[i0:i1] += s[: i1 - i0]

    wavfile.write(str(WORK / "voice_full.wav"), SR, (np.clip(master, -0.95, 0.95) * 32767).astype(np.int16))
    silence_start = manifest[5]["end"]
    silence_end = manifest[6]["start"]
    (WORK / "segments.json").write_text(json.dumps({
        "duration": total_sec,
        "silence_gap": [silence_start, silence_end],
        "segments": manifest,
    }, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Assembled voice_full.wav ({total_sec:.2f}s) | SILENCE DROP: {silence_start:.2f}s -> {silence_end:.2f}s")
    for m in manifest:
        print(f"  {m['id']}: {m['start']:5.2f}s - {m['end']:5.2f}s | {m['text']}")


if __name__ == "__main__":
    main()

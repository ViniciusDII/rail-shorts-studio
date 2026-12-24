# Mixes voice_13s.wav + music.wav (ducked) + sfx.wav, preserves dramatic silence
# at 10.35s-11.15s (only ball click at 10.68s), and loudnorm-masters to -14 LUFS.
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
SR = 48000


def load_wav(path: Path) -> np.ndarray:
    sr, data = wavfile.read(str(path))
    assert sr == SR, f"Expected {SR}Hz, got {sr} in {path}"
    if data.dtype == np.int16:
        arr = data.astype(np.float32) / 32768.0
    else:
        arr = data.astype(np.float32)
    if arr.ndim > 1:
        arr = arr.mean(axis=1)
    return arr


def main():
    voice = load_wav(WORK / "voice_13s.wav")
    music = load_wav(WORK / "music.wav")
    sfx = load_wav(WORK / "sfx.wav")

    n = min(len(voice), len(music), len(sfx))
    voice, music, sfx = voice[:n], music[:n], sfx[:n]

    # Gentle envelope follower for music ducking under narration
    win = int(0.08 * SR)
    abs_v = np.convolve(np.abs(voice), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = np.clip(1.0 - 0.62 * (abs_v / 0.14), 0.34, 1.0)

    mono = voice * 0.96 + music * 0.44 * duck + sfx * 0.72
    mono = np.clip(mono, -0.95, 0.95)
    stereo = np.stack([mono, mono], axis=1)

    pre = WORK / "mixed_pre.wav"
    out = WORK / "mixed.wav"
    wavfile.write(str(pre), SR, (stereo * 32767.0).astype(np.int16))

    subprocess.run([
        FFMPEG, "-y", "-i", str(pre),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=7",
        "-ar", str(SR), "-ac", "2", str(out)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Mixed & normalized -> {out} ({n/SR:.3f}s)")


if __name__ == "__main__":
    main()

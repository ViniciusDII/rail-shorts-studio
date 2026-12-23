# Mix voice + music (-6 dB gated RMS below voice) + sfx (peaks capped at 0.7x voice peak),
# then loudness normalize via FFmpeg to -14 LUFS / -1 dBFS true peak.
import subprocess
import wave
from pathlib import Path
import numpy as np

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"

def read_wav(p: Path):
    with wave.open(str(p), "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        raw = w.readframes(n)
    return np.frombuffer(raw, "<i2").astype(np.float64) / 32768.0, sr

def write_wav(p: Path, x: np.ndarray, sr: int):
    x = np.clip(x, -0.99, 0.99)
    q = (x * 32767.0).astype("<i2")
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(q.tobytes())

def rms_active(x: np.ndarray):
    mask = np.abs(x) > 0.015
    if not mask.any():
        return float(np.sqrt(np.mean(x * x)) + 1e-9)
    return float(np.sqrt(np.mean(x[mask] ** 2)) + 1e-9)

def main():
    voice, sr = read_wav(WORK / "voice_15s.wav")
    music, _ = read_wav(WORK / "music.wav")
    sfx, _ = read_wav(WORK / "sfx.wav")
    n = len(voice)
    music = music[:n] if len(music) >= n else np.pad(music, (0, n - len(music)))
    sfx = sfx[:n] if len(sfx) >= n else np.pad(sfx, (0, n - len(sfx)))

    v_rms = rms_active(voice)
    v_peak = float(np.max(np.abs(voice)) + 1e-9)

    # Lock music to ~-7.5 dB below voice (never overpowers narration)
    m_rms = rms_active(music)
    target_m = v_rms * (10 ** (-7.5 / 20.0))
    music *= target_m / m_rms

    # Cap SFX peaks at 0.7x voice peak and RMS around -6 dB below voice
    s_peak = float(np.max(np.abs(sfx)) + 1e-9)
    s_scale = min((0.7 * v_peak) / s_peak, (v_rms * 0.55) / rms_active(sfx))
    sfx *= s_scale

    raw_mix = voice + music + sfx
    # Soft safety ceiling before ffmpeg loudnorm
    peak = float(np.max(np.abs(raw_mix)) + 1e-9)
    if peak > 0.96:
        raw_mix *= 0.96 / peak

    pre = WORK / "mixed_pre.wav"
    out = WORK / "mixed.wav"
    write_wav(pre, raw_mix, sr)

    subprocess.run([
        FFMPEG, "-y", "-i", str(pre),
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=7:linear=true",
        "-ar", "48000", "-ac", "2",
        str(out)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    print(f"Mixed audio saved -> {out} (v_rms={v_rms:.3f}, m_gain={target_m/m_rms:.3f}, s_gain={s_scale:.3f})")

if __name__ == "__main__":
    main()

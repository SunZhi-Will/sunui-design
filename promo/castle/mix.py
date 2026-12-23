"""旁白、配樂、音效混進成片：python -I mix.py <無聲影片> <輸出>。音效全部用程式合成，沒有外部素材。
時間點對應 apps/web/scripts/reel/promo-castle.plan.mjs：改了分鏡長度就要改這裡。"""
import os, subprocess, sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = sys.argv[1:3]
SR, B = 48000, 60 / 125.64
S = [0, 7 * B, 20 * B, 25 * B, 33 * B, 37 * B]  # 每個鏡頭的開頭
N = int(S[-1] * SR)
rng = np.random.default_rng(3)
PICK = dict(p.split(":") for p in os.environ.get("PICK", "1:b,2:a,3:b,4:a,5:a,6:b").split(","))

def env(n, tau): return np.exp(-np.arange(n) / SR / tau)
def noise(d, tau, smooth):
    x = rng.standard_normal(int(d * SR))
    return np.convolve(x, np.ones(smooth) / smooth, "same") * np.sqrt(smooth) * env(len(x), tau) * 0.3
def tone(d, f0, f1, tau, square=False):
    n = int(d * SR); f = np.linspace(f0, f1, n); p = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (np.sign(p) * 0.4 if square else p) * env(n, tau)
def put(bus, t, x, g=1.0):
    i = int(t * SR); e = min(len(bus), i + len(x)); bus[i:e] += x[: e - i] * g

fx = np.zeros(N)
def throw(t): put(fx, t, noise(0.5, 0.3, 12) * np.linspace(0, 1, int(0.5 * SR)), 0.25)
def bricks(t, n, d, f): [put(fx, t + d * i / n, tone(0.05, f * (1 + 0.04 * i), f, 0.015, True) + noise(0.05, 0.012, 3), 0.22) for i in range(n)]
throw(0.89)
put(fx, 1.58, tone(0.45, 150, 45, 0.13), 0.9); put(fx, 1.58, noise(0.6, 0.16, 10), 0.8)
for i in range(9): put(fx, 1.66 + 0.065 * i, tone(0.06, 260 - 14 * i, 150, 0.02, True), 0.16)
bricks(2.64, 8, 0.5, 220)
for k in [1.6, 1.72, 1.84, 1.96, 2.08, 2.3, 2.42, 4.3, 6.1]: put(fx, S[1] + k - 1.44, noise(0.03, 0.006, 2), 0.35)
for at, f in [(2.48, 260), (4.36, 300), (6.16, 340)]: bricks(S[1] + at - 1.5, 9, 0.5, f)
for i, f in enumerate([523, 659, 784]): put(fx, S[1] + 5.16 + 0.09 * i, tone(0.22, f, f, 0.08, True), 0.2)
throw(S[2] + 0.66)
put(fx, S[2] + 1.21, tone(0.25, 420, 190, 0.05), 0.8); put(fx, S[2] + 1.21, noise(0.12, 0.02, 3), 0.7)
put(fx, S[3] + 0.56, tone(0.06, 700, 900, 0.03, True), 0.25); put(fx, S[3] + 1.56, tone(0.08, 330, 220, 0.03, True), 0.35)
for i, f in enumerate([523, 659, 784, 1047]): put(fx, S[3] + float(os.environ.get("DONE", 2.93)) + 0.08 * i, tone(0.3, f, f, 0.1, True), 0.22)

voice = np.zeros(N)
def say(k, t):
    x, sr = sf.read(f"{HERE}/voice/{k}{PICK[k]}.wav", dtype="float64"); assert sr == SR
    r = np.array([np.sqrt(np.mean(x[i:i + 480] ** 2)) for i in range(0, len(x) - 480, 480)])
    on = np.where(r > 0.02)[0]
    # 有的句子前面有一小聲氣音再停頓：從停頓後開始
    gaps = [j for j in range(1, len(on)) if on[j] - on[j - 1] > 25 and on[j] < 100]
    x = x[max(0, (on[gaps[-1]] if gaps else on[0]) * 480 - 1500): on[-1] * 480 + 4000].copy()
    x[-2400:] *= np.linspace(1, 0, 2400)
    end = t + len(x) / SR; print(f"{k}: {t:.2f} -> {end:.2f}")
    assert end <= S[-1], "旁白超出片長"
    put(voice, t, x, 1.0); return end
e = say("1", 0.08)
e = say("2", max(S[1] - 0.1, e + 0.1)); e = say("3", max(S[1] + 2.75, e + 0.12))
e = say("4", max(S[2] + 0.1, e + 0.1)); e = say("5", max(S[3] + 0.1, e + 0.12)); say("6", max(S[4] + 0.1, e + 0.15))

music = f"{HERE}/../recent/music/buoyant-groove.mp3"
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(0.221 + 32 * 4 * B), "-t", str(S[-1]), "-i", music, "-ac", "1", "-ar", str(SR), "-f", "f64le", "-"], capture_output=True, check=True).stdout
m = np.frombuffer(raw)[:N]; m = np.pad(m, (0, N - len(m))); m = m / np.sqrt(np.mean(m ** 2))
# 有旁白時配樂降到約三成
g = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(14400) / 14400, "same")
mix = voice + fx * 0.32 + m * 0.055 * (1 - 0.62 * np.clip(g * 2, 0, 1))
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
tmp = OUT + ".wav"; sf.write(tmp, mix / max(1, np.abs(mix).max() / 0.95), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-i", tmp, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT], check=True)
os.remove(tmp)

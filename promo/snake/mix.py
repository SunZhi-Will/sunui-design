"""旁白、配樂、音效混進成片：python -I mix.py <無聲影片> <輸出>。音效全部用程式合成，沒有外部素材。
時間點對應 apps/web/scripts/reel/promo-snake.plan.mjs：改了分鏡長度就要改這裡。"""
import os, subprocess, sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = sys.argv[1:3]
SR, B = 48000, 60 / 125.64
S = [n * B for n in (0, 6, 11, 16, 22, 30, 34)]  # 每個鏡頭的開頭
N = int(S[-1] * SR)
rng = np.random.default_rng(3)
PICK = dict(p.split(":") for p in os.environ.get("PICK", "1:a,2:a,3:b,4:a,5:b,6:a").split(","))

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
def munch(t0, t1, step):
    for i, t in enumerate(np.arange(t0, t1, step)): put(fx, t, tone(0.06, 330 if i % 2 else 260, 140, 0.02, True) + noise(0.06, 0.012, 3), 0.3)
def slide(t0, t1): d = t1 - t0; put(fx, t0, rng.standard_normal(int(d * SR)) * (0.5 + 0.5 * np.sin(np.arange(int(d * SR)) / SR * 2 * np.pi * 5)) * 0.05, 0.6)
def lay(t0, t1): [put(fx, t, tone(0.09, 300 + 45 * i, 330 + 45 * i, 0.03, True), 0.26) for i, t in enumerate(np.linspace(t0, t1, 9))]
def click(t): put(fx, t, tone(0.08, 330, 220, 0.03, True), 0.4)
def ding(t): [put(fx, t + 0.08 * i, tone(0.3, f, f, 0.1, True), 0.22) for i, f in enumerate([659, 784, 1047])]
munch(0, 2.6, 0.22)
click(S[1] + 0.96); munch(S[1] + 1.1, S[1] + 2.0, 0.09); slide(S[1] + 1.9, S[3] + 0.4)
lay(S[3] + 0.47, S[3] + 2.0); ding(S[3] + 2.2)
click(S[4] + 0.51); munch(S[4] + 0.6, S[4] + 1.35, 0.08); slide(S[4] + 1.35, S[4] + 2.2); lay(S[4] + 2.25, S[4] + 3.05); ding(S[4] + 3.2)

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
e = 0.0
for i, k in enumerate("123456"): e = say(k, max(S[i] + 0.08, e + 0.08))

music = f"{HERE}/../recent/music/buoyant-groove.mp3"
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(0.221 + 16 * 4 * B), "-t", str(S[-1]), "-i", music, "-ac", "1", "-ar", str(SR), "-f", "f64le", "-"], capture_output=True, check=True).stdout
m = np.frombuffer(raw)[:N]; m = np.pad(m, (0, N - len(m))); m = m / np.sqrt(np.mean(m ** 2))
# 有旁白時配樂降到約三成
g = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(14400) / 14400, "same")
mix = voice + fx * 0.32 + m * 0.055 * (1 - 0.62 * np.clip(g * 2, 0, 1))
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
tmp = OUT + ".wav"; sf.write(tmp, mix / max(1, np.abs(mix).max() / 0.95), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-i", tmp, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT], check=True)
os.remove(tmp)

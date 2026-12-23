"""旁白、配樂、音效混進成片：python -I mix.py <無聲影片> <輸出>。音效全部用程式合成，沒有外部素材。
MUTE_VOICE=1 時不放旁白，只留配樂和音效。
時間點對應 apps/web/scripts/reel/promo-pixel-weather.plan.mjs：改了分鏡長度就要改這裡。"""
import os, subprocess, sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = sys.argv[1:3]
SR, B = 48000, 60 / 125.64
S = [n * B for n in (0, 14, 20, 24, 30, 34, 40, 44, 55, 60)]  # 每個鏡頭的開頭
N = int(S[-1] * SR)
rng = np.random.default_rng(3)
PICK = dict(p.split(":") for p in os.environ.get("PICK", "1:a,2:a,3:a,4:a,5:a,6:a,7:b").split(","))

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
def smooth(n, k): return np.convolve(rng.standard_normal(n), np.ones(k) / k, "same") * np.sqrt(k)
def swell(t0, t1, k, g):
    n = int((t1 - t0) * SR); put(fx, t0, smooth(n, k) * np.sin(np.linspace(0, np.pi, n)) ** 0.6 * 0.3, g)
# 拖動時每過一個整點響一聲，越晚音越低；路徑要跟 film.jsx 的 SHOTS 一致
PATHS = {0: [(0, 7), (0.5, 7), (3.2, 13), (5.4, 18.3), (6.8, 22)], 1: [(0, 22), (0.35, 22), (1.1, 16.4), (1.3, 16.4), (2.7, 19.4), (4.8, 20.6)],
         3: [(0, 20), (0.35, 20), (1, 15), (1.2, 15), (2.4, 19), (4.6, 20.4)], 5: [(0, 20), (0.35, 20), (1, 15.6), (1.2, 15.6), (2.6, 21), (4.6, 22.4)],
         7: [(0, 7), (0.6, 7), (4.2, 22), (6, 22)]}
def hour(p, t):
    i = max(j for j in range(len(p) - 1) if p[j][0] <= t); (a, x), (b, y) = p[i], p[i + 1]; k = min(1, (t - a) / (b - a)); return x + (y - x) * k * k * (3 - 2 * k)
for s, p in PATHS.items():
    last = round(p[0][1])
    for t in np.arange(0, p[-1][0], 0.01):
        h = round(hour(p, t))
        if h != last: last = h; put(fx, S[s] + t, tone(0.05, 900 - 22 * h, 860 - 22 * h, 0.014, True), 0.2)
swell(0, S[1], 40, 0.10)                                        # 海浪
[put(fx, S[1] + 1.75 + 0.16 * i, tone(0.35, f, f, 0.1), 0.2) for i, f in enumerate([784, 880, 1047, 1175, 1319, 1568])]  # 燈籠
swell(S[3] + 1.5, S[5] + 0.2, 3, 0.16); swell(S[4], S[5], 220, 0.5)  # 大雨、電車
put(fx, S[4] + 0.1, smooth(int(1.6 * SR), 300) * env(int(1.6 * SR), 0.5) * 0.3, 1.3)                                # 雷
[put(fx, S[5] + 2.2 + 0.24 * i, tone(1.2, f, f * 1.004, 0.5), 0.1) for i, f in enumerate([1047, 1319, 1568, 1976])]     # 極光
[put(fx, S[7] + 4.0 + 0.09 * i, tone(0.5, f, f, 0.16), 0.2) for i, f in enumerate([523, 659, 784, 1047])]                # 四個地點一起天黑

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
for k, i in [] if os.environ.get("MUTE_VOICE") else zip("1234567", (0, 0, 1, 3, 5, 7, 8)): e = say(k, max(S[i] + 0.08, e + 0.25))

music = f"{HERE}/../recent/music/buoyant-groove.mp3"
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(0.221 + 24 * 4 * B), "-t", str(S[-1]), "-i", music, "-ac", "1", "-ar", str(SR), "-f", "f64le", "-"], capture_output=True, check=True).stdout
m = np.frombuffer(raw)[:N]; m = np.pad(m, (0, N - len(m))); m = m / np.sqrt(np.mean(m ** 2))
# 有旁白時配樂降到約三成
g = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(14400) / 14400, "same")
mix = voice + fx * 0.32 + m * 0.055 * (1 - 0.62 * np.clip(g * 2, 0, 1))
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
tmp = OUT + ".wav"; sf.write(tmp, mix / max(1, np.abs(mix).max() / 0.95), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-i", tmp, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT], check=True)
os.remove(tmp)

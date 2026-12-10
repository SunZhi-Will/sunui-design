"""Cuts the shots that director.mjs recorded into the finished promo: each clip frame is resized to the output size,
shake and impact frames (one inverted frame pair, anime style) are applied from the plan's fx, the type layer goes on
top, and frames are piped to ffmpeg. Optional music is mixed in with --music (its first downbeat at --offset seconds).

Usage: python3 -I apps/web/scripts/reel/director-compose.py <plan.mjs> <aspect> <out.mp4> [--music file --offset s | --silent]
(default music: the plan's music entry)
Run director.mjs for the shots and with --type first. Needs Pillow and ffmpeg."""
import json, math, os, subprocess, sys

from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
plan_path, aspect, out_path = sys.argv[1:4]
arg = lambda n, d=None: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
music, offset = arg("--music"), arg("--offset")

env = dict(os.environ)
plan = json.loads(subprocess.run(["node", "-e", f'import({json.dumps("file://" + os.path.abspath(plan_path))}).then(m=>console.log(JSON.stringify(m.default)))'], capture_output=True, text=True, env=env, check=True).stdout)
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))
# The plan's music: its file, and the song time of the downbeat the first hit lands on
if not music and plan.get("music") and "--silent" not in sys.argv:
    music = os.path.join(REPO, plan["music"]["file"])
    offset = plan["music"]["start"] - plan["music"]["firstHit"]
offset = float(offset or 0)
D = os.path.join(ROOT, "check-out", "director", plan["name"], aspect)
tl = json.load(open(os.path.join(D, "timeline.json")))
W, H = plan["sizes"][aspect]
FPS = plan["fps"]
BG = tuple(int(plan["bg"][i:i + 2], 16) for i in (1, 3, 5))

rnd = lambda v: math.floor(v + 0.5)  # JavaScript's Math.round, so frame counts match director.mjs
frames = []  # (shot, path or None, local seconds)
at = 0.0
for s in plan["shots"]:
    end = at + s["dur"] + s.get("hold", 0)
    total_f = rnd(end * FPS) - rnd(at * FPS)
    hold = rnd(s.get("hold", 0) * FPS)
    n = total_f - hold
    at = end
    for f in range(n + hold):
        p = None if s.get("type") == "card" else os.path.join(D, s["id"], f"{min(f, n - 1):04d}.jpg")
        frames.append((s, p, f / FPS))

total = len(frames)
cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
if music:
    cmd += ["-ss", f"{offset:.3f}", "-i", music, "-filter_complex", f"[1:a]atrim=0:{total / FPS:.3f},loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={total / FPS - 0.6:.3f}:d=0.6[a]", "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "192k", "-shortest"]
cmd += ["-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.abspath(out_path)]
os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

for i, (s, p, local) in enumerate(frames):
    if p:
        im = Image.open(p).convert("RGB")
        if im.size != (W, H):
            im = im.resize((W, H), Image.LANCZOS)
    else:
        im = Image.new("RGB", (W, H), BG)
    if s.get("dim"):
        im = Image.blend(im, Image.new("RGB", (W, H), BG), s["dim"])
    dx = dy = 0.0
    invert = False
    for fx in s.get("fx", []):
        k = local - fx["at"]
        if fx["kind"] == "shake" and 0 <= k < fx["dur"]:
            e = math.exp(-5 * k / fx["dur"])
            dx += fx["amp"] * e * math.cos(i * 2.39) * (W / 1920)
            dy += fx["amp"] * e * math.sin(i * 3.17) * (W / 1920)
        if fx["kind"] == "invert" and 0 <= k < fx["frames"] / FPS:
            invert = True
    if invert:
        im = ImageOps.invert(im)
    if dx or dy:
        # Scale up a touch so the shake never shows an edge
        z = 1 + 2.2 * max(abs(dx), abs(dy)) / min(W, H)
        big = im.resize((round(W * z), round(H * z)), Image.BILINEAR)
        ox, oy = (big.width - W) / 2 + dx, (big.height - H) / 2 + dy
        im = big.crop((round(ox), round(oy), round(ox) + W, round(oy) + H))
    tp = os.path.join(D, "_type", f"{i:04d}.png")
    if os.path.exists(tp):
        ty = Image.open(tp).convert("RGBA")
        im = im.convert("RGBA")
        im.alpha_composite(ty)
        im = im.convert("RGB")
    enc.stdin.write(im.tobytes())

enc.stdin.close()
enc.wait()
print(out_path, f"{total} frames, {total / FPS:.2f} s")

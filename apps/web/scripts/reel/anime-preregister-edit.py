"""Cuts the frames from anime-preregister-record.mjs into the promo: 1080x1080 and 1920x1080, a title, the take at full
speed with a caption per beat, the press again at quarter speed, and an end card. Text overlays are HTML rendered to
transparent PNGs by the same headless Chrome, so they use the system's CJK fonts instead of ffmpeg drawtext.

Usage: python3 -I apps/web/scripts/reel/anime-preregister-edit.py <locale> <out dir>
       (locale: zh-TW or en; record both the normal and the SLOW=1 pass for it first)"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LOCALE = sys.argv[1]
OUT_DIR = os.path.abspath(sys.argv[2])
D = os.path.abspath(os.path.join(HERE, "..", "..", "check-out", "reel-anime-preregister", LOCALE))
T = os.path.join(D, "cut")
os.makedirs(T, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)

CHROME = json.loads(subprocess.run(["node", "-e", 'import("./find-chrome.mjs").then(m=>console.log(JSON.stringify(m.findChrome())))'], cwd=os.path.join(HERE, ".."), capture_output=True, text=True).stdout)["chrome"]
BG = "0a0a0a"  # the page background under the stage (the recorder hides the dot grid), so the footage edge disappears into the canvas
SPOT = "#7DA3FF"
# The screencast clock starts a beat after the script clock the marks use
LAG = 0.2

COPY = {
    "zh-TW": {
        "kicker": "SunUI Pro · 動漫系列",
        "title": "再一人，<br>就破 <em>30 萬</em>。",
        "check": "連勾選都有打擊感",
        "press": "按下去，全服解鎖",
        "slow_tag": "0.25× 慢動作",
        "slow": "按鈕、進度條、獎勵，<br>三拍連成一擊",
        "name": "Anime Pre-register",
        "line": "遊戲事前登錄頁的 React 元件<br>換你的文案，跟你的主題色",
        "url": "sunui.synvize.com",
    },
    "en": {
        "kicker": "SunUI Pro · Anime series",
        "title": "One more sign-up<br>breaks <em>300K</em>.",
        "check": "Even the tick lands a hit",
        "press": "Press it: everyone unlocks",
        "slow_tag": "0.25× slow motion",
        "slow": "Button, bar, reward:<br>three beats, one hit",
        "name": "Anime Pre-register",
        "line": "A React block for game pre-registration pages<br>Your copy, your theme colour",
        "url": "sunui.synvize.com",
    },
}[LOCALE]

# Footage: the block's area in device pixels (2x), with room for the hit effects that spill past its edges
CROP = (190, 220, 1160, 1160)
LAYOUT = {
    "1x1": {"W": 1080, "H": 1080, "size": 900, "x": 90, "y": 150},
    "16x9": {"W": 1920, "H": 1080, "size": 1000, "x": 840, "y": 40},
}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(" ".join(cmd)[:600])
        print(r.stderr[-2500:])
        sys.exit(1)


def cfr(frames_json, folder, name):
    fr = json.load(open(os.path.join(D, frames_json)))
    lst = os.path.join(T, name + ".txt")
    with open(lst, "w") as f:
        for i, t in enumerate(fr):
            dur = (fr[i + 1] - t) if i + 1 < len(fr) else 0.04
            f.write(f"file '{D}/{folder}/{i:05d}.jpg'\nduration {max(dur, 0.001):.4f}\n")
        f.write(f"file '{D}/{folder}/{len(fr) - 1:05d}.jpg'\n")
    out = os.path.join(T, name + ".mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "10", "-preset", "fast", out])
    return out, fr[-1]


CSS = f"""
*{{margin:0;box-sizing:border-box}}
html,body{{background:transparent;width:100%;height:100%;overflow:hidden}}
body{{font-family:"PingFang TC","Hiragino Sans","Helvetica Neue",sans-serif;color:#f4f4f4;-webkit-font-smoothing:antialiased}}
.kicker{{font:600 26px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.14em;color:#a3a3a3;text-transform:uppercase}}
h1{{font-weight:800;font-style:italic;letter-spacing:-.02em;line-height:1.08}}
em{{font-style:italic;color:{SPOT}}}
.pill{{display:inline-block;background:#{BG};border:3px solid #f4f4f4;border-radius:16px;padding:14px 26px 16px;
  font-weight:800;font-style:italic;box-shadow:5px 6px 0 color-mix(in oklch,{SPOT} 55%,#{BG})}}
.tag{{display:inline-block;background:{SPOT};color:#0d0d0d;border:3px solid #f4f4f4;border-radius:12px;padding:8px 16px;
  font:800 24px/1 ui-monospace,"SF Mono",Menlo,monospace;box-shadow:4px 5px 0 #f4f4f4}}
.muted{{color:#a3a3a3}}
"""


def png(name, layout, body):
    L = LAYOUT[layout]
    html = os.path.join(T, f"{name}-{layout}.html")
    out = os.path.join(T, f"{name}-{layout}.png")
    open(html, "w").write(f"<!doctype html><meta charset=utf-8><style>{CSS}</style><body>{body}</body>")
    run([CHROME, "--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", f"--window-size={L['W']},{L['H']}", "--default-background-color=00000000", f"--screenshot={out}", "file://" + html])
    return out


def overlays(layout):
    c = COPY
    wide = layout == "16x9"
    o = {}
    if wide:
        col = "position:absolute;left:110px;width:690px"
        o["title"] = png("title", layout, f'<div style="position:absolute;left:110px;width:760px;top:340px"><p class=kicker>{c["kicker"]}</p><h1 style="font-size:{96 if LOCALE != "en" else 80}px;margin-top:34px">{c["title"]}</h1></div>')
        for k in ("check", "press"):
            o[k] = png(k, layout, f'<div style="{col};top:470px"><span class=pill style="font-size:46px">{c[k]}</span></div>')
        o["slow"] = png("slow", layout, f'<div style="{col};top:400px"><span class=tag>{c["slow_tag"]}</span><h1 style="font-size:58px;margin-top:34px">{c["slow"]}</h1></div>')
        o["end"] = png("end", layout, f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">'
                       f'<p class=kicker>{c["kicker"]}</p><h1 style="font-size:120px;margin-top:30px">{c["name"]}</h1>'
                       f'<p class=muted style="font-size:36px;line-height:1.5;margin-top:30px">{c["line"]}</p>'
                       f'<span class=pill style="font-size:40px;margin-top:56px;font-style:normal">{c["url"]}</span></div>')
    else:
        top = "position:absolute;left:0;right:0;top:44px;text-align:center"
        o["title"] = png("title", layout, f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center"><p class=kicker>{c["kicker"]}</p><h1 style="font-size:104px;margin-top:34px">{c["title"]}</h1></div>')
        for k in ("check", "press"):
            o[k] = png(k, layout, f'<div style="{top}"><span class=pill style="font-size:44px">{c[k]}</span></div>')
        o["slow"] = png("slow", layout, f'<div style="position:absolute;left:0;right:0;top:26px;text-align:center"><span class=tag>{c["slow_tag"]}</span></div>'
                        f'<div style="position:absolute;left:0;right:0;top:92px;text-align:center"><span class=pill style="font-size:34px">{c["slow"].replace("<br>", " " if LOCALE == "en" else "")}</span></div>')
        o["end"] = png("end", layout, f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">'
                       f'<p class=kicker>{c["kicker"]}</p><h1 style="font-size:96px;margin-top:28px">{c["name"]}</h1>'
                       f'<p class=muted style="font-size:34px;line-height:1.5;margin-top:28px">{c["line"]}</p>'
                       f'<span class=pill style="font-size:38px;margin-top:52px;font-style:normal">{c["url"]}</span></div>')
    return o


def segment(name, layout, src, ss, dur, layers, dim=None, loop_image=False):
    """layers: (png, start, end) in segment time, each fading in and out over 0.25 s. dim: (start, end, alpha)."""
    L = LAYOUT[layout]
    out = os.path.join(T, f"{name}-{layout}.mp4")
    inputs = (["-loop", "1", "-framerate", "30", "-t", f"{dur:.3f}", "-i", src] if loop_image else ["-ss", f"{ss:.3f}", "-t", f"{dur:.3f}", "-i", src])
    cx, cy, cw, ch = CROP
    fc = [f"color=c=0x{BG}:s={L['W']}x{L['H']}:r=30:d={dur:.3f}[bg]",
          f"[0:v]crop={cw}:{ch}:{cx}:{cy},scale={L['size']}:{L['size']}:flags=lanczos,setsar=1[f]",
          f"[bg][f]overlay={L['x']}:{L['y']}:shortest=1[v0]"]
    last = "v0"
    if dim:
        a, b, alpha = dim
        fc.append(f"color=c=black@{alpha}:s={L['W']}x{L['H']}:r=30:d={dur:.3f},format=rgba,{"" if a <= 0 else f"fade=t=in:st={a:.3f}:d=0.35:alpha=1,"}fade=t=out:st={max(a, b - 0.35):.3f}:d=0.35:alpha=1[dim]")
        fc.append(f"[{last}][dim]overlay=0:0[vd]")
        last = "vd"
    for i, (p, a, b) in enumerate(layers):
        inputs += ["-loop", "1", "-framerate", "30", "-t", f"{dur:.3f}", "-i", p]
        fin = f"fade=t=in:st={a:.3f}:d=0.25:alpha=1," if a > 0 else ""
        fc.append(f"[{i + 1}:v]format=rgba,{fin}fade=t=out:st={b - 0.25:.3f}:d=0.25:alpha=1[o{i}]")
        fc.append(f"[{last}][o{i}]overlay=0:0[v{i + 1}]")
        last = f"v{i + 1}"
    fc.append(f"[{last}]format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(fc), "-map", "[v]", "-r", "30", "-t", f"{dur:.3f}", "-c:v", "libx264", "-crf", "12", "-preset", "medium", out])
    return out


src, src_len = cfr("frames.json", "frames", "source")
slow, slow_len = cfr("frames_slow.json", "frames_slow", "source_slow")
mk = {m["name"]: m["t"] - LAG for m in json.load(open(os.path.join(D, "marks.json")))["marks"]}
smk = {m["name"]: m["t"] - LAG for m in json.load(open(os.path.join(D, "marks_slow.json")))["marks"]}
first_frame = os.path.join(T, "first.png")
run(["ffmpeg", "-v", "error", "-y", "-ss", "0.3", "-i", src, "-frames:v", "1", "-update", "1", first_frame])
last_frame = os.path.join(T, "last.png")
run(["ffmpeg", "-v", "error", "-y", "-sseof", "-0.1", "-i", src, "-frames:v", "1", "-update", "1", last_frame])

for layout in LAYOUT:
    o = overlays(layout)
    # A: title over the waiting block, then the take at full speed
    a0 = 0.3
    title = 2.0
    a_end = min(src_len - 0.05, mk["press"] + 2.9)
    a_dur = a_end - a0
    t_check = mk["check"] - a0
    t_press = mk["press"] - a0
    # The title sits on the first frame held still, so none of the take is spent under it
    head = segment("head", layout, first_frame, 0, title, [], dim=(0, title - 0.05, 0.95), loop_image=True)
    A = segment("A", layout, src, a0, a_dur, [
        (o["check"], max(0.3, t_check - 0.9), t_press - 0.35),
        (o["press"], t_press - 0.25, a_dur),
    ])
    # B: the press again at quarter speed
    b0 = smk["press"] - 0.25
    b_dur = min(slow_len - b0 - 0.05, 7.4)
    B = segment("B", layout, slow, b0, b_dur, [(o["slow"], 0.15, b_dur)])
    # C: end card over the finished state
    C = segment("C", layout, last_frame, 0, 3.0, [(o["end"], 0.35, 3.0 + 0.3)], dim=(0, 3.4, 0.94), loop_image=True)
    lst = os.path.join(T, f"list-{layout}.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in (head, A, B, C)))
    joined = os.path.join(T, f"joined-{layout}.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined])
    out = os.path.join(OUT_DIR, f"anime-preregister-dark-{LOCALE}-{layout}.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-i", joined, "-loop", "1", "-framerate", "30", "-t", f"{title + 0.3:.2f}", "-i", o["title"], "-filter_complex",
         f"[1:v]format=rgba,fade=t=in:st=0.1:d=0.3:alpha=1,fade=t=out:st={title - 0.4:.2f}:d=0.35:alpha=1[t];[0:v][t]overlay=0:0:eof_action=pass,format=yuv420p[v]",
         "-map", "[v]", "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-movflags", "+faststart", "-pix_fmt", "yuv420p", out])
    print(out)

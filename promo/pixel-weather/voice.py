# 用 VoxCPM 產生旁白（站長自己的聲音樣本 data/voices/sun.wav，本機執行）。每句兩個版本 a、b，mix.py 用挑好的那個
import sys, os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice')
R="/Applications/Projects/other/voxcpm-video-generator"; sys.path.insert(0, R+"/src"); os.chdir(R)
from voxcpm import VoxCPM
from vozmira.lib.voice_clone import prepare_voice, clone
L={"1":"天氣預報，用拖的。","2":"從日出，一路拖到深夜，燈塔就亮了。","3":"換到山上的小鎮，紅燈籠一盞一盞點亮。","4":"城市下大雨，電車還在跑。","5":"雪山的溫泉，晚上看得到極光。","6":"四個不同的地方，會一起天黑。","7":"來網站上，玩玩看吧。"}
m=VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, local_files_only=True)
v=prepare_voice(R+"/data/voices/sun.wav")  # 聲音樣本只放系統暫存資料夾，不進 repo
for t in sys.argv[1] if len(sys.argv) > 1 else "ab":
    for k,s in L.items():
        if os.path.exists(f"{OUT}/{k}{t}.wav"): continue  # 要重唸就先刪掉那個檔
        clone(m,s,v,f"{OUT}/{k}{t}.wav"); print("ok",k,t,flush=True)

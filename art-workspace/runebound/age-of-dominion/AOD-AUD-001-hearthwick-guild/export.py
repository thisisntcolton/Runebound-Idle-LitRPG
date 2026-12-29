"""Prepare Runebound's original Sound recordings for the browser. No synthesis."""
from pathlib import Path
import json, wave, subprocess, math, shutil
import numpy as np

root=Path(__file__).resolve().parent
src=root/'source'
assets=[]
def read(path):
    with wave.open(str(path),'rb') as w:
        assert w.getsampwidth()==2
        return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32).reshape(-1,w.getnchannels())/32768,w.getframerate()
def db(x): return 20*math.log10(max(x,1e-9))
def write(p,y,fs):
    p.parent.mkdir(parents=True,exist_ok=True)
    with wave.open(str(p),'wb') as w:
        w.setnchannels(y.shape[1]);w.setsampwidth(2);w.setframerate(fs)
        w.writeframes((np.clip(y,-.9999,.9999)*32767).astype('<i2').tobytes())
def ff(args):
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y']+args,check=True)
def export(key,y,fs,bus,folder,loop,source,window,volume,notes,cooldown_ms=0):
    master=root/'masters'/folder/(key+'.wav')
    write(master,y,fs)
    ogg=root/'runtime'/folder/(key+'.ogg');ogg.parent.mkdir(parents=True,exist_ok=True)
    ff(['-i',str(master),'-c:a','libvorbis','-q:a','4',str(ogg)])
    if loop: 
        preview=root/'previews'/(key+'.mp3')
        ff(['-i',str(master),'-c:a','libmp3lame','-q:a','2',str(preview)])
    assets.append(dict(id=key,path=str(ogg.relative_to(root)),master=str(master.relative_to(root)),bus=bus,loop=loop,seconds=round(len(y)/fs,4),gain=volume,retriggerCooldownMs=cooldown_ms,source=source,sourceWindowSeconds=window,peakDbfs=round(db(float(np.max(np.abs(y)))),2),rmsDbfs=round(db(float(np.sqrt(np.mean(y*y)))),2),notes=notes,review='timing and levels verified; listening review required'))
def level(y,rms,peak):
    return y*10**(min(rms-db(float(np.sqrt(np.mean(y*y)))),peak-db(float(np.max(np.abs(y)))))/20)
def circle(key, source, start, end, fade, bus, folder, volume, rms, peak):
    original,fs=read(src/(source+'.wav'))
    y=original[round(start*fs):round(end*fs)].copy()
    y=level(y,rms,peak)
    n=round(fade*fs)
    t=np.linspace(0,np.pi/2,n,dtype=np.float32)[:,None]
    blend=y[-n:]*np.cos(t)+y[:n]*np.sin(t)
    y=np.concatenate([y[n:-n],blend],axis=0)
    mx=np.max(np.abs(y))
    if mx>10**(peak/20):y*=10**(peak/20)/mx
    export(key,y,fs,bus,folder,True,source+'.wav',[start,end],volume,f'{fade:.2f}s equal-power circular overlap; audition seam before shipping.')
circle('hearthwick-town-day','hearthwick-ambience',0,30,1.3,'ambience','ambience',.35,-30,-9)
circle('guild-hall-interior','guild-ambience',0.15,24.4,1.1,'ambience','ambience',.32,-29,-9)
circle('hearthwick-dominion-theme','hearthwick-music',0,42.7,1.6,'music','music',.25,-24,-6)

# The generator was instructed to play one sound per three-second slot;
# onset and decay bounds from the measured waveforms, not fabricated claims
# of what each cue sounds like. Review printable labels against audible takes.
cues = {
'ui-cue-reel':[
('ui-wood-click',.76,.99,.55,90),
('ui-page-turn',3.03,3.37,.5,150),
('gear-equip',6.03,6.31,.55,200),
('gear-weapon-draw',9.03,9.36,.55,220),
('ui-coin-pouch',12.03,12.34,.48,250),
('ui-denied-knock',15.04,15.65,.46,400),
('ui-achievement-chime',18.03,18.69,.6,2000),
('ui-project-complete',21.03,21.46,.62,1500),
],
'work-cue-reel':[
('worker-axe',1.05,1.60,.55,500),
('worker-pickaxe',2.97,3.58,.52,500),
('worker-smith-hammer',5.97,6.46,.50,500),
('worker-fishing-splash',8.97,9.57,.52,550),
('worker-cooking-pot',11.97,14.95,.40,2500),
('worker-alchemy-glass',14.97,15.94,.44,700),
('worker-farming-hoe',17.97,18.48,.50,500),
('worker-scribe-quill',20.97,22.02,.40,700),
('guild-crate-delivery',23.97,24.88,.54,1000),
('guild-expedition-horn',26.98,28.57,.60,2500),
]}
for source,rows in cues.items():
    original,fs=read(src/(source+'.wav'))
    for key,a,b,vol,cd in rows:
        y=original[round(a*fs):round(b*fs)].copy()
        # Tiny fades preserve transient attack while giving a defined zero boundary.
        n=min(round(.012*fs),len(y)//3)
        y[:n]*=np.linspace(0,1,n)[:,None]
        n=min(round(.070*fs),len(y)//3)
        y[-n:]*=np.linspace(1,0,n)[:,None]
        y=level(y,-24,-9)
        export(key,y,fs,'ui' if source=='ui-cue-reel' else 'world','sfx',False,source+'.wav',[a,b],vol,'Proposed cue label from requested reel sequence; cropped using measured onsets/tails. Listen and approve identity before integration.',cd)
(root/'manifest.json').write_text(json.dumps(dict(pack='AOD-AUD-001',format='Ogg Vorbis',source='original Sound recordings, edited; no continuation files included',listeningReview='Not available in this session; candidate names and musical/ambience contents remain subject to manual audition. No claim of audio listening.',assets=assets),indent=2)+'\n')
print(len(assets),'assets:',sum(a['loop'] for a in assets),'loops and',sum(not a['loop'] for a in assets),'one-shots')

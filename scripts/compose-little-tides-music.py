"""Original, deterministic scores for Little Tides. No external samples."""
from pathlib import Path
import numpy as np
import wave, subprocess, shutil
RATE=22050
OUT=Path(__file__).resolve().parents[1]/'games/little-tides/audio'
OUT.mkdir(exist_ok=True)
def note(m):return 440*2**((m-69)/12)
def compose(name,root,tempo,seed):
 rng=np.random.default_rng(seed);beat=60/tempo;duration=96*beat+8;n=int(duration*RATE);mix=np.zeros((n,2),np.float32)
 def add(signal,start,pan=0):
  i=int(start*RATE);end=min(n,i+len(signal));signal=signal[:end-i]
  if i<0 or end<=i:return
  mix[i:end,0]+=signal*np.sqrt((1-pan)/2);mix[i:end,1]+=signal*np.sqrt((1+pan)/2)
 def flute(m,start,dur,pan=0):
  t=np.arange(int(dur*RATE))/RATE;f=note(m);bend=-.018*np.exp(-t*9);vib=.0028*np.sin(2*np.pi*4.6*t)*np.minimum(t*2,1)
  phase=np.cumsum(2*np.pi*f*(1+bend+vib)/RATE);tone=np.sin(phase)+.18*np.sin(phase*2)+.055*np.sin(phase*3)
  breath=rng.normal(0,1,len(t));breath=np.convolve(breath,np.ones(9)/9,mode='same')*.09
  env=np.minimum(t/.22,1)*np.minimum((dur-t)/.65,1);env=np.clip(env,0,1)*(.92+.08*np.sin(2*np.pi*.8*t))
  add((tone+breath)*env*.105,start,pan)
 def pluck(m,start,vol=.065,pan=-.3):
  dur=3.8;t=np.arange(int(dur*RATE))/RATE;f=note(m);signal=np.zeros(len(t))
  for h in range(1,7):signal+=np.sin(2*np.pi*f*h*t+(.08*h))*np.exp(-t*(1.3+h*.7))/(h**1.6)
  signal*=np.minimum(t/.006,1);add(signal*vol,start,pan)
 scale=np.array([0,2,4,7,9,12,14,16]);motifs=[[0,1,3,2,1,0,1,2],[3,4,5,4,3,1,2,0],[2,3,1,0,1,3,2,1],[5,4,3,2,3,1,0,0],[0,2,1,3,4,2,1,0]]
 # Three slow harmonic movements, with changing string patterns under the flute.
 for bar in range(24):
  chord=[0,7,9,4][(bar//4)%4];base=root-12+chord
  for k,offset in enumerate([0,7,12,16]):pluck(base+offset,bar*4*beat+k*.8*beat,.045 if k else .065,(-.5,.35,-.3,.5)[k])
  if bar%2==0:
   dur=8*beat;t=np.arange(int(dur*RATE))/RATE;env=np.sin(np.pi*np.minimum(t/dur,1))**2
   pad=(np.sin(2*np.pi*note(base-12)*t)+.35*np.sin(2*np.pi*note(base-5)*t))*.019*env;add(pad,bar*4*beat,0)
 for phrase in range(10):
  start=(8+phrase*8)*beat;motif=motifs[(phrase+seed)%len(motifs)]
  # Phrase endings linger; deliberate rests leave room for the water.
  for j,degree in enumerate(motif):
   if j in [3,6] and phrase%2:continue
   m=root+int(scale[degree]);dur=beat*(1.7 if j==7 else 1.05)
   flute(m,start+j*.78*beat,dur, .12*np.sin(phrase))
 # Gentle stereo early reflections followed by a diffuse tail.
 wet=mix.copy()
 for delay,gain in [(0.19,.18),(.37,.14),(.61,.1),(.89,.07),(1.27,.045)]:
  k=int(delay*RATE);wet[k:]+=mix[:-k,::-1]*gain
 fade=np.minimum(np.arange(n)/(RATE*3),1)*np.minimum((n-np.arange(n))/(RATE*6),1);wet*=fade[:,None]
 peak=np.max(np.abs(wet));wet=np.tanh(wet*(.64/max(peak,.01)))
 wav=OUT/(name+'.wav')
 with wave.open(str(wav),'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes((wet*32767).astype('<i2').tobytes())
 subprocess.run([shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg','-y','-loglevel','error','-i',str(wav),'-codec:a','libmp3lame','-b:a','112k',str(OUT/(name+'.mp3'))],check=True);wav.unlink()
 print(name,round(duration,1),'seconds')
for args in [('morning-at-willow',62,57,2),('reeds-and-ripples',67,62,7),('lanterns-on-the-water',60,51,11)]:compose(*args)

"""Makes the scream everybody hears in Load Shedding when somebody is taken: games/load-shedding/sounds/scream.mp3.

It is not a recording. It is a model of a voice: vocal folds that roughen, a wide open mouth, breath, and the echo of
an empty building. The same numbers always give the same scream. Needs numpy, scipy and ffmpeg.
"""
import shutil, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

SR = 44100
OUT = Path(__file__).resolve().parents[1] / 'games/load-shedding/sounds/scream.mp3'
MOUTH = [(170, 1., 1500), (200, .8, 2100), (260, .75, 3300), (350, .4, 4600)]  # width, strength and pitch of each resonance


def lowpass(x, hz):
    return sosfilt(butter(2, hz / (SR / 2), output='sos'), x)


def curve(points, n):
    """A line through (seconds, value) points, with its corners rounded off."""
    line, k = np.interp(np.arange(n), [p[0] * SR for p in points], [p[1] for p in points]), int(.018 * SR)
    return np.convolve(np.pad(line, (k, k), 'edge'), np.ones(k) / k, 'same')[k:-k]


def wander(rng, n, hz):
    x = lowpass(rng.standard_normal(n + SR), hz)[SR:]
    return x / (np.std(x) + 1e-9)


def voice(rng, length, pitch, loud, rough, breath, drive):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = curve(pitch, n) * (1 + .012 * wander(rng, n, 28) + .006 * wander(rng, n, 90) + .006 * np.sin(2 * np.pi * 5.5 * t + rng.random() * 6))
    phase, r = np.cumsum(f) / SR, np.clip(curve(rough, n), 0, 1)
    cycle, is_open = phase % 1, .62
    pulse = np.where(cycle < is_open, np.sin(np.pi * cycle / is_open) ** 2 * (1 - .35 * cycle), 0)
    source = np.diff(pulse, prepend=0)
    source /= np.max(np.abs(source)) + 1e-9
    # What makes a scream rough: every second beat is weaker, and the loudness flutters about sixty times a second.
    source *= np.where(np.floor(phase) % 2 == 0, 1, 1 - .75 * r)
    source *= 1 - .6 * r * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(62 + 22 * wander(rng, n, 5)) / SR))
    source += curve(breath, n) * rng.standard_normal(n) * (.35 + .65 * (cycle < is_open)) * .5
    freq, _, spectrum = stft(source, SR, nperseg=1024, noverlap=768)
    shape = .035 + sum(gain / (1 + ((freq - centre) / width) ** 2) for width, gain, centre in MOUTH)
    _, y = istft(spectrum * shape[:, None], SR, nperseg=1024, noverlap=768)
    y = np.pad(y, (0, max(0, n - len(y))))[:n]
    y /= np.percentile(np.abs(y), 99.5) + 1e-9
    return np.tanh(y * drive) / np.tanh(drive) * curve(loud, n)


def building(rng, seconds, slaps=(.043, .071, .113)):
    """The echo, a little different in each ear, with a few hard slaps off the nearest walls."""
    n = int(seconds * SR)
    t, ears = np.arange(n) / SR, []
    for ear in range(2):
        x = lowpass(rng.standard_normal(n) * np.exp(-t * 6.9 / seconds) * np.minimum(1, t / .012), 3500)
        for s in slaps:
            x[int((s + ear * .004) * SR)] += 2.4 * (1 - s * 3)
        ears.append(x / np.sqrt(np.sum(x ** 2)))
    return ears


def shriek():
    rng = np.random.default_rng(23)
    y = voice(rng, .85, pitch=[(0, 800), (.05, 1500), (.35, 1720), (.7, 1600), (.85, 1100)], loud=[(0, 0), (.015, 1), (.62, 1), (.85, 0)],
              rough=[(0, .1), (.4, .25), (.85, .5)], breath=[(0, .1), (.85, .25)], drive=2.6)
    echo = building(rng, 2.6)
    y = np.pad(y, (0, int(2.4 * SR)))
    s = np.stack([.8 * y + .8 * fftconvolve(y, ear)[:len(y)] for ear in echo])
    s /= np.max(np.abs(s))
    window = int(.4 * SR)
    s *= 10 ** (-15.5 / 20) / np.sqrt(np.max(np.convolve(np.mean(s ** 2, 0), np.ones(window) / window, 'valid')))
    s = np.where(np.abs(s) > .8, np.sign(s) * (.8 + .19 * np.tanh((np.abs(s) - .8) / .19)), s)
    fade = int(.25 * SR)
    s[:, -fade:] *= np.linspace(1, 0, fade)
    return s


if __name__ == '__main__':
    OUT.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / 'scream.wav'
        wavfile.write(wav, SR, (shriek().T * 32767).astype(np.int16))
        subprocess.run([shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-codec:a', 'libmp3lame', '-b:a', '128k', str(OUT)], check=True)
    print(f'{OUT.name}: {OUT.stat().st_size / 1000:.0f} KB')

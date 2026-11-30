"""Generates an original (copyright-free) music bed + SFX kit for the Penang reel.

Run:  python3 scripts/synth_audio.py
Out:  public/audio/music.wav + public/audio/sfx_*.wav
Everything is synthesized from scratch with numpy, so nothing here can trigger
a TikTok/IG copyright mute.
"""
import json, os
import numpy as np
import soundfile as sf

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
BPM = TL["bpm"]
BEAT = 60 / BPM
TOTAL = TL["durationInFrames"] / TL["fps"]
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def lowpass(x, cutoff):
    """FFT brick-ish lowpass with soft knee (cutoff may be scalar)."""
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(x.shape[0], 1 / SR)
    g = 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X * (g if X.ndim == 1 else g[:, None]), n=x.shape[0], axis=0)


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def bandpass(x, lo, hi):
    return highpass(lowpass(x, hi), lo)


def env_adsr(n, a, d, s, r):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    sus = max(n - a - d - r, 0)
    e = np.concatenate([
        np.linspace(0, 1, max(a, 1)), np.linspace(1, s, max(d, 1)),
        np.full(sus, s), np.linspace(s, 0, max(r, 1))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))


def conv(x, ir):
    n = len(x) + len(ir) - 1
    N = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]
    return y


def reverb(x, secs=2.5, mix=0.3, bright=6000):
    ir_t = t_(secs)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 6 / secs)
    ir = lowpass(ir, bright)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = conv(x, ir)[: len(x)]
    return x * (1 - mix) + wet * mix * 1.4


def norm(x, peak=0.89):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def stereo(x, width=0.0):
    if width == 0:
        return np.stack([x, x], 1)
    d = int(0.012 * SR * width)
    return np.stack([x, np.concatenate([np.zeros(d), x[:-d]])], 1)


def save(name, x):
    if x.ndim == 1:
        x = stereo(x)
    sf.write(os.path.join(OUT, name), norm(x).astype(np.float32), SR, subtype="PCM_16")


# ---------------------------------------------------------------- SFX
def sfx_whoosh(dur=0.55, rev=False):
    t = t_(dur)
    n = rng.standard_normal(len(t))
    # sweep the band centre upward, amplitude swells then dies
    out = np.zeros_like(n)
    steps = 24
    seg = len(t) // steps
    for i in range(steps):
        c = 300 * (12 ** (i / steps))
        sl = slice(i * seg, (i + 1) * seg + 2000)
        out[sl] += bandpass(n[sl], c * 0.6, c * 1.6)[: len(out[sl])] * np.hanning(len(out[sl]))
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    x = out * e
    if rev:
        x = x[::-1]
    return stereo(reverb(x, 0.8, 0.2), 1)


def sfx_impact(dur=2.6):
    t = t_(dur)
    f = 32 + 90 * np.exp(-t * 18)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    crack = lowpass(rng.standard_normal(len(t)), 3500) * np.exp(-t * 28) * 0.7
    x = np.tanh(1.6 * (sub + crack))
    return stereo(reverb(x, 2.8, 0.35, 2500), 1)


def sfx_riser(dur=3.6):
    t = t_(dur)
    p = t / dur
    noise = rng.standard_normal(len(t))
    nz = np.zeros_like(noise)
    steps = 30
    seg = len(t) // steps
    for i in range(steps):
        c = 400 * (14 ** (i / steps))
        sl = slice(i * seg, (i + 1) * seg + 1500)
        nz[sl] += bandpass(noise[sl], c * 0.7, c * 1.4)[: len(nz[sl])] * np.hanning(len(nz[sl]))
    tone_f = 110 * (2 ** (p * 2.5))
    tone = np.sin(2 * np.pi * np.cumsum(tone_f) / SR) * 0.3
    x = (nz * 0.8 + tone) * (p ** 2.2)
    return stereo(reverb(x, 1.5, 0.3), 1)


def sfx_pop(dur=0.18):
    t = t_(dur)
    f = 900 * np.exp(-t * 25) + 300
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)
    return stereo(x * 0.8)


def sfx_tick(dur=0.05):
    t = t_(dur)
    x = highpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 140)
    return stereo(x)


def sfx_shutter(dur=0.3):
    t = t_(dur)
    a = highpass(rng.standard_normal(len(t)), 1500) * np.exp(-t * 90)
    b = np.roll(highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 120), int(0.09 * SR))
    return stereo(a + 0.8 * b)


def sfx_glitch(dur=0.22):
    t = t_(dur)
    sq = np.sign(np.sin(2 * np.pi * 180 * t)) * 0.4
    nz = rng.standard_normal(len(t))
    gate = (np.floor(t * 70) % 2).astype(float)
    x = (sq + nz * 0.6) * gate
    x = np.round(x * 6) / 6  # bitcrush
    return stereo(lowpass(x, 6000) * np.exp(-t * 6), 1)


def sfx_shimmer(dur=1.6):
    t = t_(dur)
    x = sum(np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * (2 + i)) for i, m in enumerate([81, 88, 93, 100]))
    return stereo(reverb(x * 0.4, 2.2, 0.5), 1)


save("sfx_whoosh.wav", sfx_whoosh())
save("sfx_whoosh_rev.wav", sfx_whoosh(0.5, rev=True))
save("sfx_impact.wav", sfx_impact())
save("sfx_riser.wav", sfx_riser())
save("sfx_pop.wav", sfx_pop())
save("sfx_tick.wav", sfx_tick())
save("sfx_shutter.wav", sfx_shutter())
save("sfx_glitch.wav", sfx_glitch())
save("sfx_shimmer.wav", sfx_shimmer())

# ---------------------------------------------------------------- MUSIC
N = int(TOTAL * SR) + int(3 * SR)
L = np.zeros(N)
R = np.zeros(N)


def add(x, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    x = x[: N - i]
    L[i:i + len(x)] += x * gain * (1 - max(pan, 0))
    R[i:i + len(x)] += x * gain * (1 + min(pan, 0))


def beat_t(b):
    return b * BEAT


# chord progression Am - F - C - G (one bar = 4 beats each)
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62]]
BASS = [45, 41, 36, 43]


def pad_note(midi, dur):
    t = t_(dur)
    x = sum(2 * ((t * hz(midi) * d) % 1) - 1 for d in (0.997, 1.0, 1.004))
    x = lowpass(x / 3, 1400)
    return x * env_adsr(len(t), 0.25, 0.3, 0.7, 0.6)


def pluck(midi, dur=0.45):
    t = t_(dur)
    x = np.sin(2 * np.pi * hz(midi) * t) + 0.35 * np.sin(4 * np.pi * hz(midi) * t)
    return x * np.exp(-t * 9)


def kick():
    t = t_(0.45)
    f = 45 + 110 * np.exp(-t * 30)
    return np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7))


def clap():
    t = t_(0.25)
    n = bandpass(rng.standard_normal(len(t)), 900, 5000)
    e = np.exp(-t * 25) + 0.6 * np.exp(-np.maximum(t - 0.012, 0) * 25) * (t > 0.012)
    return n * e


def hat(open_=False):
    t = t_(0.2 if open_ else 0.06)
    return highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * (18 if open_ else 80))


def sub(midi, dur):
    t = t_(dur)
    return np.sin(2 * np.pi * hz(midi) * t) * env_adsr(len(t), 0.01, 0.1, 0.9, 0.08)


TOTAL_BEATS = int(round(TOTAL / BEAT))  # 100
FPB = TL["framesPerBeat"]
MK = TL["markers"]
HOOK_END = MK["hookEnd"] // FPB
MAIN_START = MK["titleEnd"] // FPB
BREAK = MK["creator"] // FPB
OUTRO = MK["outro"] // FPB
LIFT = MK["lift"] // FPB

# hook: low drone + ticking 16ths, builds into the drop
drone_t = t_(beat_t(HOOK_END))
drone = sum(np.sin(2 * np.pi * hz(m) * drone_t) for m in (33, 45, 52)) / 3
drone *= np.linspace(0.3, 1, len(drone_t))
add(drone, 0, 0.35)
for i in range(HOOK_END * 4):
    add(hat(), beat_t(i / 4), 0.10 + 0.25 * i / (HOOK_END * 4), pan=0.3 if i % 2 else -0.3)

# pads across the whole piece from the drop
pad_bus = np.zeros(N)
for bar in range(HOOK_END // 4, TOTAL_BEATS // 4 + 1):
    b0 = max(bar * 4, HOOK_END) if bar * 4 < HOOK_END + 4 else bar * 4
    if b0 >= TOTAL_BEATS:
        break
    ch = CHORDS[(bar - 1) % 4] if b0 >= MAIN_START else CHORDS[0]
    dur = beat_t(4) + 0.6
    if b0 >= OUTRO:
        ch, dur = CHORDS[0], beat_t(TOTAL_BEATS - b0) + 2.5
    for m in ch:
        x = pad_note(m, dur)
        i = int(beat_t(b0) * SR)
        pad_bus[i:i + len(x)] += x[: N - i] * 0.33
    if b0 >= OUTRO:
        break

# sidechain pump on pads during the groove
pump = np.ones(N)
for b in range(MAIN_START, BREAK):
    i = int(beat_t(b) * SR)
    k = int(0.28 * SR)
    pump[i:i + k] = np.minimum(pump[i:i + k], 0.35 + 0.65 * np.linspace(0, 1, k) ** 1.5)
pad_bus *= pump
pad_wet = reverb(pad_bus, 3.0, 0.45, 4000)
L += pad_wet * 0.9
R += np.roll(pad_wet, int(0.015 * SR)) * 0.9

# arp plucks (8ths) from the title to the end
for b8 in range(HOOK_END * 2, TOTAL_BEATS * 2):
    b = b8 / 2
    if BREAK <= b < OUTRO:
        continue
    bar = int(b // 4)
    ch = CHORDS[(bar - 1) % 4] if b >= MAIN_START else CHORDS[0]
    if b >= OUTRO:
        ch = CHORDS[0]
        if b8 % 2:
            continue
    seq = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
    m = seq[b8 % 4]
    g = 0.16 if b < MAIN_START else 0.2
    if b >= OUTRO:
        g *= max(0.0, 1 - (b - OUTRO) / (TOTAL_BEATS - OUTRO))
    add(reverb(pluck(m), 1.2, 0.35), beat_t(b), g, pan=0.35 if b8 % 2 else -0.35)

# drums + bass in the groove section
for b in range(MAIN_START, BREAK):
    add(kick(), beat_t(b), 0.75)
    if b % 2 == 1:
        add(clap(), beat_t(b), 0.28)
    add(hat(), beat_t(b + 0.5), 0.14, pan=0.25)
    if b % 4 == 3:
        add(hat(True), beat_t(b + 0.75), 0.08, pan=-0.25)
    if b >= LIFT and b % 1 == 0:
        add(hat(), beat_t(b + 0.25), 0.07, pan=-0.3)
    bar = b // 4
    add(sub(BASS[(bar - 1) % 4], BEAT * 0.9), beat_t(b + 0.0), 0.32 if b >= LIFT else 0.22)

# final downbeat on the outro
add(kick(), beat_t(OUTRO), 0.8)
add(sub(BASS[0], beat_t(4)), beat_t(OUTRO), 0.3)

mix = np.stack([L, R], 1)
mix = mix[: int(TOTAL * SR) + int(1.5 * SR)]
fade = int(1.5 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = np.tanh(norm(mix, 1.0) * 1.3) * 0.85  # gentle glue/limit
mix = mix[: int(TOTAL * SR)]
save("music.wav", mix)
print("done", mix.shape[0] / SR, "s")

# PVの音（伴奏・手を上げる音・木づち・落札のファンファーレ）を作る
#   python3 tools/pv_audio.py timeline.json 出力.wav
import sys, json, wave, numpy as np
TL = json.load(open(sys.argv[1])); SR = 44100; T = TL['total']; n = int(SR * T); out = np.zeros(n + SR); rng = np.random.default_rng(7)
def add(sig, at):
    i = int(at * SR)
    if i < 0 or i >= n: return
    j = min(len(out), i + len(sig)); out[i:j] += sig[:j - i]
def env(m, a=.005, d=6): x = np.arange(m) / SR; return np.minimum(1, x / a) * np.exp(-x * d)
def pluck(f, dur=.35, amp=.2): m = int(dur * SR); x = np.arange(m) / SR; return amp * (np.sin(2 * np.pi * f * x) + .35 * np.sin(4 * np.pi * f * x) + .12 * np.sin(6 * np.pi * f * x)) * env(m, .004, 9)
def bass(f, dur=.3, amp=.22): m = int(dur * SR); x = np.arange(m) / SR; return amp * np.sin(2 * np.pi * f * x) * env(m, .008, 7)
def chirp(f0, f1, dur, amp=.2): m = int(dur * SR); x = np.arange(m) / SR; f = f0 * (f1 / f0) ** (x / dur); return amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, x / .008) * np.minimum(1, (dur - x) / .02)
def hat(amp=.05): m = int(.05 * SR); return amp * rng.standard_normal(m) * env(m, .001, 70)
def gavel():
    m = int(.16 * SR); x = np.arange(m) / SR; nz = rng.standard_normal(m) * np.exp(-x * 60); k = np.ones(24) / 24; nz = np.convolve(nz, k, 'same')
    return .9 * nz + .5 * np.sin(2 * np.pi * (200 * np.exp(-x * 9)) * x) * np.exp(-x * 22)
def roll(dur):
    m = int(dur * SR); x = np.arange(m) / SR; trem = .5 + .5 * np.sign(np.sin(2 * np.pi * 22 * x)); nz = np.convolve(rng.standard_normal(m), np.ones(40) / 40, 'same')
    return .5 * nz * trem * (x / dur) ** 1.5
# 伴奏：イ短調、1拍0.375秒。落札の直前はいったん止めて、木づちを聞かせる
N = {'A': 220.0, 'B': 246.94, 'C': 261.63, 'D': 293.66, 'E': 329.63, 'F': 349.23, 'G': 392.0}
chords = [('A', ['A', 'C', 'E', 'C']), ('F', ['F', 'A', 'C', 'A']), ('C', ['C', 'E', 'G', 'E']), ('G', ['G', 'B', 'D', 'B'])]
quiet = [(s - 1.35, s + .05) for s in TL['sold'] + TL['nosale']]
beat = .375; end = TL['end']; t = 0.; k = 0
while t < end - .2:
    if not any(a <= t < b for a, b in quiet):
        root, arp = chords[(k // 4) % 4]; note = arp[k % 4]; f = N[note] * (2 if N[note] < N[root] else 1)
        if k % 4 == 0: add(bass(N[root] / 2, .5), t)
        if k % 2 == 1: add(hat(), t)
        add(pluck(f * 2, .3, .1), t); add(hat(.025), t + beat / 2)
    t += beat; k += 1
# できごとの音
for x in TL['key']: add(chirp(1200, 1500, .03, .1), x)
for x in TL['tap']: add(chirp(700, 900, .05, .12), x)
solds = sorted(TL['sold'] + TL['nosale']); prev = 0.
for s in solds:
    bids = [b for b in TL['bid'] if prev < b < s]
    for i, b in enumerate(bids):
        last = i == len(bids) - 1 and len(bids) > 3; f = 620 + i * 70
        add(chirp(f, f * 1.12, .09, .2), b)
        if last: add(chirp(700, 1500, .25, .22), b); add(chirp(1050, 2100, .25, .12), b + .05)
    if len(bids) > 3: add(roll(1.0), s - 1.45)
    add(gavel(), s - .44); add(gavel(), s - .18)
    if len(bids) > 3:
        for i, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5)): add(pluck(f, .55, .2), s + .03 + i * .085)
        add(bass(130.81, .8, .25), s + .03)
    else:
        m = int(.2 * SR); xx = np.arange(m) / SR; add(.12 * np.sign(np.sin(2 * np.pi * 440 * xx)) * env(m, .005, 9), s + .03); add(.12 * np.sign(np.sin(2 * np.pi * 330 * xx)) * env(m, .005, 7), s + .2)
    prev = s
for x in TL['cert']: add(chirp(900, 1400, .12, .1), x)
# 題字：和音をひびかせて終わる
m = int((T - end) * SR); x = np.arange(m) / SR; ch = sum(np.sin(2 * np.pi * f * x) * (1 + .3 * np.sin(4 * np.pi * f * x)) for f in (220.0, 261.63, 329.63, 440.0, 523.25))
add(.06 * ch * np.minimum(1, x * 6) * np.exp(-x * .9), end)
for i, f in enumerate((440.0, 523.25, 659.25, 880.0)): add(pluck(f, .9, .16), end + i * .11)
out = out[:n]; out = np.tanh(out * 1.6) * .82; fade = int(.3 * SR); out[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.stack([out, out], 1) * 32767).astype('<i2'); w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close(); print('audio', T, 's')

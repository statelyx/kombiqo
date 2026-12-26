"""Writes the medicine reminder melody, our own, to assets/sounds. Needs numpy.
Usage: python3 scripts/generate-reminder-sound.py [folder] [--all]   (--all also writes the melodies that were not chosen)
"""
import sys, wave
from pathlib import Path
import numpy as np

RATE = 44100
# Partials of a struck bar: ratio to the note, loudness, seconds until it has almost faded.
MARIMBA = [(1, 1, 1.1), (3.93, .32, .28), (9.2, .10, .07)]
BELL = [(1, 1, 2.2), (2.0, .45, 1.5), (3.01, .22, .9), (5.4, .10, .35)]
KALIMBA = [(1, 1, 1.5), (2.0, .16, .8), (6.3, .13, .12)]
# Melodies: instrument, seconds per step, and (step, note as MIDI number, loudness).
SOUNDS = {
    'kombiqo_isilti': (KALIMBA, .15, [(0, 79, .8), (1, 83, .8), (2, 86, .85), (3, 90, .9), (5, 88, .85), (6, 86, .8), (8, 91, 1), (8, 79, .5)], 16, 3),
    'kombiqo_marimba': (MARIMBA, .14, [(0, 76, .9), (1, 81, .8), (2, 85, .9), (4, 83, .8), (5, 81, .8), (6, 85, .9), (8, 88, 1), (8, 76, .5)], 15, 3),
    'kombiqo_can': (BELL, .24, [(0, 84, .9), (1, 79, .7), (2, 81, .8), (4, 88, 1), (4, 72, .5)], 11, 3),
}

def note(midi, partials):
    t = np.arange(int(RATE * 2.6)) / RATE
    tone = sum(loud * np.sin(2 * np.pi * 440 * 2 ** ((midi - 69) / 12) * ratio * t) * np.exp(-5 * t / fade) for ratio, loud, fade in partials)
    return tone * np.minimum(1, t / .003)

def melody(partials, step, notes, bar, repeats):
    out = np.zeros(int(RATE * (step * bar * (repeats - 1) + step * 9 + 3)))
    for turn in range(repeats):
        for at, midi, loud in notes:
            # Each round is a little louder, so it wakes attention without a start.
            tone, start = note(midi, partials) * loud * (.7 + .15 * turn), int(RATE * step * (turn * bar + at))
            out[start:start + len(tone)] += tone[:len(out) - start]
    for delay, level in ((.031, .20), (.047, .16), (.071, .12), (.113, .08)):  # a small room
        shift = int(RATE * delay); out[shift:] += level * out[:-shift]
    out = np.tanh(1.6 * out / np.abs(out).max())
    out[-RATE // 2:] *= np.linspace(1, 0, RATE // 2)
    return out / np.abs(out).max() * .89

folder = Path(next((a for a in sys.argv[1:] if not a.startswith('--')), Path(__file__).parent.parent / 'assets' / 'sounds'))
folder.mkdir(parents=True, exist_ok=True)
for name, sound in SOUNDS.items():
    if name != 'kombiqo_isilti' and '--all' not in sys.argv: continue
    data = (melody(*sound) * 32767).astype('<i2')
    with wave.open(str(folder / f'{name}.wav'), 'wb') as file:
        file.setnchannels(1); file.setsampwidth(2); file.setframerate(RATE); file.writeframes(data.tobytes())

"""Writes the medicine reminder sound, our own short "ding", to assets/sounds. Needs numpy.
Usage: python3 scripts/generate-reminder-sound.py
"""
import wave
from pathlib import Path
import numpy as np

RATE, SECONDS, NOTE = 44100, 1.4, 1318.5  # E6: clear on a phone speaker without being shrill
# Partials of a small bell: ratio to the note, loudness, seconds until it has almost faded.
BELL = [(1, 1, 1.3), (2.0, .35, .8), (3.01, .15, .45), (5.4, .07, .15)]

t = np.arange(int(RATE * SECONDS)) / RATE
ding = sum(loud * np.sin(2 * np.pi * NOTE * ratio * t) * np.exp(-5 * t / fade) for ratio, loud, fade in BELL) * np.minimum(1, t / .002)
ding[-RATE // 5:] *= np.linspace(1, 0, RATE // 5)
data = (ding / np.abs(ding).max() * .89 * 32767).astype('<i2')
folder = Path(__file__).parent.parent / 'assets' / 'sounds'
folder.mkdir(parents=True, exist_ok=True)
with wave.open(str(folder / 'kombiqo_ding.wav'), 'wb') as file:
    file.setnchannels(1); file.setsampwidth(2); file.setframerate(RATE); file.writeframes(data.tobytes())

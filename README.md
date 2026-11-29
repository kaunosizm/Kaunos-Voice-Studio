# Kaunos Voice Studio

A mobile-first, browser-based vocal recording tool.

## Features
- Microphone recording in the browser
- Live input meter and recording timer
- Local playback and WAV export
- Basic vocal cleanup: low-frequency filtering, pause/noise gating and gentle compression
- Original take is kept when creating a cleaned copy
- AutoTune controls are currently a UI placeholder; pitch correction is not implemented yet

## About noise cleanup
The current cleanup is lightweight browser DSP, not AI source separation. It can reduce low rumble and steady room noise during pauses, and even out vocal level. It cannot reliably remove loud music, other voices, traffic, or noise that overlaps the vocal. For best results, record in a quiet room with headphones and keep the mic a consistent distance away.

## Audio quality
The WAV export is 48 kHz / 16-bit PCM. Converting to 48 kHz does not recreate detail absent from the phone microphone or source recording. The browser and device determine the actual capture format.

## Run
Deploy the repository with GitHub Pages and open it over HTTPS. Grant microphone permission when prompted. Audio stays on the device and is not uploaded.

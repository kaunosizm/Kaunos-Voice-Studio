# Kaunos Voice Studio

Mobile-first vocal recording studio prototype.

## Current features
- Browser microphone recording via MediaRecorder
- Live input-level visualizer and recording timer
- Playback of the take
- WAV export (48 kHz, 16-bit PCM container)
- AutoTune settings UI (automatic/manual key and scale controls)

## Important
The current version does **not** apply pitch correction yet. The AutoTune panel is a UI placeholder for the next audio-engine milestone. WAV export resamples/encodes the browser recording; exporting at 48 kHz does not restore detail that was not captured by the device.

## Run
Serve this folder over HTTPS (required for microphone access on most devices), e.g. GitHub Pages. Open the site in a modern mobile browser and grant microphone permission.

All recording and conversion happens locally in the browser. No audio is uploaded to a server.

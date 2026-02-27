## Why

The app is used to record band rehearsals. Musicians need a hands-free mode where recording starts automatically when the band begins playing and stops after they stop, removing the need to manually tap the record button between takes.

## What Changes

- Add an **Auto-Record Mode** toggle switch on the main screen
- When enabled, the app continuously monitors microphone input via the Web Audio API `AnalyserNode`
- Recording starts automatically when the audio level exceeds a threshold calibrated for instrument levels (louder than speech)
- Recording stops automatically after a configurable silence period (5 seconds — long enough to survive brief breaks between phrases)
- The toggle switch persists its state in `localStorage` across sessions
- Visual feedback shows the current audio level (animated indicator) while monitoring is active but not yet recording

## Capabilities

### New Capabilities

- `sound-activated-recording`: Continuously monitors microphone audio level and automatically starts/stops the recorder based on an instrument-level sound threshold and silence timeout. Controlled by a toggle on the main screen.

### Modified Capabilities

- `audio-recording`: The recording lifecycle must support externally-triggered start/stop (programmatic) in addition to manual button presses, so sound-activated-recording can drive it without duplicating recorder logic.

## Impact

- `src/hooks/useRecorder.ts` — expose `start()` and `stop()` as stable refs callable from outside the hook
- `src/hooks/useSoundActivation.ts` — new hook: wraps `AnalyserNode`, monitors RMS level, calls `start`/`stop` on the recorder
- `src/components/MainPage.tsx` — adds toggle switch (MUI `Switch`) in header; renders audio-level indicator bar when monitoring
- No backend changes required — the recording flow (upload, save) is unchanged
- `localStorage` key `autoRecordEnabled` persists the toggle state

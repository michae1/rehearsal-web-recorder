## 1. Update `useRecorder` Hook

- [x] 1.1 Expose `startRef` and `stopRef` as stable `React.MutableRefObject` values that always point to the current `start` and `stop` functions, so external callers (e.g. auto-record mode) can invoke them from inside `requestAnimationFrame` loops without stale closures
- [x] 1.2 Verify that calling `startRef.current()` and `stopRef.current()` from outside the hook produces the same behaviour as clicking the manual FAB button

## 2. Create `useSoundActivation` Hook

- [x] 2.1 Create `src/hooks/useSoundActivation.ts` accepting `{ enabled, startRef, stopRef }` as input
- [x] 2.2 When `enabled` becomes `true`, call `getUserMedia({ audio: true })` to open a monitoring stream and create an `AudioContext` + `AnalyserNode` connected to the stream
- [x] 2.3 Start a `requestAnimationFrame` loop that reads `getByteTimeDomainData` and computes RMS level each frame; expose the current `level` (0–1) in the hook's return value
- [x] 2.4 When RMS exceeds threshold (`0.03`) and the recorder is idle, call `startRef.current()` (threshold calibrated for instrument levels)
- [x] 2.5 When RMS stays below threshold for `5000ms` while recording is active, call `stopRef.current()` (5 s window prevents premature stops during phrase breaks)
- [x] 2.6 Cancel the `requestAnimationFrame` loop and close the monitoring stream when `enabled` becomes `false` or the component unmounts
- [x] 2.7 Pause the loop when `document.visibilityState === 'hidden'` and resume on `visibilitychange` to save battery on mobile

## 3. Update `MainPage` UI

- [x] 3.1 Add a MUI `Switch` + `GraphicEqIcon` label in the header (next to the logout button) to toggle auto-record mode
- [x] 3.2 Read the initial toggle value from `localStorage.getItem('autoRecordEnabled')` on mount; save to `localStorage` on every change
- [x] 3.3 Wire `useSoundActivation` into `MainPage`, passing `enabled`, `startRef`, and `stopRef`
- [x] 3.4 When `enabled` and not recording, render a thin level indicator bar below the header that scales its width with the current `level` value from the hook
- [x] 3.5 Hide the level indicator bar when recording is active (the existing recording banner takes over)
- [x] 3.6 Disable the manual record FAB while auto-record mode is enabled to prevent conflicting state (or keep it enabled but ensure concurrent calls are safe — document the choice)

## 4. Manual Testing

- [x] 4.1 Enable auto-record, play an instrument (or clap loudly) — confirm recording starts automatically
- [x] 4.2 Stop playing for 5 seconds — confirm recording stops and the save/discard banner appears
- [x] 4.3 Play briefly, pause for 3 seconds, then play again — confirm recording does NOT stop during the short pause
- [x] 4.4 Reload the page — confirm the toggle is still ON and monitoring resumes
- [x] 4.5 Disable the toggle mid-monitoring — confirm no recording starts and the indicator disappears
- [x] 4.6 Test on mobile (iOS Safari / Chrome Android) — confirm permission flow and battery-saving pause work

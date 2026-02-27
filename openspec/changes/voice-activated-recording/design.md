## Context

The app is used to record band rehearsals. Currently the user must manually tap the record FAB before each take. In a rehearsal setting the phone may be placed across the room, making manual control impractical. The `useRecorder` hook manages all recording state internally. The main screen (`MainPage.tsx`) drives recording via the FAB's `onClick`.

The Web Audio API provides an `AnalyserNode` that can compute frequency-domain data from a live microphone stream, from which we can derive an RMS (root-mean-square) audio level on each animation frame. Instruments (guitar, drums, keys) produce significantly higher RMS levels than ambient noise, making threshold detection reliable in rehearsal conditions.

## Goals / Non-Goals

**Goals:**

- Monitor microphone level continuously when auto-record mode is enabled
- Start recording automatically when RMS level exceeds a threshold calibrated for instrument levels
- Stop recording automatically after 5 seconds of silence (long enough to survive typical breaks between phrases or takes)
- Provide a toggle switch in the header to enable/disable the mode
- Persist the toggle state in `localStorage`
- Show a live level indicator when monitoring (not yet recording)

**Non-Goals:**

- Configurable threshold or silence-timeout UI (hardcoded sensible defaults are sufficient for v1)
- Noise cancellation or advanced DSP
- Background recording when the browser tab is inactive (browser security prevents this)
- Server-side changes

## Decisions

### 1 — Separate `useSoundActivation` hook

**Decision**: Create a new `useSoundActivation(recorder)` hook rather than embedding level detection inside `useRecorder`.

**Rationale**: `useRecorder` already has one responsibility (manage MediaRecorder lifecycle). Mixing in level detection would make it harder to test and reason about. A separate hook accepts the recorder interface and calls `start()`/`stop()` externally — clear separation of concerns.

**Alternative considered**: Extend `useRecorder` with an `autoMode` option. Rejected because it bloats the hook and couples two distinct concerns.

---

### 2 — Expose `startRef` / `stopRef` from `useRecorder`

**Decision**: Expose stable `useRef`-wrapped `start` and `stop` callbacks from `useRecorder` so `useSoundActivation` can call them from inside a `requestAnimationFrame` loop without stale closures.

**Rationale**: `requestAnimationFrame` callbacks capture their closure at creation time. If `start`/`stop` are plain state values, the ref inside the loop becomes stale. Wrapping in a ref avoids this while keeping the hook's external API unchanged.

---

### 3 — RMS via `AnalyserNode` on each animation frame

**Decision**: Use `AnalyserNode.getByteTimeDomainData()` + RMS calculation in a `requestAnimationFrame` loop.

**Rationale**: Simple, no extra dependencies, low CPU cost. The AnalyserNode's FFT buffer updates at the audio context rate; polling on each animation frame (~60 Hz) is sufficient for detecting speech or instrument sound.

**Threshold**: default `0.03` RMS (0–1 normalised) — calibrated for instrument levels in a room rather than conversational speech. Silence timeout: `5000ms` to survive short breaks between phrases or takes.

---

### 4 — Reuse existing microphone stream

**Decision**: `useSoundActivation` requests its own `getUserMedia` stream for monitoring. When recording actually starts, `useRecorder` requests a fresh stream as it already does today.

**Rationale**: Simpler lifecycle — no need to pass a shared stream between hooks. The cost of two open streams briefly is acceptable; the monitoring stream is closed when recording starts.

## Risks / Trade-offs

- **Browser permission prompt twice** → Mitigation: request monitoring stream once on toggle-on and keep it open; the recording stream from `useRecorder` reuses the same permission grant without a second prompt.
- **Battery / CPU on mobile**: continuous `requestAnimationFrame` loop consumes power → Mitigation: cancel the loop when tab is hidden (`visibilitychange` event), restart on visible.
- **Threshold sensitivity**: a fixed threshold calibrated for instruments may still miss a very quiet acoustic guitar or trigger on loud ambient noise → documented as a known limitation for v1; future work could add a sensitivity slider.

## Migration Plan

No data migration needed. The feature is entirely additive. Toggling off leaves the app in its existing manual-recording state.

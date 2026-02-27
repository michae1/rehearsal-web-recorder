// jest globals are available via @types/jest
import { buildMonitorLoop } from "@/hooks/useSoundActivation";

// ── helpers ──────────────────────────────────────────────────────────────────

function makeRef<T>(value: T): React.MutableRefObject<T> {
  return { current: value };
}

/** Build a fake AnalyserNode that yields a constant RMS level. */
function makeAnalyser(rms: number): AnalyserNode {
  // getByteTimeDomainData fills dataArray such that each sample encodes the
  // normalised value:  sample = (byte - 128) / 128
  // For a constant RMS of `rms` we need every sample = rms (positive).
  const byte = Math.round(rms * 128 + 128);
  return {
    frequencyBinCount: 4,
    getByteTimeDomainData: (arr: Uint8Array) => arr.fill(byte),
  } as unknown as AnalyserNode;
}

type State = "idle" | "recording" | "cooling";

interface MonitorFixture {
  stateRef: React.MutableRefObject<State>;
  silenceStartRef: React.MutableRefObject<number | null>;
  thresholdRef: React.MutableRefObject<number>;
  silenceTimeoutMsRef: React.MutableRefObject<number>;
  startRef: React.MutableRefObject<() => Promise<void>>;
  stopRef: React.MutableRefObject<() => void>;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  animationFrameRef: React.MutableRefObject<number | null>;
  setLevel: jest.Mock;
  start: jest.Mock;
  stop: jest.Mock;
  runFrame: (rms: number) => void;
}

function makeFixture(
  threshold = 0.03,
  silenceTimeoutMs = 3000,
): MonitorFixture {
  const start = jest.fn().mockResolvedValue(undefined);
  const stop = jest.fn();
  const setLevel = jest.fn();

  const stateRef = makeRef<State>("idle");
  const silenceStartRef = makeRef<number | null>(null);
  const thresholdRef = makeRef<number>(threshold);
  const silenceTimeoutMsRef = makeRef<number>(silenceTimeoutMs);
  const startRef = makeRef(start as () => Promise<void>);
  const stopRef = makeRef(stop as () => void);
  const analyserRef = makeRef<AnalyserNode | null>(null);
  const animationFrameRef = makeRef<number | null>(null);

  // Intercept RAF so we can manually control frame execution
  jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation(() => 0);
  jest.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});

  const runFrame = (rms: number) => {
    analyserRef.current = makeAnalyser(rms);
    const monitor = buildMonitorLoop(
      analyserRef,
      animationFrameRef,
      stateRef,
      silenceStartRef,
      thresholdRef,
      silenceTimeoutMsRef,
      startRef,
      stopRef,
      setLevel,
    );
    monitor();
  };

  return {
    stateRef,
    silenceStartRef,
    thresholdRef,
    silenceTimeoutMsRef,
    startRef,
    stopRef,
    analyserRef,
    animationFrameRef,
    setLevel,
    start,
    stop,
    runFrame,
  };
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe("buildMonitorLoop – state machine", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // ── idle → recording ────────────────────────────────────────────────────

  it("starts recording when RMS exceeds threshold from idle", () => {
    const f = makeFixture(0.03);
    f.runFrame(0.05); // above 0.03
    expect(f.start).toHaveBeenCalledTimes(1);
    expect(f.stateRef.current).toBe("recording");
  });

  it("does NOT start when RMS is below threshold from idle", () => {
    const f = makeFixture(0.03);
    f.runFrame(0.01);
    expect(f.start).not.toHaveBeenCalled();
    expect(f.stateRef.current).toBe("idle");
  });

  it("does NOT call start twice for consecutive loud frames", () => {
    const f = makeFixture(0.03);
    f.runFrame(0.05);
    f.runFrame(0.05);
    f.runFrame(0.05);
    expect(f.start).toHaveBeenCalledTimes(1);
    expect(f.stateRef.current).toBe("recording");
  });

  // ── recording – silence timer ────────────────────────────────────────────

  it("does NOT stop during brief silence shorter than timeout", () => {
    const f = makeFixture(0.03, 3000);
    f.runFrame(0.05); // start
    // Quiet for 1 second (< 3000 ms)
    jest.setSystemTime(Date.now() + 1000);
    f.runFrame(0.01);
    expect(f.stop).not.toHaveBeenCalled();
    expect(f.stateRef.current).toBe("recording");
  });

  it("stops and enters cooling after silence timeout expires", () => {
    const f = makeFixture(0.03, 3000);
    f.runFrame(0.05); // start

    // First quiet frame starts the silence timer
    f.runFrame(0.01);
    expect(f.stop).not.toHaveBeenCalled();

    // Advance past timeout
    jest.setSystemTime(Date.now() + 3001);
    f.runFrame(0.01);

    expect(f.stop).toHaveBeenCalledTimes(1);
    expect(f.stateRef.current).toBe("cooling");
  });

  it("resets silence timer when loud sound returns during recording", () => {
    const f = makeFixture(0.03, 3000);
    f.runFrame(0.05); // start

    // Go quiet for 2s (not enough to stop)
    f.runFrame(0.01);
    jest.setSystemTime(Date.now() + 2000);

    // Go loud again – silence timer should reset
    f.runFrame(0.05);
    expect(f.silenceStartRef.current).toBeNull();
    expect(f.stop).not.toHaveBeenCalled();

    // Another 2s of quiet – timer restarted so 2s is still < 3s
    f.runFrame(0.01);
    jest.setSystemTime(Date.now() + 2000);
    f.runFrame(0.01);
    expect(f.stop).not.toHaveBeenCalled();
    expect(f.stateRef.current).toBe("recording");
  });

  // ── cooling – prevents immediate restart ────────────────────────────────

  it("does NOT restart recording while in cooling state (loud sound right after stop)", () => {
    const f = makeFixture(0.03, 100);
    f.runFrame(0.05); // idle → recording

    f.runFrame(0.01); // quiet starts timer
    jest.setSystemTime(Date.now() + 101);
    f.runFrame(0.01); // recording → cooling, stop called

    expect(f.stateRef.current).toBe("cooling");

    // Loud sound while still cooling — must NOT start
    f.runFrame(0.05);
    f.runFrame(0.05);
    expect(f.start).toHaveBeenCalledTimes(1); // only the first start
    expect(f.stateRef.current).toBe("cooling");
  });

  it("transitions cooling → idle when sound drops below stopThreshold", () => {
    const f = makeFixture(0.03, 100);
    f.runFrame(0.05); // start
    f.runFrame(0.01);
    jest.setSystemTime(Date.now() + 101);
    f.runFrame(0.01); // → cooling

    // Very quiet frame — exits cooling
    f.runFrame(0.005); // below 0.03 * 0.6 = 0.018
    expect(f.stateRef.current).toBe("idle");
  });

  it("starts a new recording after a full idle → recording → cooling → idle cycle", () => {
    const f = makeFixture(0.03, 100);

    // First take
    f.runFrame(0.05);
    f.runFrame(0.01);
    jest.setSystemTime(Date.now() + 101);
    f.runFrame(0.01); // → cooling
    f.runFrame(0.005); // → idle

    // Second take
    f.runFrame(0.05);

    expect(f.start).toHaveBeenCalledTimes(2);
    expect(f.stop).toHaveBeenCalledTimes(1);
    expect(f.stateRef.current).toBe("recording");
  });

  // ── level output ─────────────────────────────────────────────────────────

  it("calls setLevel with computed RMS on every frame", () => {
    const f = makeFixture(0.03);
    f.runFrame(0.05);
    f.runFrame(0.01);
    expect(f.setLevel).toHaveBeenCalledTimes(2);
    // Each call receives a non-negative number
    for (const [val] of f.setLevel.mock.calls) {
      expect(typeof val).toBe("number");
      expect(val).toBeGreaterThanOrEqual(0);
    }
  });

  // ── analyser not ready ───────────────────────────────────────────────────

  it("returns immediately without error when analyser is null", () => {
    const f = makeFixture(0.03);
    // Don't set analyserRef.current – leave it null
    const monitor = buildMonitorLoop(
      f.analyserRef,
      f.animationFrameRef,
      f.stateRef,
      f.silenceStartRef,
      f.thresholdRef,
      f.silenceTimeoutMsRef,
      f.startRef,
      f.stopRef,
      f.setLevel,
    );
    expect(() => monitor()).not.toThrow();
    expect(f.start).not.toHaveBeenCalled();
  });
});

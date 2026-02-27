"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseSoundActivationOptions {
  enabled: boolean;
  /** Gate threshold (0–1 RMS). Recording starts above this; stops below 60% of it. */
  threshold: number;
  startRef: React.MutableRefObject<() => Promise<void>>;
  stopRef: React.MutableRefObject<() => void>;
  /** Milliseconds of continuous silence before stopping. Default: 3000 */
  silenceTimeoutMs?: number;
}

export interface UseSoundActivationReturn {
  level: number; // 0–1 current RMS level
}

/**
 * State machine:
 *   idle      – monitoring, waiting for loud sound to start recording
 *   recording – recording in progress; silence timer runs when quiet
 *   cooling   – just stopped; waits for genuine quiet before allowing next start
 */
type ActivationState = "idle" | "recording" | "cooling";

const DEFAULT_SILENCE_TIMEOUT_MS = 3000;

export function buildMonitorLoop(
  analyserRef: React.MutableRefObject<AnalyserNode | null>,
  animationFrameRef: React.MutableRefObject<number | null>,
  stateRef: React.MutableRefObject<ActivationState>,
  silenceStartRef: React.MutableRefObject<number | null>,
  thresholdRef: React.MutableRefObject<number>,
  silenceTimeoutMsRef: React.MutableRefObject<number>,
  startRef: React.MutableRefObject<() => Promise<void>>,
  stopRef: React.MutableRefObject<() => void>,
  setLevel: (n: number) => void,
): () => void {
  const monitor = () => {
    if (!analyserRef.current) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteTimeDomainData(dataArray);

    // RMS calculation
    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      const sample = (dataArray[i] - 128) / 128; // normalise to -1..1
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / bufferLength);
    setLevel(rms);

    const startThreshold = thresholdRef.current;
    const stopThreshold = startThreshold * 0.6;

    switch (stateRef.current) {
      case "idle":
        if (rms > startThreshold) {
          stateRef.current = "recording";
          silenceStartRef.current = null;
          startRef.current().catch(console.error);
        }
        break;

      case "recording":
        if (rms > stopThreshold) {
          // Still loud – reset silence timer
          silenceStartRef.current = null;
        } else {
          // Quiet – start or advance silence timer
          if (silenceStartRef.current === null) {
            silenceStartRef.current = Date.now();
          } else if (
            Date.now() - silenceStartRef.current >=
            silenceTimeoutMsRef.current
          ) {
            stateRef.current = "cooling";
            silenceStartRef.current = null;
            stopRef.current();
          }
        }
        break;

      case "cooling":
        // Wait for genuine quiet before allowing a new start
        if (rms < stopThreshold) {
          stateRef.current = "idle";
        }
        break;
    }

    animationFrameRef.current = requestAnimationFrame(monitor);
  };
  return monitor;
}

export function useSoundActivation({
  enabled,
  threshold,
  startRef,
  stopRef,
  silenceTimeoutMs = DEFAULT_SILENCE_TIMEOUT_MS,
}: UseSoundActivationOptions): UseSoundActivationReturn {
  const [level, setLevel] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const stateRef = useRef<ActivationState>("idle");
  const silenceStartRef = useRef<number | null>(null);

  // Keep threshold and timeout in refs so the RAF loop always reads latest values
  const thresholdRef = useRef(threshold);
  const silenceTimeoutMsRef = useRef(silenceTimeoutMs);
  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);
  useEffect(() => {
    silenceTimeoutMsRef.current = silenceTimeoutMs;
  }, [silenceTimeoutMs]);

  const cleanup = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    stateRef.current = "idle";
    silenceStartRef.current = null;
    setLevel(0);
  }, []);

  const startMonitoring = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      audioContext.createMediaStreamSource(stream).connect(analyser);

      stateRef.current = "idle";
      silenceStartRef.current = null;

      buildMonitorLoop(
        analyserRef,
        animationFrameRef,
        stateRef,
        silenceStartRef,
        thresholdRef,
        silenceTimeoutMsRef,
        startRef,
        stopRef,
        setLevel,
      )();
    } catch (error) {
      console.error("Failed to start sound monitoring:", error);
    }
  }, [startRef, stopRef]);

  const stopMonitoring = useCallback(() => {
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    if (!enabled) {
      // nothing to start; cleanup from previous run will have executed
      return;
    }
    startMonitoring();
    return () => {
      stopMonitoring();
    };
  }, [enabled, startMonitoring, stopMonitoring]);

  // Pause/resume on tab visibility change (saves battery on mobile)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        if (animationFrameRef.current !== null) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
      } else if (enabled && analyserRef.current) {
        buildMonitorLoop(
          analyserRef,
          animationFrameRef,
          stateRef,
          silenceStartRef,
          thresholdRef,
          silenceTimeoutMsRef,
          startRef,
          stopRef,
          setLevel,
        )();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, startRef, stopRef]);

  return { level };
}

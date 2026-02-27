"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { encodeWav } from "@/lib/utils/wav";

export type RecorderStatus =
  | "idle"
  | "requesting-permission"
  | "recording"
  | "stopped"
  | "error";

export interface RecorderState {
  status: RecorderStatus;
  /** Duration of the current or last recording in milliseconds. */
  durationMs: number;
  /** Formatted duration string in MM:SS format. */
  durationLabel: string;
  /** WAV Blob available after stopping. null otherwise. */
  audioBlob: Blob | null;
  /** URL for the audioBlob, revoked automatically on next start/cancel. */
  audioUrl: string | null;
  /** Human-readable error message, or null if no error. */
  error: string | null;
}

export interface RecorderActions {
  start: () => Promise<void>;
  stop: () => void;
  cancel: () => void;
  startRef: React.MutableRefObject<() => Promise<void>>;
  stopRef: React.MutableRefObject<() => void>;
}

const MIN_DURATION_MS = 1_000;

export function useRecorder(): RecorderState & RecorderActions {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [durationMs, setDurationMs] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const sampleRateRef = useRef<number>(44100);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  // Clean up lingering resources on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cleanup() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  function revokeAudioUrl() {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
  }

  const start = useCallback(async () => {
    if (status === "recording") return;

    revokeAudioUrl();
    setAudioBlob(null);
    setError(null);
    chunksRef.current = [];

    // Check browser support
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError(
        "Your browser does not support audio recording. Please use Chrome, Firefox, or Safari.",
      );
      setStatus("error");
      return;
    }

    setStatus("requesting-permission");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const isDenied =
        e instanceof DOMException &&
        (e.name === "NotAllowedError" || e.name === "PermissionDeniedError");
      setError(
        isDenied
          ? "Microphone access denied. Please enable microphone permissions to record."
          : "Could not access microphone. Please check your device settings.",
      );
      setStatus("error");
      return;
    }

    streamRef.current = stream;
    const ctx = new AudioContext();
    audioContextRef.current = ctx;
    sampleRateRef.current = ctx.sampleRate;

    // Use ScriptProcessorNode to capture raw PCM (bufferSize 4096)
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    const source = ctx.createMediaStreamSource(stream);
    source.connect(processor);
    processor.connect(ctx.destination);

    processor.onaudioprocess = (evt) => {
      const data = evt.inputBuffer.getChannelData(0);
      chunksRef.current.push(new Float32Array(data));
    };

    startTimeRef.current = Date.now();
    setDurationMs(0);
    setStatus("recording");

    timerRef.current = setInterval(() => {
      setDurationMs(Date.now() - startTimeRef.current);
    }, 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stop = useCallback(() => {
    if (status !== "recording") return;

    const elapsed = Date.now() - startTimeRef.current;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (elapsed < MIN_DURATION_MS) {
      cleanup();
      setError("Recording must be at least 1 second long.");
      setStatus("error");
      setDurationMs(elapsed);
      return;
    }

    const ctx = audioContextRef.current;
    if (!ctx || chunksRef.current.length === 0) {
      cleanup();
      setStatus("idle");
      return;
    }

    // Assemble PCM chunks into an AudioBuffer and encode to WAV
    const totalSamples = chunksRef.current.reduce((s, c) => s + c.length, 0);
    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const chunk of chunksRef.current) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const audioBuffer = ctx.createBuffer(1, totalSamples, ctx.sampleRate);
    audioBuffer.copyToChannel(merged, 0);

    const blob = encodeWav(audioBuffer);
    const url = URL.createObjectURL(blob);

    cleanup();
    setAudioBlob(blob);
    setAudioUrl(url);
    setDurationMs(elapsed);
    setStatus("stopped");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Keep refs current
  useEffect(() => {
    startRef.current = start;
    stopRef.current = stop;
  }, [start, stop]);

  const cancel = useCallback(() => {
    cleanup();
    revokeAudioUrl();
    setAudioBlob(null);
    setDurationMs(0);
    setError(null);
    setStatus("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRef = useRef(start);
  const stopRef = useRef(stop);

  const durationLabel = formatDuration(durationMs);

  return {
    status,
    durationMs,
    durationLabel,
    audioBlob,
    audioUrl,
    error,
    start,
    stop,
    cancel,
    startRef,
    stopRef,
  };
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

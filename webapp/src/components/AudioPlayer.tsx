"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export interface AudioPlayerProps {
  /** The audio source URL (can be a signed Supabase URL or object URL). */
  src: string;
  /** Automatically start playback when the source is loaded. */
  autoPlay?: boolean;
  /** Optional label shown above the player. */
  label?: string;
  /** Called when a playback error occurs. */
  onError?: (message: string) => void;
}

type PlaybackStatus = "idle" | "playing" | "paused" | "ended" | "error";

export function AudioPlayer({
  src,
  autoPlay = false,
  label,
  onError,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Reset state when src changes; defer to next tick to avoid cascade warnings
    const id = setTimeout(() => {
      setStatus("idle");
      setCurrentTime(0);
      setDuration(0);
      setErrorMsg(null);
    }, 0);
    return () => clearTimeout(id);
  }, [src]);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) setDuration(audioRef.current.duration);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
  }, []);

  const handleEnded = useCallback(() => {
    setStatus("ended");
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  }, []);

  const handleAudioError = useCallback(() => {
    const msg = "Unable to load audio file. Please try again.";
    setErrorMsg(msg);
    setStatus("error");
    onError?.(msg);
  }, [onError]);

  function play() {
    audioRef.current?.play().catch(() => {
      setErrorMsg("Unable to load audio file. Please try again.");
      setStatus("error");
    });
    setStatus("playing");
  }

  function pause() {
    audioRef.current?.pause();
    setStatus("paused");
  }

  function stop() {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    setStatus("idle");
    setCurrentTime(0);
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const t = parseFloat(e.target.value);
    if (audioRef.current) {
      // Clamp to valid range
      audioRef.current.currentTime = Math.min(
        t,
        audioRef.current.duration ?? 0,
      );
    }
    setCurrentTime(t);
  }

  function handleVolumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  }

  const isPlaying = status === "playing";

  return (
    <div className="flex flex-col gap-2 p-3 border rounded-lg bg-white shadow-sm w-full max-w-md">
      {label && (
        <p className="text-sm font-medium text-gray-700 truncate">{label}</p>
      )}

      {/* Hidden native audio element */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        autoPlay={autoPlay}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onError={handleAudioError}
        onPlay={() => setStatus("playing")}
        onPause={() => setStatus((prev) => (prev === "idle" ? prev : "paused"))}
        // Keep audio off-screen; controls are custom
      />

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 w-10 text-right">
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          className="flex-1 accent-blue-600"
          aria-label="Seek"
        />
        <span className="text-xs text-gray-500 w-10">
          {formatTime(duration)}
        </span>
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-3 justify-center">
        <button
          onClick={stop}
          disabled={status === "idle" || status === "error"}
          className="px-3 py-1 rounded bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 disabled:opacity-40 transition"
          aria-label="Stop"
        >
          ■ Stop
        </button>

        {isPlaying ? (
          <button
            onClick={pause}
            className="px-4 py-1 rounded bg-blue-600 text-white text-sm hover:bg-blue-700 transition"
            aria-label="Pause"
          >
            ❚❚ Pause
          </button>
        ) : (
          <button
            onClick={play}
            disabled={status === "error"}
            className="px-4 py-1 rounded bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-40 transition"
            aria-label="Play"
          >
            ▶ Play
          </button>
        )}

        {/* Volume control */}
        <label className="flex items-center gap-1 text-xs text-gray-500">
          🔊
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={handleVolumeChange}
            className="w-16 accent-blue-600"
            aria-label="Volume"
          />
        </label>
      </div>

      {/* Error message */}
      {errorMsg && (
        <p role="alert" className="text-xs text-red-600 text-center">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

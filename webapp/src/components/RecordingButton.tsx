"use client";

import { useRecorder } from "@/hooks/useRecorder";

interface RecordingButtonProps {
  /** Called with the recorded WAV Blob and its duration (ms) when recording stops successfully. */
  onRecorded?: (blob: Blob, durationMs: number) => void;
}

export function RecordingButton({ onRecorded }: RecordingButtonProps) {
  const recorder = useRecorder();
  const { status, durationLabel, error, audioUrl } = recorder;

  const isRecording = status === "recording";
  const isStopped = status === "stopped";

  async function handleRecord() {
    await recorder.start();
  }

  function handleStop() {
    recorder.stop();
  }

  function handleCancel() {
    recorder.cancel();
  }

  function handleUpload() {
    if (recorder.audioBlob && recorder.durationMs) {
      onRecorded?.(recorder.audioBlob, recorder.durationMs);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {/* Timer */}
      {isRecording && (
        <p
          className="text-2xl font-mono text-red-600 animate-pulse"
          aria-live="polite"
        >
          ● {durationLabel}
        </p>
      )}

      {/* Controls */}
      <div className="flex gap-3">
        {status === "idle" || status === "error" ? (
          <button
            onClick={handleRecord}
            className="px-5 py-2 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition"
          >
            Start Recording
          </button>
        ) : null}

        {isRecording ? (
          <>
            <button
              onClick={handleStop}
              className="px-5 py-2 rounded-full bg-gray-800 text-white font-semibold hover:bg-gray-900 transition"
            >
              Stop
            </button>
            <button
              onClick={handleCancel}
              className="px-5 py-2 rounded-full bg-gray-300 text-gray-800 font-semibold hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </>
        ) : null}

        {isStopped ? (
          <>
            <button
              onClick={handleUpload}
              className="px-5 py-2 rounded-full bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
            >
              Upload
            </button>
            <button
              onClick={handleCancel}
              className="px-5 py-2 rounded-full bg-gray-300 text-gray-800 font-semibold hover:bg-gray-400 transition"
            >
              Discard
            </button>
          </>
        ) : null}
      </div>

      {/* Preview player shown after recording */}
      {isStopped && audioUrl ? (
        <div className="flex flex-col items-center gap-1 w-full max-w-xs">
          <p className="text-sm text-gray-500">Preview · {durationLabel}</p>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={audioUrl} className="w-full" />
        </div>
      ) : null}

      {/* Error message */}
      {error ? (
        <p role="alert" className="text-sm text-red-600 text-center max-w-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
